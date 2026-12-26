import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { type ActiveUserData, CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Role } from '../../generated/prisma/enums.js';
import { GroupsService } from './groups.service.js';
import { CreateGroupDto } from './dto/create-group.dto.js';
import { UpdateGroupDto } from './dto/update-group.dto.js';
import { AssignTeacherDto } from './dto/assign-teacher.dto.js';
import { EnrollStudentDto } from './dto/enroll-student.dto.js';
import { FreezeStudentDto } from './dto/freeze-student.dto.js';
import { RemoveStudentDto } from './dto/remove-student.dto.js';

@ApiTags('Groups')
@ApiBearerAuth()
@ApiHeader({
    name: 'x-branch-id',
    required: false,
    description: 'Branch ID (required for center_owner)',
})
@Controller('groups')
export class GroupsController {
    constructor(private groupsService: GroupsService) {}

    @Post()
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async createGroup(
        @CurrentUser() user: ActiveUserData,
        @Body() payload: CreateGroupDto,
    ) {
        return this.groupsService.createGroup(user, payload)
    }

    @Get()
    @Roles(Role.center_owner, Role.branch_admin, Role.admin, Role.teacher, Role.student)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin, teacher, student' })
    async getAllGroups(
        @CurrentUser() user: ActiveUserData,
    ) {
        return this.groupsService.getAllGroups(user)
    }

    @Get(':groupId')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin, Role.teacher, Role.student)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin, teacher, student' })
    async getOneGroup(
        @CurrentUser() user: ActiveUserData,
        @Param('groupId', ParseIntPipe) groupId: number,
    ) {
        return this.groupsService.getOneGroup(user, groupId)
    }
    
    @Get(':groupId/history')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin, Role.teacher)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin, teacher' })
    async getGroupHistory(
        @CurrentUser() user: ActiveUserData,
        @Param('groupId', ParseIntPipe) groupId: number,
    ) {
        return this.groupsService.getGroupHistory(user, groupId)
    }

    @Patch(':groupId')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async updateGroup(
        @CurrentUser() user: ActiveUserData,
        @Param('groupId', ParseIntPipe) groupId: number,
        @Body() payload: UpdateGroupDto,
    ) {
        return this.groupsService.updateGroup(user, groupId, payload)
    }

    @Post(':groupId/assign-teacher')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async assignTeacher(
        @CurrentUser() user: ActiveUserData,
        @Param('groupId', ParseIntPipe) groupId: number,
        @Body() payload: AssignTeacherDto,
    ) {
        return this.groupsService.assignTeacher(user, groupId, payload)
    }

    @Post(':groupId/enroll-student')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async enrollStudent(
        @CurrentUser() user: ActiveUserData,
        @Param('groupId', ParseIntPipe) groupId: number,
        @Body() payload: EnrollStudentDto,
    ) {
        return this.groupsService.enrollStudent(user, groupId, payload)
    }

    @Patch(':groupId/freeze-student/:studentId')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async freezeStudent(
        @CurrentUser() user: ActiveUserData,
        @Param('groupId', ParseIntPipe) groupId: number,
        @Param('studentId', ParseIntPipe) studentId: number,
        @Body() payload: FreezeStudentDto,
    ) {
        return this.groupsService.freezeStudent(user, groupId, studentId, payload)
    }

    @Patch(':groupId/remove-student/:studentId')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async removeStudent(
        @CurrentUser() user: ActiveUserData,
        @Param('groupId', ParseIntPipe) groupId: number,
        @Param('studentId', ParseIntPipe) studentId: number,
        @Body() payload: RemoveStudentDto,
    ) {
        return this.groupsService.removeStudent(user, groupId, studentId, payload)
    }

    @Delete(':groupId/unassign-teacher/:teacherId')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async removeTeacher(
        @CurrentUser() user: ActiveUserData,
        @Param('groupId', ParseIntPipe) groupId: number,
        @Param('teacherId', ParseIntPipe) teacherId: number,
    ) {
        return this.groupsService.unassignTeacher(user, groupId, teacherId)
    }

    @Delete(':groupId')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async deleteGroup(
        @CurrentUser() user: ActiveUserData,
        @Param('groupId', ParseIntPipe) groupId: number,
    ) {
        return this.groupsService.deleteGroup(user, groupId)
    }
}