import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { LoginDto } from './dto/login.dto.js';
import { PrismaService } from '../../core/database/prisma.service.js';
import { JwtService } from '@nestjs/jwt';
import * as argon from 'argon2'
import { JwtPayload } from '../../common/guards/auth.guard.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';

@Injectable()
export class AuthService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly jwtService: JwtService,
    ) {}

    async login(payload: LoginDto) {
        const userExists = await this.prisma.user.findFirst({
            where : {
                login_id : payload.login_id,
                deleted_at : null
            },
            include : {
                adminProfile : true,
                teacherProfile : true,
                studentProfile : true,
            }
        })

        if (!userExists){
            throw new UnauthorizedException('Invalid login ID or password')
        }

        if (!await argon.verify(userExists.password_hash, payload.password)){
            throw new UnauthorizedException('Invalid login ID or password')
        }

        if (userExists.status !== 'active'){
            throw new UnauthorizedException('Account is inactive or frozen')
        }

        await this.prisma.user.update({
            where : {
                id : userExists.id
            },
            data : {
                last_login_at : new Date
            }
        })

        const jwtPayload : JwtPayload = {
            sub : userExists.id,
            loginId: userExists.login_id,
            role: userExists.role,
            centerId: userExists.center_id,
            branchId: userExists.branch_id,
            tv: userExists.token_version
        }

        const accessToken = await this.jwtService.signAsync(jwtPayload, {
            expiresIn :'30m'
        })

        const profile = userExists.adminProfile || userExists.teacherProfile || userExists.studentProfile
        
        return {
            user : {
                id : userExists.id,
                loginId: userExists.login_id,
                role: userExists.role,
                centerId: userExists.center_id,
                branchId: userExists.branch_id,
            },
            profile,
            accessToken
        }
    }

    async getMe(userId : number){
        const user = await this.prisma.user.findUniqueOrThrow({
            where : {
                id : userId
            },
            include : {
                adminProfile : true,
                teacherProfile : true,
                studentProfile: true
            }
        })

        const profile = user.adminProfile || user.teacherProfile || user.studentProfile
        
        return {
            id : user.id,
            loginId: user.login_id,
            role: user.role,
            centerId: user.center_id,
            branchId: user.branch_id,
            last_login_at : user.last_login_at,
            profile,
        }
    }

    async changePassword(userId : number, payload : ChangePasswordDto){
        const user = await this.prisma.user.findUniqueOrThrow({where : {id : userId}})

        if (!await argon.verify(user.password_hash, payload.currentPassword)){
            throw new BadRequestException('Current password is incorrect')
        }

        const newHashPassword = await argon.hash(payload.newPassword)

        const updatedUser = await this.prisma.user.update({
            where : {
                id : user.id
            },
            data : {
                password_hash : newHashPassword,
                token_version  : {increment : 1}
            }
        })

        const jwtPayload : JwtPayload = {
            sub : updatedUser.id,
            loginId: updatedUser.login_id,
            role: updatedUser.role,
            centerId: updatedUser.center_id,
            branchId: updatedUser.branch_id,
            tv: updatedUser.token_version
        }

        return {
            message : 'Password updated succesfully',
            accessToken : await this.jwtService.signAsync(jwtPayload)
        }
    }
}
