import { ExecutionContext } from '@nestjs/common/interfaces/index.js';
import { CanActivate } from '@nestjs/common/interfaces/index.js';
import { Reflector } from '@nestjs/core';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { PrismaService } from '../../core/database/prisma.service.js';
import { Role } from '../../generated/prisma/enums.js';
import { JwtService } from '@nestjs/jwt';
import { ActiveUserData } from '../decorators/current-user.decorator.js';

export interface JwtPayload {
  sub: number;
  loginId: number;
  role: Role;
  centerId: number | null;
  branchId: number | null;
  tv: number;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride('isPublic', [
      ctx.getClass(),
      ctx.getHandler(),
    ]);

    if (isPublic) {
      return true;
    }

    try {
        const req = ctx.switchToHttp().getRequest();
        const token = this.extractToken(req);

        if (!token) {
            throw new UnauthorizedException('No access-token was provided');
        }

        const payload: JwtPayload = await this.jwtService.verifyAsync(token);

        const userExists = await this.prisma.user.findFirst({
            where: {
            id: payload.sub,
            deleted_at: null,
            }
        });

        if (!userExists || userExists.status !== 'active'){
            throw new UnauthorizedException('Account is inactive or frozen')
        }

        if (userExists.token_version !== payload.tv){
            throw new UnauthorizedException('Token-version mismatch')
        }

        if (userExists.center_id){
            const centerExists = await this.prisma.center.findFirst({
                where : {
                    id : userExists.center_id,
                    deleted_at : null,
                }
            });

            if (!centerExists || centerExists.status !== 'active'){
                throw new UnauthorizedException(`Center is not active`)
            }
        }
        
        if (userExists.branch_id){
            const branchExists = await this.prisma.branch.findFirst({
                where : {
                    id : userExists.branch_id,
                    deleted_at : null,
                }
            });

            if (!branchExists || branchExists.status !== 'active'){
                throw new UnauthorizedException(`Branch is not active`)
            }
        }

        const activeUser : ActiveUserData = {
            id : userExists.id,
            loginId: userExists.login_id,
            role: userExists.role,
            centerId: userExists.center_id,
            branchId: userExists.branch_id,
            activeBranchId: userExists.branch_id,
            tokenVersion: userExists.token_version
        } 

        req.user = activeUser
        return true

    } catch (error: any) {
      throw new UnauthorizedException(error.message,'😌');
    }
  }

  private extractToken(req: Request) {
    const authHeaderExists = req.headers.authorization;
    if (!authHeaderExists) {
      return null;
    }
    const [type, token] = authHeaderExists.split(' ');
    return type == 'Bearer' ? token : null;
  }
}
