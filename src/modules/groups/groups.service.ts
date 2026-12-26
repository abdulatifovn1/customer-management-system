import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service.js';
import { type ActiveUserData } from '../../common/decorators/current-user.decorator.js';
import { EnrollmentStatus, Role, Status } from '../../generated/prisma/enums.js';
import { CreateGroupDto } from './dto/create-group.dto.js';
import { UpdateGroupDto } from './dto/update-group.dto.js';
import { AssignTeacherDto } from './dto/assign-teacher.dto.js';
import { EnrollStudentDto } from './dto/enroll-student.dto.js';
import { FreezeStudentDto } from './dto/freeze-student.dto.js';
import { RemoveStudentDto } from './dto/remove-student.dto.js';

@Injectable()
export class GroupsService {
    constructor(private prisma: PrismaService) {}

    async createGroup(user: ActiveUserData, payload: CreateGroupDto) {
        if (!user.activeBranchId) {
            throw new BadRequestException('Branch ID is required (pass x-branch-id header)')
        }

        const existsGroup = await this.prisma.group.findFirst({
            where: {
                branch_id: user.activeBranchId,
                name: payload.name,
                deleted_at: null,
            },
            select: { id: true },
        })

        if (existsGroup) {
            throw new ConflictException(`Group "${payload.name}" already exists in this branch`)
        }

        const course = await this.prisma.course.findFirst({
            where: {
                id: payload.courseId,
                center_id: user.centerId!,
                deleted_at: null,
                status: Status.active,
            },
            select: { id: true, duration_min: true, duration_month: true },
        })

        if (!course) {
            throw new NotFoundException(`Course with ID ${payload.courseId} not found`)
        }

        const room = await this.prisma.room.findFirst({
            where: {
                id: payload.roomId,
                center_id: user.centerId!,
                branch_id: user.activeBranchId,
                deleted_at: null,
                status: Status.active,
            },
            select: { id: true },
        })

        if (!room) {
            throw new NotFoundException(`Room with ID ${payload.roomId} not found in this branch`)
        }

        const teacherIds = payload.teacherIds || []

        if (teacherIds.length > 0) {
            const validTeachers = await this.prisma.teacherProfile.findMany({
                where: {
                    user_id: { in: teacherIds },
                    center_id: user.centerId!,
                    branch_id: user.activeBranchId,
                    deleted_at: null,
                    status: Status.active,
                },
                select: { user_id: true },
            })

            if (validTeachers.length !== teacherIds.length) {
                throw new NotFoundException('One or more teachers were not found in this branch')
            }
        }

        const newStartDate = new Date(payload.startDate)
        const newEndDate = this.getEndDate(newStartDate, course.duration_month)

        const roomGroups = await this.prisma.group.findMany({
            where: {
                branch_id: user.activeBranchId,
                room_id: payload.roomId,
                deleted_at: null,
                status: Status.active,
                lesson_days: { hasSome: payload.lessonDays },
            },
            select: {
                id: true,
                name: true,
                start_date: true,
                start_time: true,
                duration_min: true,
                course: {
                    select: {
                        duration_month: true,
                    },
                },
            },
        })

        for (const existing of roomGroups) {
            const existingEndDate = this.getEndDate(existing.start_date, existing.course.duration_month)
            if (
                this.isDateOverlap(newStartDate, newEndDate, existing.start_date, existingEndDate) &&
                this.isTimeOverlap(payload.startTime, course.duration_min, existing.start_time, existing.duration_min)
            ) {
                throw new ConflictException(
                    `Room is already booked by group "${existing.name}" at ${existing.start_time}`,
                )
            }
        }

        if (teacherIds.length > 0) {
            const teacherGroups = await this.prisma.group.findMany({
                where: {
                    branch_id: user.activeBranchId,
                    deleted_at: null,
                    status: Status.active,
                    lesson_days: { hasSome: payload.lessonDays },
                    teacherGroups: {
                        some: {
                            teacher_id: { in: teacherIds },
                            deleted_at: null,
                            status: Status.active,
                        },
                    },
                },
                select: {
                    id: true,
                    name: true,
                    start_date: true,
                    start_time: true,
                    duration_min: true,
                    course: {
                        select: {
                            duration_month: true,
                        },
                    },
                },
            })

            for (const existing of teacherGroups) {
                const existingEndDate = this.getEndDate(existing.start_date, existing.course.duration_month)
                if (
                    this.isDateOverlap(newStartDate, newEndDate, existing.start_date, existingEndDate) &&
                    this.isTimeOverlap(payload.startTime, course.duration_min, existing.start_time, existing.duration_min)
                ) {
                    throw new ConflictException(
                        `One of the teachers is already busy with group "${existing.name}" at ${existing.start_time}`,
                    )
                }
            }
        }

        const group = await this.prisma.$transaction(async (tx) => {
            const createdGroup = await tx.group.create({
                data: {
                    center_id: user.centerId!,
                    branch_id: user.activeBranchId!,
                    course_id: course.id,
                    room_id: room.id,
                    name: payload.name,
                    lesson_days: payload.lessonDays,
                    start_time: payload.startTime,
                    duration_min: course.duration_min,
                    start_date: new Date(payload.startDate),
                },
            })

            if (teacherIds.length > 0) {
                await tx.teacherGroup.createMany({
                    data: teacherIds.map((teacherId, index) => ({
                        center_id: user.centerId!,
                        branch_id: user.activeBranchId!,
                        group_id: createdGroup.id,
                        teacher_id: teacherId,
                        is_primary: index === 0,
                    })),
                })
            }

            return createdGroup
        })

        return {
            success : true,
            message: 'Group created successfully',
            group,
        }
    }

    async getAllGroups(user: ActiveUserData) {
        return await this.prisma.group.findMany({
            where: {
                center_id: user.centerId!,
                branch_id: user.activeBranchId ?? undefined,
                deleted_at: null,
                teacherGroups: user.role === Role.teacher
                    ? {
                        some: {
                            teacher_id: user.id,
                            deleted_at: null,
                        },
                    }
                    : undefined,
                studentGroups: user.role === Role.student
                    ? {
                        some: {
                            student_id: user.id,
                            deleted_at: null,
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
                course: {
                    select: {
                        id: true,
                        name: true,
                        price: true,
                    },
                },
                room: {
                    select: {
                        id: true,
                        name: true,
                        capacity: true,
                    },
                },
                teacherGroups: {
                    where: { deleted_at: null },
                    include: {
                        user: {
                            select: {
                                id: true,
                                teacherProfile: {
                                    select: {
                                        fullname: true,
                                        photo: true,
                                    },
                                },
                            },
                        },
                    },
                },
                _count: {
                    select: {
                        studentGroups: {
                            where: {
                                deleted_at: null,
                                enrollment_status: { in: [EnrollmentStatus.active, EnrollmentStatus.trial] },
                            },
                        },
                    },
                },
            },
            orderBy: { created_at: 'desc' },
        })
    }

    async getOneGroup(user: ActiveUserData, groupId: number) {
        const group = await this.prisma.group.findFirst({
            where: {
                id: groupId,
                center_id: user.centerId!,
                branch_id: user.activeBranchId ?? undefined,
                deleted_at: null,
                teacherGroups: user.role === Role.teacher
                    ? {
                        some: {
                            teacher_id: user.id,
                            deleted_at: null,
                        },
                    }
                    : undefined,
                studentGroups: user.role === Role.student
                    ? {
                        some: {
                            student_id: user.id,
                            deleted_at: null,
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
                course: {
                    select: {
                        id: true,
                        name: true,
                        price: true,
                        duration_min: true,
                        duration_month: true,
                    },
                },
                room: {
                    select: {
                        id: true,
                        name: true,
                        capacity: true,
                    },
                },
                teacherGroups: {
                    where: { deleted_at: null },
                    include: {
                        user: {
                            select: {
                                id: true,
                                login_id: true,
                                teacherProfile: {
                                    select: {
                                        fullname: true,
                                        phone: true,
                                        photo: true,
                                    },
                                },
                            },
                        },
                    },
                },
                _count: {
                    select: {
                        studentGroups: {
                            where: {
                                deleted_at: null,
                                enrollment_status: { in: [EnrollmentStatus.active, EnrollmentStatus.trial] },
                            },
                        },
                    },
                },
            },
        })

        if (!group) {
            throw new NotFoundException(`Group with ID ${groupId} not found`)
        }

        const enrolledCount = group._count.studentGroups
        const freeSeats = Math.max(group.room.capacity - enrolledCount, 0)

        return {
            ...group,
            freeSeats,
        }
    }

    async updateGroup(user: ActiveUserData, groupId: number, payload: UpdateGroupDto) {
        const group = await this.prisma.group.findFirst({
            where: {
                id: groupId,
                center_id: user.centerId!,
                branch_id: user.activeBranchId ?? undefined,
                deleted_at: null,
            },
            include: {
                course: {
                    select: {
                        duration_month: true,
                    },
                },
                teacherGroups: {
                    where: {
                        deleted_at: null,
                        status: Status.active,
                    },
                    select: {
                        teacher_id: true,
                    },
                },
                _count: {
                    select: {
                        studentGroups: {
                            where: {
                                deleted_at: null,
                                enrollment_status: { in: [EnrollmentStatus.active, EnrollmentStatus.trial] },
                            },
                        },
                    },
                },
            },
        })

        if (!group) {
            throw new NotFoundException(`Group with ID ${groupId} not found`)
        }

        if (payload.name && payload.name !== group.name) {
            const existsGroup = await this.prisma.group.findFirst({
                where: {
                    branch_id: group.branch_id,
                    name: payload.name,
                    id: { not: groupId },
                    deleted_at: null,
                },
                select: { id: true },
            })

            if (existsGroup) {
                throw new ConflictException(`Group "${payload.name}" already exists in this branch`)
            }
        }

        const targetRoomId = payload.roomId ?? group.room_id
        const targetLessonDays = payload.lessonDays ?? group.lesson_days
        const targetStartTime = payload.startTime ?? group.start_time
        const targetStartDate = payload.startDate ? new Date(payload.startDate) : group.start_date
        const targetEndDate = this.getEndDate(targetStartDate, group.course.duration_month)
        const targetStatus = payload.status ?? group.status

        if (payload.roomId && payload.roomId !== group.room_id) {
            const room = await this.prisma.room.findFirst({
                where: {
                    id: payload.roomId,
                    center_id: user.centerId!,
                    branch_id: group.branch_id,
                    deleted_at: null,
                    status: Status.active,
                },
                select: { id: true, capacity: true },
            })

            if (!room) {
                throw new NotFoundException(`Room with ID ${payload.roomId} not found in this branch`)
            }

            if (room.capacity < group._count.studentGroups) {
                throw new ConflictException(
                    `Room capacity (${room.capacity}) is smaller than the current enrolled students (${group._count.studentGroups})`,
                )
            }
        }

        const scheduleChanged =
            payload.roomId !== undefined ||
            payload.lessonDays !== undefined ||
            payload.startTime !== undefined ||
            payload.startDate !== undefined ||
            (payload.status === Status.active && group.status !== Status.active)

        if (scheduleChanged && targetStatus === Status.active) {
            const roomGroups = await this.prisma.group.findMany({
                where: {
                    branch_id: group.branch_id,
                    room_id: targetRoomId,
                    id: { not: groupId },
                    deleted_at: null,
                    status: Status.active,
                    lesson_days: { hasSome: targetLessonDays },
                },
                select: {
                    id: true,
                    name: true,
                    start_date: true,
                    start_time: true,
                    duration_min: true,
                    course: {
                        select: {
                            duration_month: true,
                        },
                    },
                },
            })

            for (const existing of roomGroups) {
                const existingEndDate = this.getEndDate(existing.start_date, existing.course.duration_month)
                if (
                    this.isDateOverlap(targetStartDate, targetEndDate, existing.start_date, existingEndDate) &&
                    this.isTimeOverlap(targetStartTime, group.duration_min, existing.start_time, existing.duration_min)
                ) {
                    throw new ConflictException(
                        `Room is already booked by group "${existing.name}" at ${existing.start_time}`,
                    )
                }
            }

            const teacherIds = group.teacherGroups.map((tg) => tg.teacher_id)

            if (teacherIds.length > 0) {
                const teacherGroups = await this.prisma.group.findMany({
                    where: {
                        branch_id: group.branch_id,
                        id: { not: groupId },
                        deleted_at: null,
                        status: Status.active,
                        lesson_days: { hasSome: targetLessonDays },
                        teacherGroups: {
                            some: {
                                teacher_id: { in: teacherIds },
                                deleted_at: null,
                                status: Status.active,
                            },
                        },
                    },
                    select: {
                        id: true,
                        name: true,
                        start_date: true,
                        start_time: true,
                        duration_min: true,
                        course: {
                            select: {
                                duration_month: true,
                            },
                        },
                    },
                })

                for (const existing of teacherGroups) {
                    const existingEndDate = this.getEndDate(existing.start_date, existing.course.duration_month)
                    if (
                        this.isDateOverlap(targetStartDate, targetEndDate, existing.start_date, existingEndDate) &&
                        this.isTimeOverlap(targetStartTime, group.duration_min, existing.start_time, existing.duration_min)
                    ) {
                        throw new ConflictException(
                            `One of the teachers is already busy with group "${existing.name}" at ${existing.start_time}`,
                        )
                    }
                }
            }
        }

        const updatedGroup = await this.prisma.group.update({
            where: { id: groupId },
            data: {
                name: payload.name,
                room_id: payload.roomId,
                lesson_days: payload.lessonDays,
                start_time: payload.startTime,
                start_date: payload.startDate ? new Date(payload.startDate) : undefined,
                status: payload.status,
            },
        })

        return {
            message: 'Group updated successfully',
            group: updatedGroup,
        }
    }

    async deleteGroup(user: ActiveUserData, groupId: number) {
        const group = await this.prisma.group.findFirst({
            where: {
                id: groupId,
                center_id: user.centerId!,
                branch_id: user.activeBranchId ?? undefined,
                deleted_at: null,
            },
            select: { id: true },
        })

        if (!group) {
            throw new NotFoundException(`Group with ID ${groupId} not found`)
        }

        const now = new Date()

        await this.prisma.$transaction(async (tx) => {
            await tx.group.update({
                where: { id: groupId },
                data: {
                    status: Status.deleted,
                    deleted_at: now,
                },
            })

            await tx.teacherGroup.updateMany({
                where: {
                    group_id: groupId,
                    deleted_at: null,
                },
                data: {
                    status: Status.deleted,
                    deleted_at: now,
                },
            })
        })

        return {
            message: 'Group deleted successfully',
        }
    }

    async assignTeacher(user: ActiveUserData, groupId: number, payload: AssignTeacherDto) {
        const group = await this.prisma.group.findFirst({
            where: {
                id: groupId,
                center_id: user.centerId!,
                branch_id: user.activeBranchId ?? undefined,
                deleted_at: null,
            },
            include: {
                course: {
                    select: {
                        duration_month: true,
                    },
                },
            },
        })

        if (!group) {
            throw new NotFoundException(`Group with ID ${groupId} not found`)
        }

        const teacher = await this.prisma.teacherProfile.findFirst({
            where: {
                user_id: payload.teacherId,
                center_id: user.centerId!,
                branch_id: group.branch_id,
                deleted_at: null,
                status: Status.active,
            },
            select: { user_id: true },
        })

        if (!teacher) {
            throw new NotFoundException(`Teacher with ID ${payload.teacherId} not found in this branch`)
        }

        const alreadyAssigned = await this.prisma.teacherGroup.findFirst({
            where: {
                group_id: groupId,
                teacher_id: payload.teacherId,
                deleted_at: null,
                status: Status.active,
            },
            select: { id: true },
        })

        if (alreadyAssigned) {
            throw new ConflictException(`Teacher with ID ${payload.teacherId} is already assigned to this group`)
        }

        if (group.status === Status.active) {
            const groupEndDate = this.getEndDate(group.start_date, group.course.duration_month)

            const teacherGroups = await this.prisma.group.findMany({
                where: {
                    branch_id: group.branch_id,
                    id: { not: groupId },
                    deleted_at: null,
                    status: Status.active,
                    lesson_days: { hasSome: group.lesson_days },
                    teacherGroups: {
                        some: {
                            teacher_id: payload.teacherId,
                            deleted_at: null,
                            status: Status.active,
                        },
                    },
                },
                select: {
                    id: true,
                    name: true,
                    start_date: true,
                    start_time: true,
                    duration_min: true,
                    course: {
                        select: {
                            duration_month: true,
                        },
                    },
                },
            })

            for (const existing of teacherGroups) {
                const existingEndDate = this.getEndDate(existing.start_date, existing.course.duration_month)
                if (
                    this.isDateOverlap(group.start_date, groupEndDate, existing.start_date, existingEndDate) &&
                    this.isTimeOverlap(group.start_time, group.duration_min, existing.start_time, existing.duration_min)
                ) {
                    throw new ConflictException(
                        `Teacher is already busy with group "${existing.name}" at ${existing.start_time}`,
                    )
                }
            }
        }

        const isPrimary = payload.isPrimary ?? false

        const assignment = await this.prisma.$transaction(async (tx) => {
            if (isPrimary) {
                await tx.teacherGroup.updateMany({
                    where: {
                        group_id: groupId,
                        is_primary: true,
                        deleted_at: null,
                    },
                    data: {
                        is_primary: false,
                    },
                })
            }

            return await tx.teacherGroup.create({
                data: {
                    center_id: user.centerId!,
                    branch_id: group.branch_id,
                    group_id: groupId,
                    teacher_id: payload.teacherId,
                    is_primary: isPrimary,
                },
            })
        })

        return {
            message: 'Teacher assigned to group successfully',
            assignment,
        }
    }

    async unassignTeacher(user: ActiveUserData, groupId: number, teacherId: number) {
        const group = await this.prisma.group.findFirst({
            where: {
                id: groupId,
                center_id: user.centerId!,
                branch_id: user.activeBranchId ?? undefined,
                deleted_at: null,
            },
            select: { id: true },
        })

        if (!group) {
            throw new NotFoundException(`Group with ID ${groupId} not found`)
        }

        const assignment = await this.prisma.teacherGroup.findFirst({
            where: {
                group_id: groupId,
                teacher_id: teacherId,
                deleted_at: null,
                status: Status.active,
            },
            select: { id: true, is_primary: true },
        })

        if (!assignment) {
            throw new NotFoundException(`Teacher with ID ${teacherId} is not assigned to this group`)
        }

        await this.prisma.teacherGroup.update({
            where: { id: assignment.id },
            data: {
                status: Status.deleted,
                deleted_at: new Date(),
                is_primary: false,
            },
        })

        return {
            message: 'Teacher unassigned from group successfully',
        }
    }

    async enrollStudent(user: ActiveUserData, groupId: number, payload: EnrollStudentDto) {
        return await this.prisma.$transaction(async (tx) => {
            const lockedGroups = await tx.$queryRaw<{ id: number; status: Status; room_id: number; branch_id: number }[]>`
                SELECT id, status, room_id, branch_id
                FROM "groups"
                WHERE id = ${groupId}
                  AND center_id = ${user.centerId!}
                  AND deleted_at IS NULL
                FOR UPDATE
            `

            const group = lockedGroups[0]
            if (!group || (user.activeBranchId && group.branch_id !== user.activeBranchId)) {
                throw new NotFoundException(`Group with ID ${groupId} not found`)
            }

            if (group.status !== Status.active) {
                throw new BadRequestException('Cannot enroll student into an inactive group')
            }

            const student = await tx.studentProfile.findFirst({
                where: {
                    user_id: payload.studentId,
                    center_id: user.centerId!,
                    branch_id: group.branch_id,
                    deleted_at: null,
                    status: Status.active,
                },
                select: {
                    id: true,
                    fullname: true,
                },
            })

            if (!student) {
                throw new NotFoundException(`Student with ID ${payload.studentId} not found in this branch`)
            }

            const existingEnrollment = await tx.studentGroup.findUnique({
                where: {
                    student_id_group_id: {
                        student_id: payload.studentId,
                        group_id: groupId,
                    },
                },
            })

            if (existingEnrollment && existingEnrollment.deleted_at === null) {
                throw new ConflictException('Student is already enrolled in this group')
            }

            const room = await tx.room.findFirst({
                where: {
                    id: group.room_id,
                    center_id: user.centerId!,
                    branch_id: group.branch_id,
                    deleted_at: null,
                },
                select: { capacity: true, status: true },
            })

            if (!room || room.status !== Status.active) {
                throw new ConflictException('Group room is not available')
            }

            const enrolledCount = await tx.studentGroup.count({
                where: {
                    group_id: groupId,
                    center_id: user.centerId!,
                    branch_id: group.branch_id,
                    deleted_at: null,
                    enrollment_status: {
                        in: [EnrollmentStatus.active, EnrollmentStatus.trial],
                    },
                },
            })

            if (enrolledCount >= room.capacity) {
                throw new ConflictException('Group room capacity is full')
            }

            const enrollmentStatus = payload.enrollmentStatus ?? EnrollmentStatus.active
            const joinedAt = payload.joinedAt ? new Date(payload.joinedAt) : new Date()

            const enrollment = existingEnrollment
                ? await tx.studentGroup.update({
                    where: { id: existingEnrollment.id },
                    data: {
                        enrollment_status: enrollmentStatus,
                        joined_at: joinedAt,
                        left_at: null,
                        frozen_from: null,
                        frozen_until: null,
                        frozen_reason: null,
                        discount_percent: payload.discountPercent ?? null,
                        deleted_at: null,
                    },
                })
                : await tx.studentGroup.create({
                    data: {
                        center_id: user.centerId!,
                        branch_id: group.branch_id,
                        student_id: payload.studentId,
                        group_id: groupId,
                        enrollment_status: enrollmentStatus,
                        joined_at: joinedAt,
                        discount_percent: payload.discountPercent,
                    },
                })

            await tx.groupActivityLog.create({
                data: {
                    center_id: user.centerId!,
                    branch_id: group.branch_id,
                    group_id: groupId,
                    user_id: user.id,
                    action: 'STUDENT_ENROLLED',
                    meta: {
                        studentUserId: payload.studentId,
                        studentProfileId: student.id,
                        fullname: student.fullname,
                        enrollmentStatus,
                        reEnrolled: Boolean(existingEnrollment),
                    },
                },
            })

            return {
                message : 'Student succesfully enrolled',
                enrollment
            }
        })
    }

    async freezeStudent(user: ActiveUserData,groupId: number,studentId: number,payload: FreezeStudentDto,) {
        const frozenFrom = new Date(payload.frozenFrom)
        const frozenUntil = new Date(payload.frozenUntil)

        if (frozenUntil < frozenFrom) {
            throw new BadRequestException('frozenUntil cannot be earlier than frozenFrom')
        }

        const enrollment = await this.prisma.studentGroup.findFirst({
            where: {
                group_id: groupId,
                student_id: studentId,
                center_id: user.centerId!,
                branch_id: user.activeBranchId ?? undefined,
                deleted_at: null,
            },
            include: {
                user: {
                    select: {
                        studentProfile: {
                            select: {
                                id: true,
                                fullname: true,
                            },
                        },
                    },
                },
            },
        })

        if (!enrollment) {
            throw new NotFoundException(`Enrollment not found for student ${studentId} in group ${groupId}`)
        }

        if (
            enrollment.enrollment_status !== EnrollmentStatus.active &&
            enrollment.enrollment_status !== EnrollmentStatus.trial
        ) {
            throw new BadRequestException(`Cannot freeze a student with status "${enrollment.enrollment_status}"`)
        }

        return await this.prisma.$transaction(async (tx) => {
            const updatedEnrollment = await tx.studentGroup.update({
                where: { id: enrollment.id },
                data: {
                    enrollment_status: EnrollmentStatus.frozen,
                    frozen_from: frozenFrom,
                    frozen_until: frozenUntil,
                    frozen_reason: payload.frozenReason,
                },
            })

            await tx.groupActivityLog.create({
                data: {
                    center_id: user.centerId!,
                    branch_id: enrollment.branch_id,
                    group_id: groupId,
                    user_id: user.id,
                    action: 'STUDENT_FROZEN',
                    meta: {
                        studentUserId: studentId,
                        studentProfileId: enrollment.user.studentProfile?.id ?? null,
                        fullname: enrollment.user.studentProfile?.fullname ?? null,
                        previousStatus: enrollment.enrollment_status,
                        frozenFrom: payload.frozenFrom,
                        frozenUntil: payload.frozenUntil,
                        frozenReason: payload.frozenReason ?? null,
                    },
                },
            })

            return updatedEnrollment
        })
    }

    async removeStudent(user: ActiveUserData,groupId: number,studentId: number,payload: RemoveStudentDto) {
        const enrollment = await this.prisma.studentGroup.findFirst({
            where: {
                group_id: groupId,
                student_id: studentId,
                center_id: user.centerId!,
                branch_id: user.activeBranchId ?? undefined,
                deleted_at: null,
            },
            include: {
                user: {
                    select: {
                        studentProfile: {
                            select: {
                                id: true,
                                fullname: true,
                            },
                        },
                    },
                },
            },
        })

        if (!enrollment) {
            throw new NotFoundException(`Enrollment not found for student ${studentId} in group ${groupId}`)
        }

        const nextStatus = payload.enrollmentStatus ?? EnrollmentStatus.removed
        const now = new Date()

        await this.prisma.$transaction(async (tx) => {
            await tx.studentGroup.update({
                where: { id: enrollment.id },
                data: {
                    enrollment_status: nextStatus,
                    left_at: now,
                    frozen_from: null,
                    frozen_until: null,
                    frozen_reason: null,
                    deleted_at: now,
                },
            })

            await tx.groupActivityLog.create({
                data: {
                    center_id: user.centerId!,
                    branch_id: enrollment.branch_id,
                    group_id: groupId,
                    user_id: user.id,
                    action: 'STUDENT_REMOVED',
                    meta: {
                        studentUserId: studentId,
                        studentProfileId: enrollment.user.studentProfile?.id ?? null,
                        fullname: enrollment.user.studentProfile?.fullname ?? null,
                        previousStatus: enrollment.enrollment_status,
                        newStatus: nextStatus,
                        reason: payload.reason ?? null,
                    },
                },
            })
        })

        return {
            message: 'Student removed from group successfully',
        }
    }

    async getGroupHistory(user: ActiveUserData, groupId: number) {
        const group = await this.prisma.group.findFirst({
            where: {
                id: groupId,
                center_id: user.centerId!,
                branch_id: user.activeBranchId ?? undefined,
                deleted_at: null,
                teacherGroups: user.role === Role.teacher
                    ? {
                        some: {
                            teacher_id: user.id,
                            deleted_at: null,
                            status: Status.active,
                        },
                    }
                    : undefined,
            },
            select: { id: true },
        })

        if (!group) {
            throw new NotFoundException(`Group with ID ${groupId} not found`)
        }

        const logs = await this.prisma.groupActivityLog.findMany({
            where: {
                group_id: groupId,
                center_id: user.centerId!,
                branch_id: user.activeBranchId ?? undefined,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        login_id: true,
                        role: true,
                        adminProfile: {
                            select: { fullname: true },
                        },
                        teacherProfile: {
                            select: { fullname: true },
                        },
                    },
                },
            },
            orderBy: { created_at: 'desc' },
        })

        return logs.map(({ user: actor, ...log }) => ({
            ...log,
            actor: {
                id: actor.id,
                login_id: actor.login_id,
                role: actor.role,
                fullname: actor.adminProfile?.fullname ?? actor.teacherProfile?.fullname ?? null,
            },
        }))
    }

    private toMinutes(time: string) {
        const [hours, minutes] = time.split(':').map(Number)
        return hours * 60 + minutes
    }   
    private getEndDate(startDate: Date, durationMonth: number) {
        const endDate = new Date(startDate)
        endDate.setMonth(endDate.getMonth() + durationMonth)
        return endDate
    }
    private isTimeOverlap(startA: string, durationA: number, startB: string, durationB: number) {
        const aStart = this.toMinutes(startA)
        const aEnd = aStart + durationA
        const bStart = this.toMinutes(startB)
        const bEnd = bStart + durationB

        return aStart <= bEnd && bStart <= aEnd
    }
    private isDateOverlap(startA: Date, endA: Date, startB: Date, endB: Date) {
        return startA < endB && startB < endA
    }
}