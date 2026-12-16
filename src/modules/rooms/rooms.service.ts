import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service.js';
import { ActiveUserData } from '../../common/decorators/current-user.decorator.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { UpdateRoomDto } from './dto/update-room.dto.js';
import { EnrollmentStatus, Status } from '../../generated/prisma/enums.js';

@Injectable()
export class RoomsService {
    constructor(private prisma : PrismaService){}

    async createRoom(user : ActiveUserData, payload:  CreateRoomDto){
        if (!user.activeBranchId) {
            throw new BadRequestException('x-branch-id header is required for center_owner')
        }

        const name = payload.name.trim()

        const roomExists = await this.prisma.room.findFirst({
            where: {
                branch_id: user.activeBranchId,
                name,
                deleted_at: null,
            },
        })

        if (roomExists) {
            throw new ConflictException(`Room "${name}" already exists in this branch`)
        }

        return await this.prisma.room.create({
            data : {
                center_id : user.centerId!,
                branch_id : user.activeBranchId,
                name : name,
                capacity: payload.capacity,
            }
        })
    }


    async getAllRooms(user: ActiveUserData) {
        const branchId = user.activeBranchId || undefined

        return await this.prisma.room.findMany({
            where: {
                center_id: user.centerId!,
                branch_id: branchId,
                deleted_at: null,
            },
            orderBy: { created_at: 'asc' },
            include: {
                branch: {
                    select: {
                        id: true,
                        name: true,
                    },
                },

                _count: {
                    select: {
                        groups: { where: { deleted_at: null } },
                    },
                },
            },
        })

    }

    async updateRoom(user: ActiveUserData, roomId: number, payload: UpdateRoomDto) {
        const branchId = user.activeBranchId || undefined

        const room = await this.prisma.room.findFirst({
            where: {
                id: roomId,
                center_id: user.centerId!,
                branch_id: branchId,
                deleted_at: null,
            },
        })

        if (!room) {
            throw new NotFoundException(`Room ${roomId} not found`)
        }

        const name = payload.name?.trim()

        if (name) {
            const duplicate = await this.prisma.room.findFirst({
                where: {
                    branch_id: room.branch_id,
                    name,
                    deleted_at: null,
                    id: { not: roomId },
                },
            })

            if (duplicate) {
                throw new ConflictException(`Room "${name}" already exists in this branch`)
            }
        }

        if (payload.status === Status.inactive) {
            const activeGroupsCount = await this.prisma.group.count({
                where: {
                room_id: roomId,
                deleted_at: null,
                status: Status.active,
                },
            })

            if (activeGroupsCount > 0) {
                throw new ConflictException(
                    `Cannot deactivate room with ${activeGroupsCount} active groups. Reassign them first`,
                )
            }
        }

        if (payload.capacity! < room.capacity) {
            const activeGroups = await this.prisma.group.findMany({
                where: {
                    room_id: roomId,
                    deleted_at: null,
                    status: Status.active,
                },
                select: {
                    name: true,
                    _count: {
                        select: {
                            studentGroups: {
                                where: {
                                    deleted_at: null,
                                    enrollment_status: {
                                        in: [EnrollmentStatus.active, EnrollmentStatus.trial],
                                    },
                                },
                            },
                        },
                    },
                },
            })

            const overcrowdedGroup = activeGroups.find(
                (group) => group._count.studentGroups > payload.capacity!,
            )

            if (overcrowdedGroup) {
                throw new BadRequestException(
                    `Cannot reduce capacity to ${payload.capacity}: group "${overcrowdedGroup.name}" has ${overcrowdedGroup._count.studentGroups} active students`,
                )
            }
        }

        return await this.prisma.room.update({
            where: { id: roomId },
            data: {
                name,
                capacity: payload.capacity,
                status: payload.status,
            },
        })

    }

    async deleteRoom(user: ActiveUserData, roomId: number){
        const branchId = user.activeBranchId || undefined

        const room = await this.prisma.room.findFirst({
            where: {
                id: roomId,
                center_id: user.centerId!,
                branch_id: branchId,
                deleted_at: null,
            },
        })

        if (!room) {
            throw new NotFoundException(`Room ${roomId} not found`)
        }

        const activeGroupsCount = await this.prisma.group.count({
            where: {
                room_id: roomId,
                deleted_at: null,
                status: Status.active,
            },
        })

        if (activeGroupsCount > 0) {
            throw new ConflictException(
                `Cannot delete room with ${activeGroupsCount} active groups`,
            )
        }

        await this.prisma.room.update({
            where: { id: roomId },
            data: {
                status: Status.deleted,
                deleted_at: new Date(),
            },
        })

        return { message: `Room ${roomId} deleted successfully` }
    }
}
