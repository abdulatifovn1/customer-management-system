import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service.js';
import { type ActiveUserData } from '../../common/decorators/current-user.decorator.js';
import { UserCredentialsService } from '../../common/utils/credentials.utils.js';
import { EnrollmentStatus, Role, Status } from '../../generated/prisma/enums.js';
import { CreateStudentDto } from './dto/create-student.dto.js';
import { UpdateStudentDto } from './dto/update-student.dto.js';

@Injectable()
export class StudentsService {
    constructor(
        private prisma: PrismaService,
        private userCredentialsService: UserCredentialsService,
    ) {}

    async createStudent(user: ActiveUserData, payload: CreateStudentDto) {
        if (!user.activeBranchId) {
            throw new BadRequestException('Branch ID is required')
        }

        const existsStudent = await this.prisma.studentProfile.findFirst({
            where: {
                branch_id: user.activeBranchId,
                phone: payload.phone,
                deleted_at: null,
            },
            select: { id: true },
        })

        if (existsStudent) {
            throw new ConflictException(`Student with phone "${payload.phone}" already exists in this branch`)
        }

        return await this.prisma.$transaction(async (tx) => {
            if (payload.groupId) {
                const lockedGroups = await tx.$queryRaw<{ id: number; status: Status; room_id: number }[]>`
                    SELECT id, status, room_id
                    FROM "groups"
                    WHERE id = ${payload.groupId}
                      AND center_id = ${user.centerId!}
                      AND branch_id = ${user.activeBranchId!}
                      AND deleted_at IS NULL
                    FOR UPDATE
                `

                const group = lockedGroups[0]
                if (!group) {
                    throw new NotFoundException(`Group with ID ${payload.groupId} not found`)
                }

                if (group.status !== Status.active) {
                    throw new BadRequestException('Cannot enroll student into an inactive group')
                }

                const room = await tx.room.findFirst({
                    where: {
                        id: group.room_id,
                        center_id: user.centerId!,
                        branch_id: user.activeBranchId!,
                        deleted_at: null,
                    },
                    select: { id: true, capacity: true, status: true },
                })

                if (!room || room.status !== Status.active) {
                    throw new ConflictException('Group room is not available')
                }

                const enrolledCount = await tx.studentGroup.count({
                    where: {
                        group_id: group.id,
                        center_id: user.centerId!,
                        branch_id: user.activeBranchId!,
                        deleted_at: null,
                        enrollment_status: {
                            in: [EnrollmentStatus.active, EnrollmentStatus.trial],
                        },
                    },
                })

                if (enrolledCount >= room.capacity) {
                    throw new ConflictException('Group room capacity is full')
                }
            }

            const credentials = await this.userCredentialsService.generateUserCredentials(tx)

            const createdUser = await tx.user.create({
                data: {
                    login_id: credentials.login_id,
                    password_hash: credentials.passwordHash,
                    role: Role.student,
                    center_id: user.centerId!,
                    branch_id: user.activeBranchId!,
                },
            })

            const profile = await tx.studentProfile.create({
                data: {
                    user_id: createdUser.id,
                    center_id: user.centerId!,
                    branch_id: user.activeBranchId!,
                    fullname: payload.fullname,
                    phone: payload.phone,
                    email: payload.email,
                    birth_date: new Date(payload.birthDate),
                    gender: payload.gender,
                    address: payload.address,
                    telegram: payload.telegram,
                },
            })

            let enrollment: Awaited<ReturnType<typeof tx.studentGroup.create>> | null = null

            if (payload.groupId) {
                enrollment = await tx.studentGroup.create({
                    data: {
                        center_id: user.centerId!,
                        branch_id: user.activeBranchId!,
                        student_id: createdUser.id,
                        group_id: payload.groupId,
                        enrollment_status: EnrollmentStatus.active,
                        joined_at: new Date(),
                    },
                })

                await tx.groupActivityLog.create({
                    data: {
                        center_id: user.centerId!,
                        branch_id: user.activeBranchId!,
                        group_id: payload.groupId,
                        user_id: user.id,
                        action: 'STUDENT_ENROLLED',
                        meta: {
                            studentUserId: createdUser.id,
                            studentProfileId: profile.id,
                            fullname: profile.fullname,
                            enrollmentStatus: EnrollmentStatus.active,
                        },
                    },
                })
            }

            return {
                id: createdUser.id,
                login_id: createdUser.login_id,
                password: credentials.temp_psw,
                role: createdUser.role,
                center_id: createdUser.center_id,
                branch_id: createdUser.branch_id,
                profile,
                enrollment,
            }
        })
    }

    async getAllStudents(user: ActiveUserData) {
        return await this.prisma.studentProfile.findMany({
            where: {
                center_id: user.centerId!,
                branch_id: user.activeBranchId ?? undefined,
                deleted_at: null,
                user: user.role === Role.teacher
                    ? {
                        studentGroups: {
                            some: {
                                deleted_at: null,
                                group: {
                                    deleted_at: null,
                                    teacherGroups: {
                                        some: {
                                            teacher_id: user.id,
                                            deleted_at: null,
                                            status: Status.active,
                                        },
                                    },
                                },
                            },
                        },
                    }
                    : undefined,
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
                                studentGroups: {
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

    async getOneStudent(user: ActiveUserData, studentId: number) {
        if (user.role === Role.student && user.id !== studentId) {
            throw new ForbiddenException('You can only view your own profile')
        }

        const student = await this.prisma.studentProfile.findFirst({
            where: {
                user_id: studentId,
                center_id: user.centerId!,
                branch_id: user.activeBranchId ?? undefined,
                deleted_at: null,
                user: user.role === Role.teacher
                    ? {
                        studentGroups: {
                            some: {
                                deleted_at: null,
                                group: {
                                    deleted_at: null,
                                    teacherGroups: {
                                        some: {
                                            teacher_id: user.id,
                                            deleted_at: null,
                                            status: Status.active,
                                        },
                                    },
                                },
                            },
                        },
                    }
                    : undefined,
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
                        studentGroups: {
                            where: { deleted_at: null },
                            include: {
                                group: {
                                    select: {
                                        id: true,
                                        name: true,
                                        lesson_days: true,
                                        start_time: true,
                                        duration_min: true,
                                        start_date: true,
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

        if (!student) {
            throw new NotFoundException(`Student with ID ${studentId} not found`)
        }

        return student
    }

    async updateStudent(user: ActiveUserData, studentId: number, payload: UpdateStudentDto) {
        const student = await this.prisma.studentProfile.findFirst({
            where: {
                user_id: studentId,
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

        if (!student) {
            throw new NotFoundException(`Student with ID ${studentId} not found`)
        }

        if (payload.branchId && payload.branchId !== student.branch_id) {
            if (user.role !== Role.center_owner) {
                throw new ForbiddenException('Only center_owner can transfer a student to another branch')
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

        const targetBranchId = payload.branchId || student.branch_id
        const targetPhone = payload.phone || student.phone

        if (payload.phone || payload.branchId) {
            const existsStudent = await this.prisma.studentProfile.findFirst({
                where: {
                    branch_id: targetBranchId,
                    phone: targetPhone,
                    user_id: { not: studentId },
                    deleted_at: null,
                },
                select: { id: true },
            })

            if (existsStudent) {
                throw new ConflictException(`Student with phone "${targetPhone}" already exists in this branch`)
            }
        }

        const shouldRotateToken =
            (payload.status !== undefined && payload.status !== student.user.status) ||
            (payload.branchId !== undefined && payload.branchId !== student.branch_id)

        const updatedStudent = await this.prisma.$transaction(async (tx) => {
            await tx.user.update({
                where: { id: studentId },
                data: {
                    branch_id: payload.branchId,
                    status: payload.status,
                    token_version: shouldRotateToken ? { increment: 1 } : undefined,
                },
            })

            return await tx.studentProfile.update({
                where: { user_id: studentId },
                data: {
                    branch_id: payload.branchId,
                    fullname: payload.fullname,
                    phone: payload.phone,
                    email: payload.email,
                    birth_date: payload.birthDate ? new Date(payload.birthDate) : undefined,
                    gender: payload.gender,
                    address: payload.address,
                    telegram: payload.telegram,
                    photo: payload.photo,
                    status: payload.status,
                },
            })
        })

        return updatedStudent
    }

    async deleteStudent(user: ActiveUserData, studentId: number) {
        const student = await this.prisma.studentProfile.findFirst({
            where: {
                user_id: studentId,
                center_id: user.centerId!,
                branch_id: user.activeBranchId ?? undefined,
                deleted_at: null,
            },
            select: { id: true },
        })

        if (!student) {
            throw new NotFoundException(`Student with ID ${studentId} not found`)
        }

        const now = new Date()

        await this.prisma.$transaction(async (tx) => {
            await tx.user.update({
                where: { id: studentId },
                data: {
                    status: Status.deleted,
                    deleted_at: now,
                    token_version: { increment: 1 },
                },
            })

            await tx.studentProfile.update({
                where: { user_id: studentId },
                data: {
                    status: Status.deleted,
                    deleted_at: now,
                },
            })

            await tx.studentGroup.updateMany({
                where: {
                    student_id: studentId,
                    center_id: user.centerId!,
                    deleted_at: null,
                },
                data: {
                    enrollment_status: EnrollmentStatus.removed,
                    left_at: now,
                    deleted_at: now,
                },
            })
        })

        return {
            message: 'Student deleted successfully',
        }
    }
}