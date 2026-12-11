import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator.js';
import { LoginDto } from './dto/login.dto.js';
import { AuthService } from './auth.service.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Role } from '../../generated/prisma/enums.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
    constructor(
        private authService : AuthService
    ){}

    @Post('login')
    @Public()
    @ApiOperation({ 
        summary : 'Public',
        description: 'Login with unique loginId and password' 
    })
    async login(@Body() payload : LoginDto){
        return this.authService.login(payload)
    }

    @Get('me')
    @ApiOperation({
        summary : `Allowed roles🔒: ${Role.superadmin}, ${Role.center_owner}, ${Role.branch_admin}, ${Role.admin}, ${Role.teacher}, ${Role.student  }`,
        description : 'Get current authenticated profile 👤',
    })
    @ApiBearerAuth()
    async getMe(@CurrentUser('id') userId : number){
        return this.authService.getMe(userId)
    }

    @Patch('change-password')
    @ApiOperation({
        summary : `Allowed roles🔒: ${Role.superadmin}, ${Role.center_owner}, ${Role.branch_admin}, ${Role.admin}, ${Role.teacher}, ${Role.student  }`,
    })
    @ApiBearerAuth()
    async changePassword(
        @CurrentUser('id') userId : number,
        @Body() payload : ChangePasswordDto
    ){
        return this.authService.changePassword(userId, payload)
    }
}
