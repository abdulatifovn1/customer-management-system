import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service.js';
import { ActiveUserData } from '../../common/decorators/current-user.decorator.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { AbstractInstanceResolver } from '@nestjs/core/injector/abstract-instance-resolver.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { Status } from '../../generated/prisma/enums.js';

@Injectable()
export class CoursesService {
    constructor(private prisma : PrismaService){}

    async createCourse(user : ActiveUserData, payload: CreateCourseDto){
        const existsCourse = await this.prisma.course.findFirst({
            where: {
                center_id: user.centerId!,
                name: payload.name,
                deleted_at: null,
        },
            select: { id: true },
        })

        if (existsCourse) {
            throw new ConflictException(`Course "${payload.name}" already exists in this center`)
        }

        return await this.prisma.course.create({
            data: {
                center_id: user.centerId!,
                name: payload.name,
                duration_min: payload.durationMin,
                duration_month: payload.durationMonth,
                price: payload.price,
                description: payload.description,
            },
        })

    }

    async getAllCourses(user : ActiveUserData){
        return await this.prisma.course.findMany({
            where : {
                center_id : user.centerId!,
                deleted_at : null,
            },
            include : {
                _count : {
                    select : {
                        groups: { where : {deleted_at : null}}
                    }
                }
            },
            orderBy : {created_at  : 'desc'}
        })
    }

    async updateCourse(user :ActiveUserData, courseId: number, payload: UpdateCourseDto){
        const course = await this.prisma.course.findFirst({
            where: {
                id: courseId,
                center_id: user.centerId!,
                deleted_at: null,
            },
            select: { id: true },
        })

        if (!course) {
            throw new NotFoundException(`Course with ID ${courseId} not found`)
        }

        if (payload.name) {
            const existingCourse = await this.prisma.course.findFirst({
                where: {
                    center_id: user.centerId!,
                    name: payload.name,
                    id: { not: courseId },
                    deleted_at: null,
                },
                select: { id: true },
            })

            if (existingCourse) {
                throw new ConflictException(`Course "${payload.name}" already exists in this center`)
            }
        }

        if (payload.status === Status.inactive) {
            const activeGroupsCount = await this.prisma.group.count({
                where: {
                    course_id: courseId,
                    deleted_at: null,
                    status: Status.active,
                },
            })

            if (activeGroupsCount > 0) {
                throw new ConflictException('Cannot deactivate a course that still has active groups')
            }
        }

        const updatedCourse = await this.prisma.course.update({
            where: { id: courseId },
            data: {
                name: payload.name,
                duration_min: payload.durationMin,
                duration_month: payload.durationMonth,
                price: payload.price,
                description: payload.description,
                status: payload.status,
            },
        })

        return {
            message: 'Course updated successfully',
            course: updatedCourse,
        }
    }

    async deleteCourse(user: ActiveUserData, courseId: number) {
        const course = await this.prisma.course.findFirst({
            where: {
                id: courseId,
                center_id: user.centerId!,
                deleted_at: null,
            },
            select: { id: true },
        })

        if (!course) {
            throw new NotFoundException(`Course with ID ${courseId} not found`)
        }

        const activeGroupsCount = await this.prisma.group.count({
            where: {
                course_id: courseId,
                deleted_at: null,
                status: Status.active,
            },
        })

        if (activeGroupsCount > 0) {
            throw new ConflictException('Cannot delete a course that still has active groups')
        }

        await this.prisma.course.update({
            where: { id: courseId },
            data: {
                status: Status.deleted,
                deleted_at: new Date(),
            },
        })

        return {
            message: 'Course deleted successfully',
        }
    }
}
