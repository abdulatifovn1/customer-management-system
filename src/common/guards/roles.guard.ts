import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ActiveUserData } from "../decorators/current-user.decorator.js";

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(
        private reflector : Reflector
    ){}

    canActivate(ctx : ExecutionContext){
        const isPublic = this.reflector.getAllAndOverride('isPublic', [
            ctx.getClass(),
            ctx.getHandler(),
        ]);

        if (isPublic) {
            return true;
        }

        const allowedRoles = this.reflector.getAllAndOverride('roles',[
            ctx.getClass(),
            ctx.getHandler(),
        ])

        if (!allowedRoles || !allowedRoles.length){
            return true
        }

        const req = ctx.switchToHttp().getRequest()
        const user : ActiveUserData | undefined = req.user

        if (user && !allowedRoles.includes(user.role)){
            throw new ForbiddenException('Insufficient permission! 🥲')
        }

        return true
    }
}