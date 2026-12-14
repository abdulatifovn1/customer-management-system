import { BadRequestException, CanActivate, ExecutionContext, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../core/database/prisma.service.js";
import { Reflector } from "@nestjs/core";
import { ActiveUserData } from "../decorators/current-user.decorator.js";

@Injectable()
export class TenantGuard implements CanActivate {
    constructor(
        private prisma : PrismaService,
        private reflector : Reflector,
    ){}

    async canActivate(ctx : ExecutionContext){
        const isPublic = this.reflector.getAllAndOverride('isPublic', [
            ctx.getClass(),
            ctx.getHandler(),
        ]);

        if (isPublic) {
            return true;
        }

        const req = ctx.switchToHttp().getRequest()
        const user : ActiveUserData | undefined = req.user

        if (!user || user.role === 'superadmin'){
            return true
        }

        const rawHeaderBranchId = req.headers['x-branch-id']
        const headerBranchId = rawHeaderBranchId ? Number(rawHeaderBranchId) : undefined

        if (headerBranchId && (!Number.isInteger(headerBranchId) || headerBranchId <= 0)){
            throw new BadRequestException('Invalid x-branch-id header')
        }

        if (user.role !== 'center_owner'){
            if (headerBranchId && user.branchId != headerBranchId){
                throw new ForbiddenException('Access to another branch is forbidden!')
            }
            user.activeBranchId = user.branchId
            return true
        }

        if (user.role === 'center_owner' && headerBranchId){
            const branch = await this.prisma.branch.findFirst({
                where : {
                    id : headerBranchId,
                    center_id : user.centerId!,
                    deleted_at : null,
                }
            })

            if (!branch){
                throw new NotFoundException('Branch not found!')
            }

            if (branch.status !== 'active'){
                throw new ForbiddenException('Selected branch is not active!')
            }

            user.activeBranchId = headerBranchId
        }
        return true
    }
}