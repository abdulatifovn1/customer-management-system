import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Status } from '../../../generated/prisma/enums.js';
import { CreateStudentDto } from './create-student.dto.js';

export class UpdateStudentDto extends PartialType(
    OmitType(CreateStudentDto, ['groupId'] as const),
) {
    @ApiPropertyOptional({ example: 2, description: 'Target branch ID (center_owner only)' })
    @IsOptional()
    @IsInt()
    @Min(1)
    branchId?: number

    @ApiPropertyOptional({ example: '/uploads/student-avatar.png' })
    @IsOptional()
    @IsString()
    photo?: string

    @ApiPropertyOptional({ enum: [Status.active, Status.inactive], example: Status.active })
    @IsOptional()
    @IsEnum([Status.active, Status.inactive])
    status?: Status
}