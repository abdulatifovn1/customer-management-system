import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { type ActiveUserData, CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Role } from '../../generated/prisma/enums.js';
import { StudentsService } from './students.service.js';
import { CreateStudentDto } from './dto/create-student.dto.js';
import { UpdateStudentDto } from './dto/update-student.dto.js';

@ApiTags('Students')
@ApiBearerAuth()
@ApiHeader({
    name: 'x-branch-id',
    required: false,
    description: 'Branch ID required for center_owner',
})
@Controller('students')
export class StudentsController {
    constructor(private studentsService: StudentsService) {}

    @Post()
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async createStudent(
        @CurrentUser() user: ActiveUserData,
        @Body() payload: CreateStudentDto,
    ) {
        return this.studentsService.createStudent(user, payload)
    }

    @Get()
    @Roles(Role.center_owner, Role.branch_admin, Role.admin, Role.teacher)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin, teacher' })
    async getAllStudents(
        @CurrentUser() user: ActiveUserData,
    ) {
        return this.studentsService.getAllStudents(user)
    }

    @Get(':studentId')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin, Role.teacher, Role.student)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin, teacher, student' })
    async getOneStudent(
        @CurrentUser() user: ActiveUserData,
        @Param('studentId', ParseIntPipe) studentId: number,
    ) {
        return this.studentsService.getOneStudent(user, studentId)
    }

    @Patch(':studentId')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async updateStudent(
        @CurrentUser() user: ActiveUserData,
        @Param('studentId', ParseIntPipe) studentId: number,
        @Body() payload: UpdateStudentDto,
    ) {
        return this.studentsService.updateStudent(user, studentId, payload)
    }

    @Delete(':studentId')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin' })
    async deleteStudent(
        @CurrentUser() user: ActiveUserData,
        @Param('studentId', ParseIntPipe) studentId: number,
    ) {
        return this.studentsService.deleteStudent(user, studentId)
    }
}