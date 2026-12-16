import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { type ActiveUserData, CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Role } from '../../generated/prisma/enums.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { CoursesService } from './courses.service.js';
import { HttpErrorByCode } from '@nestjs/common/utils/http-error-by-code.util.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';

@ApiTags('Courses')
@ApiBearerAuth()
@Controller('courses')
export class CoursesController {
    constructor(private coursesService : CoursesService){}

    @Post()
    @Roles(Role.center_owner)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner' })
    async createCourse(
        @CurrentUser() user: ActiveUserData, 
        @Body() payload: CreateCourseDto
        ) {
        return this.coursesService.createCourse(user, payload)
    }

    @Get()
    @Roles(Role.center_owner, Role.branch_admin, Role.admin, Role.teacher)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner, branch_admin, admin, teacher' })
    async getAllCourses(
        @CurrentUser() user: ActiveUserData, 
    ){
        return this.coursesService.getAllCourses(user)
    }

    @Patch(':courseId')
    @Roles(Role.center_owner)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner' })
    async updateCourse(
        @CurrentUser() user: ActiveUserData,
        @Param('courseId', ParseIntPipe) courseId: number,
        @Body() payload: UpdateCourseDto,
    ) {
        return this.coursesService.updateCourse(user, courseId, payload)
    }

    @Delete(':courseId')
    @Roles(Role.center_owner)
    @ApiOperation({ summary: 'Allowed roles✅: center_owner' })
    async deleteCourse(
        @CurrentUser() user: ActiveUserData,
        @Param('courseId', ParseIntPipe) courseId: number,
    ) {
        return this.coursesService.deleteCourse(user, courseId)
    }
}
