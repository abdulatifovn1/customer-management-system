import { ApiPropertyOptional, PartialType } from '@nestjs/swagger'
import { IsIn, IsInt, IsOptional, IsPositive, IsString } from 'class-validator'
import { Status } from '../../../generated/prisma/enums.js'
import { CreateTeacherDto } from './create-teacher.dto.js'
import { Transform } from 'class-transformer'

export class UpdateTeacherDto extends PartialType(CreateTeacherDto) {
    @ApiPropertyOptional({ enum: [Status.active, Status.inactive], example: Status.active })
    @IsOptional()
    @IsIn([Status.active, Status.inactive])
    status?: Status

    @ApiPropertyOptional({ example: 2, description: 'Target branch ID (center_owner only)' })
    @IsOptional()
    @IsInt()
    @IsPositive()
    branchId?: number

    @ApiPropertyOptional({ example: '/uploads/teacher-avatar.png' })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsOptional()
    @IsString()
    photo?: string
}