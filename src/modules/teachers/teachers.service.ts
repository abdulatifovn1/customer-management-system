import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service.js';
import { type ActiveUserData } from '../../common/decorators/current-user.decorator.js';
import { UserCredentialsService } from '../../common/utils/credentials.utils.js';
import { Role, Status } from '../../generated/prisma/enums.js';
import { CreateTeacherDto } from './dto/create-teacher.dto.js';
import { UpdateTeacherDto } from './dto/update-teacher.dto.js';
import * as argon from 'argon2';

@Injectable()
export class TeachersService {
    constructor(
        private prisma: PrismaService,
        private userCredentialsService: UserCredentialsService,
    ) {}

    async createTeacher(user: ActiveUserData, payload: CreateTeacherDto) {
        if (!user.activeBranchId) {
            throw new BadRequestException('Branch ID is required')
        }

        const existsTeacher = await this.prisma.teacherProfile.findFirst({
            where: {
                branch_id: user.activeBranchId,
                phone: payload.phone,
                deleted_at: null,
            },
            select: { id: true },
        })

        if (existsTeacher) {
            throw new ConflictException(`Teacher with phone "${payload.phone}" already exists in this branch`)
        }

        return await this.prisma.$transaction(async (tx) => {
            const credentials = await this.userCredentialsService.generateUserCredentials(tx)

            const createdUser = await tx.user.create({
                data: {
                    login_id: credentials.login_id,
                    password_hash: credentials.passwordHash,
                    role: Role.teacher,
                    center_id: user.centerId!,
                    branch_id: user.activeBranchId!,
                },
            })

            const profile = await tx.teacherProfile.create({
                data: {
                    user_id: createdUser.id,
                    center_id: user.centerId!,
                    branch_id: user.activeBranchId!,
                    fullname: payload.fullname,
                    phone: payload.phone,
                    email: payload.email,
                    telegram: payload.telegram,
                    birth_date: new Date(payload.birthDate),
                    gender: payload.gender,
                },
            })

            return {
                id: createdUser.id,
                login_id: createdUser.login_id,
                password: credentials.temp_psw,
                role: createdUser.role,
                center_id: createdUser.center_id,
                branch_id: createdUser.branch_id,
                profile,
            }
        })
    }

    async getAllTeachers(user: ActiveUserData) {
        return await this.prisma.teacherProfile.findMany({
            where: {
                center_id: user.centerId!,
                branch_id: user.activeBranchId || undefined,
                deleted_at: null,
            },
            include: {
                branch: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                user: {
                    select: {
                        id: true,
                        login_id: true,
                        role: true,
                        status: true,
                        last_login_at: true,
                        _count: {
                            select: {
                                teacherGroups: {
                                    where: { deleted_at: null },
                                },
                            },
                        },
                    },
                },
            },
            orderBy: { created_at: 'desc' },
        })
    }

    async getOneTeacher(user: ActiveUserData, teacherId: number) {
        const teacher = await this.prisma.teacherProfile.findFirst({
            where: {
                user_id: teacherId,
                center_id: user.centerId!,
                branch_id: user.activeBranchId || undefined,
                deleted_at: null,
            },
            include: {
                branch: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                user: {
                    select: {
                        id: true,
                        login_id: true,
                        role: true,
                        status: true,
                        last_login_at: true,
                        teacherGroups: {
                            where: { deleted_at: null },
                            include: {
                                group: {
                                    select: {
                                        id: true,
                                        name: true,
                                        lesson_days: true,
                                        start_time: true,
                                        duration_min: true,
                                        status: true,
                                        course: {
                                            select: {
                                                id: true,
                                                name: true,
                                            },
                                        },
                                        room: {
                                            select: {
                                                id: true,
                                                name: true,
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        })

        if (!teacher) {
            throw new NotFoundException(`Teacher with ID ${teacherId} not found`)
        }

        return teacher
    }

    async updateTeacher(user: ActiveUserData, teacherId: number, payload: UpdateTeacherDto) {
        const teacher = await this.prisma.teacherProfile.findFirst({
            where: {
                user_id: teacherId,
                center_id: user.centerId!,
                branch_id: user.activeBranchId ?? undefined,
                deleted_at: null,
            },
            include: {
                user: {
                    select: {
                        status: true,
                    },
                },
            },
        })

        if (!teacher) {
            throw new NotFoundException(`Teacher with ID ${teacherId} not found`)
        }

        if (payload.branchId && payload.branchId !== teacher.branch_id) {
            if (user.role !== Role.center_owner) {
                throw new ForbiddenException('Only center_owner can transfer a teacher to another branch')
            }

            const targetBranch = await this.prisma.branch.findFirst({
                where: {
                    id: payload.branchId,
                    center_id: user.centerId!,
                    deleted_at: null,
                    status: Status.active,
                },
                select: { id: true },
            })

            if (!targetBranch) {
                throw new NotFoundException(`Branch with ID ${payload.branchId} not found`)
            }
        }

        const targetBranchId = payload.branchId || teacher.branch_id
        const targetPhone = payload.phone || teacher.phone

        if (payload.phone || payload.branchId) {
            const existsTeacher = await this.prisma.teacherProfile.findFirst({
                where: {
                    branch_id: targetBranchId,
                    phone: targetPhone,
                    user_id: { not: teacherId },
                    deleted_at: null,
                },
                select: { id: true },
            })

            if (existsTeacher) {
                throw new ConflictException(`Teacher with phone "${targetPhone}" already exists in this branch`)
            }
        }

        if (payload.status === Status.inactive) {
            const activeGroupsCount = await this.prisma.teacherGroup.count({
                where: {
                    teacher_id: teacherId,
                    deleted_at: null,
                    status: Status.active,
                    group: {
                        deleted_at: null,
                        status: Status.active,
                    },
                },
            })

            if (activeGroupsCount > 0) {
                throw new ConflictException('Cannot deactivate a teacher who is assigned to active groups')
            }
        }

        const shouldRotateToken =
            (payload.status !== undefined && payload.status !== teacher.user.status) ||
            (payload.branchId !== undefined && payload.branchId !== teacher.branch_id)

        const updatedTeacher = await this.prisma.$transaction(async (tx) => {
            await tx.user.update({
                where: { id: teacherId },
                data: {
                    branch_id: payload.branchId,
                    status: payload.status,
                    token_version: shouldRotateToken ? { increment: 1 } : undefined,
                },
            })

            return await tx.teacherProfile.update({
                where: { user_id: teacherId },
                data: {
                    branch_id: payload.branchId,
                    fullname: payload.fullname,
                    phone: payload.phone,
                    email: payload.email,
                    telegram: payload.telegram,
                    birth_date: payload.birthDate ? new Date(payload.birthDate) : undefined,
                    gender: payload.gender,
                    photo: payload.photo,
                    status: payload.status,
                },
            })
        })

        return updatedTeacher
    }

    async resetTeacherPassword(user: ActiveUserData, teacherId: number) {
        const teacher = await this.prisma.teacherProfile.findFirst({
            where: {
                user_id: teacherId,
                center_id: user.centerId!,
                branch_id: user.activeBranchId || undefined,
                deleted_at: null,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        login_id: true,
                    },
                },
            },
        })

        if (!teacher) {
            throw new NotFoundException(`Teacher with ID ${teacherId} not found`)
        }

        const temporaryPassword = this.userCredentialsService.generateTemporaryPassword()
        const passwordHash = await argon.hash(temporaryPassword)

        await this.prisma.user.update({
            where: { id: teacherId },
            data: {
                password_hash: passwordHash,
                token_version: { increment: 1 },
            },
        })

        return {
            login_id: teacher.user.login_id,
            password: temporaryPassword,
        }
    }

    async deleteTeacher(user: ActiveUserData, teacherId: number) {
        const teacher = await this.prisma.teacherProfile.findFirst({
            where: {
                user_id: teacherId,
                center_id: user.centerId!,
                branch_id: user.activeBranchId || undefined,
                deleted_at: null,
            },
            select: { id: true },
        })

        if (!teacher) {
            throw new NotFoundException(`Teacher with ID ${teacherId} not found`)
        }

        const activeGroupsCount = await this.prisma.teacherGroup.count({
            where: {
                teacher_id: teacherId,
                deleted_at: null,
                status: Status.active,
                group: {
                    deleted_at: null,
                    status: Status.active,
                },
            },
        })

        if (activeGroupsCount > 0) {
            throw new ConflictException('Cannot delete a teacher who is assigned to active groups')
        }

        const now = new Date()

        await this.prisma.$transaction(async (tx) => {
            await tx.user.update({
                where: { id: teacherId },
                data: {
                    status: Status.deleted,
                    deleted_at: now,
                    token_version: { increment: 1 },
                },
            })

            await tx.teacherProfile.update({
                where: { user_id: teacherId },
                data: {
                    status: Status.deleted,
                    deleted_at: now,
                },
            })
        })

        return {
            message: 'Teacher deleted successfully',
        }
    }
}