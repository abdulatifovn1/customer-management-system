import { ApiPropertyOptional, PartialType } from '@nestjs/swagger'
import { IsIn, IsOptional } from 'class-validator'
import { CreateCourseDto } from './create-course.dto.js'
import { Status } from '../../../generated/prisma/enums.js'

export class UpdateCourseDto extends PartialType(CreateCourseDto) {
    
    @ApiPropertyOptional({ enum: [Status.active, Status.inactive], example: Status.active })
    @IsOptional()
    @IsIn([Status.active, Status.inactive])
    status?: Status
}