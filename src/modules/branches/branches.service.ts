import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service.js';
import { createBranchDto } from './dto/create-branch.dto.js';
import { ActiveUserData } from '../../common/decorators/current-user.decorator.js';
import { updateBranchDto } from './dto/update-branch.dto.js';
import { Status } from '../../generated/prisma/enums.js';

@Injectable()
export class BranchesService {
    constructor(
        private prisma : PrismaService
    ){}

    async createBranch(centerId : number, payload : createBranchDto){
        const name = payload.name.trim()
        const address = payload.address.trim()

        const dublicate = await this.prisma.branch.findFirst({
            where : {
                center_id : centerId,
                deleted_at : null,
                OR : [{name : name},{phone : payload.phone}]
            }
        }) 

        if (dublicate){
            throw new ConflictException(
                dublicate.name == name ? `Branch ${name} already exists` : `Phone ${payload.phone} already exists`
            )
        }

        return await this.prisma.branch.create({
            data : {
                center_id : centerId,
                name : name,
                phone : payload.phone,
                address : address
            }
        })
    }

    async getAllBranches(centerId : number){
        return await this.prisma.branch.findMany({
            where : {
                center_id : centerId,
                deleted_at : null,
            },
            orderBy : {created_at : "desc"},
            include : {
                _count : {
                    select : {
                        rooms : {where : {deleted_at : null}},
                        groups : {where : {deleted_at : null}},
                        users : {where : {deleted_at : null}},
                    }
                }
            }
        })
    }

    async getCurrentBranch(centerId : number, branchId : number){
        const branch = await this.prisma.branch.findFirst({
            where : {
                id : branchId,
                center_id : centerId,
                deleted_at : null,
            },
            include : {
                _count : {
                    select : {
                        rooms : {where : {deleted_at : null}},
                        groups : {where : {deleted_at : null}},
                        users : {where : {deleted_at : null}},
                    }
                }
            }
        })

        if (!branch){
            throw new NotFoundException(`Branch ${branchId} not found`);
        }
        
        return branch
    }

    async updateBranch(centerId : number, branchId : number, payload : updateBranchDto){
        const branch = await this.prisma.branch.findFirst({
            where: {
                id: branchId,
                center_id: centerId,
                deleted_at: null,
            },
        })

        if (!branch) {
            throw new NotFoundException(`Branch ${branchId} not found`)
        }

        const name = payload.name?.trim()
        const address = payload.address?.trim()

        if (name) {
            const nameExists = await this.prisma.branch.findFirst({
                where: {
                center_id: centerId,
                deleted_at: null,
                id: { not: branchId },
                name : name,
                },
            })

            if (nameExists) {
                throw new ConflictException(`Branch "${name}" already exists in this center`)
            }
        }

        if (payload.phone) {
            const phoneExists = await this.prisma.branch.findFirst({
                where: {
                center_id: centerId,
                deleted_at: null,
                id: { not: branchId },
                phone: payload.phone,
                },
            })
            if (phoneExists) {
                throw new ConflictException(`Branch phone "${payload.phone}" is already exists in this center`)
            }
        }

        return await this.prisma.branch.update({
            where: { id: branchId },
            data: {
                name : payload.name,
                phone: payload.phone,
                address: payload.address,
            },
        })
    
    }

    async deleteBranch(centerId: number, branchId : number){
        const branch = await this.prisma.branch.findFirst({
            where: {
            id: branchId,
            center_id: centerId,
            deleted_at: null,
            },
        });

        if (!branch) {
            throw new NotFoundException(`Branch ${branchId} not found`);
        }

        const groupsCount = await this.prisma.group.count({
            where : {
                branch_id : branchId,
                deleted_at : null,
                status : Status.active,
            }
        })

        if (groupsCount > 0){
            throw new ConflictException(`Cannot delete a branch with active groups ${groupsCount}`)
        }

        const now = new Date()

        await this.prisma.$transaction([
            this.prisma.branch.update({
            where: { id: branchId },
            data: {
                deleted_at: now,
                status: Status.deleted,
            },
            }),
            this.prisma.user.updateMany({
            where: {
                branch_id: branchId,
                deleted_at: null,
            },
            data: {
                deleted_at: now,
                status: Status.deleted,
                token_version: { increment: 1 },
            },
            }),
        ])

        return { message: `Branch ${branchId} deleted successfully` }
    }
}

