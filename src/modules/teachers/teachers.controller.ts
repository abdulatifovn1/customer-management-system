import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { type ActiveUserData, CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Role } from '../../generated/prisma/enums.js';
import { TeachersService } from './teachers.service.js';
import { CreateTeacherDto } from './dto/create-teacher.dto.js';
import { UpdateTeacherDto } from './dto/update-teacher.dto.js';

@ApiTags('Teachers')
@ApiBearerAuth()
@ApiHeader({
    name: 'x-branch-id',
    required: false,
    description: 'Branch ID required for center_owner',
})
@Controller('teachers')
export class TeachersController {
    constructor(private teachersService: TeachersService) {}

    @Post()
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async createTeacher(
        @CurrentUser() user: ActiveUserData,
        @Body() payload: CreateTeacherDto,
    ) {
        return this.teachersService.createTeacher(user, payload)
    }

    @Get()
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async getAllTeachers(
        @CurrentUser() user: ActiveUserData,
    ) {
        return this.teachersService.getAllTeachers(user)
    }

    @Post(':teacherId/reset-password')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async resetTeacherPassword(
        @CurrentUser() user: ActiveUserData,
        @Param('teacherId', ParseIntPipe) teacherId: number,
    ) {
        return this.teachersService.resetTeacherPassword(user, teacherId)
    }

    @Get(':teacherId')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async getOneTeacher(
        @CurrentUser() user: ActiveUserData,
        @Param('teacherId', ParseIntPipe) teacherId: number,
    ) {
        return this.teachersService.getOneTeacher(user, teacherId)
    }

    @Patch(':teacherId')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async updateTeacher(
        @CurrentUser() user: ActiveUserData,
        @Param('teacherId', ParseIntPipe) teacherId: number,
        @Body() payload: UpdateTeacherDto,
    ) {
        return this.teachersService.updateTeacher(user, teacherId, payload)
    }

    @Delete(':teacherId')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async deleteTeacher(
        @CurrentUser() user: ActiveUserData,
        @Param('teacherId', ParseIntPipe) teacherId: number,
    ) {
        return this.teachersService.deleteTeacher(user, teacherId)
    }

}