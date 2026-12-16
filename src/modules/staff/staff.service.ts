import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service.js';
import { UserCredentialsService } from '../../common/utils/credentials.utils.js';
import { ActiveUserData } from '../../common/decorators/current-user.decorator.js';
import { createStaffDto } from './dto/create-staff.dto.js';
import * as argon from 'argon2'
import { Role, Status } from '../../generated/prisma/enums.js';
import { updateStaffDto } from './dto/update-staff.dto.js';

@Injectable()
export class StaffService {
    constructor(
        private prisma : PrismaService,
        private userCredentialsService : UserCredentialsService,
    ){}

    async createStaff(user : ActiveUserData, payload : createStaffDto){
        const centerId = user.centerId!
        let finalBranchId: number

        if (user.role === 'center_owner'){
            if (!payload.branchId){
                throw new BadRequestException(`branchId is required for center_owner!`)
            }
            finalBranchId = payload.branchId
        }

        // if user.role === branch_admin
        else {

            if (payload.role != 'admin'){
                throw new ForbiddenException(`Branch admin can create only admins`)
            }
            if (payload.branchId! !== user.branchId){
                throw new ForbiddenException(`You can create staff only for your branch!`)
            }
            finalBranchId = user.branchId
        }

        const branchExists = await this.prisma.branch.findFirst({
            where : {
                id : finalBranchId,
                center_id : centerId,
                deleted_at : null
            }
        })

        if (!branchExists) {
            throw new NotFoundException(`Branch ${finalBranchId} not found`)
        }

        const phoneExists = await this.prisma.adminProfile.findFirst({
            where: {
                center_id: centerId,
                phone: payload.phone,
                deleted_at: null,
            },
        })

        if (phoneExists) {
            throw new ConflictException(`Phone "${payload.phone}" is already exists in this center!`)
        }

        return await this.prisma.$transaction(async tx => {
            const credentials = await this.userCredentialsService.generateUserCredentials(tx)
            const passwordHash = await argon.hash(credentials.temp_psw!)

            const staff = await tx.user.create({
                data : {
                    login_id : credentials.login_id,
                    password_hash : passwordHash,
                    role : payload.role,
                    center_id : centerId,
                    branch_id : finalBranchId,

                    adminProfile : {
                        create : {
                            center_id : centerId,
                            branch_id : finalBranchId,
                            fullname : payload.fullname.trim(),
                            phone : payload.phone,
                            email : payload.email,
                            telegram : payload.telegram,
                            birth_date : new Date(payload.birthDate),
                            gender : payload.gender,
                        }
                    },
                },
                include : {
                    adminProfile : true,
                }
            })

            return {
                id : staff.id,
                login_id : staff.login_id,
                password : credentials.temp_psw,
                role : staff.role,
                center_id : staff.center_id,
                branch_id : staff.branch_id,
                profile : staff.adminProfile    
            }
        })

    }

    async getAllStaff(user : ActiveUserData){
        const branchId = user.role === 'center_owner' ? undefined : user.branchId!

        return await this.prisma.user.findMany({
            where : {
                center_id : user.centerId,
                branch_id : branchId,
                deleted_at : null,
                role : {in : [Role.branch_admin,Role.admin]},
            },
            orderBy : {created_at : 'desc'},
            select : {
                id: true,
                login_id: true,
                role: true,
                center_id: true,
                branch_id: true,
                status: true,
                last_login_at: true,
                created_at: true,
                branch : {
                    select : {
                        id : true,
                        name : true,
                    }
                },
                adminProfile : true
            }
        })
    }

    async updateStaff(staffId : number,user: ActiveUserData,payload: updateStaffDto){
        const centerId = user.centerId!

        const target = await this.prisma.user.findFirst({
            where: {
                id: staffId,
                center_id: centerId,
                deleted_at: null,
                role: { in: [Role.branch_admin, Role.admin] },
            },
            include: {
                adminProfile: true,
            },
        })

        if (!target || !target.adminProfile) {
            throw new NotFoundException(`Staff ${staffId} not found`)
        }

        if (user.role === Role.branch_admin) {
            if (target.branch_id !== user.branchId) {
                throw new ForbiddenException(`Branch admin can only update own branch admin accounts`)
            }
            if (target.role !== Role.admin) {
                throw new ForbiddenException('Branch admin can only update admin accounts')
            }
            if (payload.role && payload.role !== Role.admin) {
                throw new ForbiddenException('Branch admin cannot change staff role')
            }
            if (payload.branchId && payload.branchId !== user.branchId) {
                throw new ForbiddenException('Branch admin cannot move staff to another branch')
            }
        }

        // if (user.role === center_owner)
        if (payload.branchId) {
            const branch = await this.prisma.branch.findFirst({
                where: {
                    id: payload.branchId,
                    center_id: centerId,
                    deleted_at: null,
                },
            })

            if (!branch) {
                throw new NotFoundException(`Branch ${payload.branchId} not found`)
            }
        }

        if (payload.phone) {
            const phoneExists = await this.prisma.adminProfile.findFirst({
                where: {
                center_id: centerId,
                phone: payload.phone,
                deleted_at: null,
                user_id: { not: staffId },
                },
            })
            if (phoneExists) {
                throw new ConflictException(`Phone "${payload.phone}" is already exists`)
            }
        }

        const shouldRotateToken =
            (payload.role && payload.role !== target.role) ||
            (payload.branchId && payload.branchId !== target.branch_id) ||
            (payload.status && payload.status !== target.status)

        const updatedUser = await this.prisma.user.update({
            where: { id: staffId },
            data: {
                role: payload.role,
                branch_id: payload.branchId,
                status: payload.status,
                token_version: shouldRotateToken ? { increment: 1 } : undefined,
                adminProfile: {
                    update: {
                        branch_id: payload.branchId,
                        fullname: payload.fullname?.trim(),
                        phone: payload.phone,
                        email: payload.email,
                        photo: payload.photo,
                        telegram: payload.telegram,
                        gender: payload.gender,
                        status: payload.status,
                    },
                },
            },
            select: {
                id: true,
                login_id: true,
                role: true,
                center_id: true,
                branch_id: true,
                status: true,
                last_login_at: true,
                created_at: true,
                updated_at: true,
                adminProfile: true,
            },
            })

        return updatedUser

    }

    async resetStaffPassword(user: ActiveUserData, staffId: number) {
        const centerId = user.centerId!

        const target = await this.prisma.user.findFirst({
            where: {
                id: staffId,
                center_id: centerId,
                deleted_at: null,
                role: { in: [Role.branch_admin, Role.admin] },
            },
        })

        if (!target) {
            throw new NotFoundException(`Staff ${staffId} not found`)
        }   

        if (user.role === Role.branch_admin) {
            if (target.branch_id !== user.branchId) {
                throw new ForbiddenException('You can only manage staff in your own branch')
            }
            if (target.role !== Role.admin) {
                throw new ForbiddenException('Branch admin can only manage admin accounts')
            }
        }

        const tempPassword = this.userCredentialsService.generateTemporaryPassword()
        const passwordHash = await argon.hash(tempPassword)

        await this.prisma.user.update({
            where: { id: staffId },
            data: {
                password_hash: passwordHash,
                token_version: { increment: 1 },
            },
        })

        return {
            login_id: target.login_id,
            password: tempPassword,
        }

    }

    async deleteStaff(user :ActiveUserData, staffId:number){
        const centerId = user.centerId!

        const target = await this.prisma.user.findFirst({
        where: {
            id: staffId,
            center_id: centerId,
            deleted_at: null,
            role: { in: [Role.branch_admin, Role.admin] },
        },
        })

        if (!target) {
            throw new NotFoundException(`Staff ${staffId} not found`)
        }

        if (user.role === Role.branch_admin) {
            if (target.branch_id !== user.branchId) {
                throw new ForbiddenException('You can only manage staff in your own branch')
            }
            if (target.role !== Role.admin) {
                throw new ForbiddenException('Branch admin can only manage admin accounts')
            }
        }

        const now = new Date()

        await this.prisma.$transaction([
            
            this.prisma.user.update({
                where: { id: staffId },
                data: {
                status: Status.deleted,
                deleted_at: now,
                token_version: { increment: 1 },
                },
            }),

            this.prisma.adminProfile.updateMany({
                where: { user_id: staffId, deleted_at: null },
                data: {
                status: Status.deleted,
                deleted_at: now,
                },
            }),
        ])

        return { message: `Staff ${staffId} deleted successfully` }
    }

}




