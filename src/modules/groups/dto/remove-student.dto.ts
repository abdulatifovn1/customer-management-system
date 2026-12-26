import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { EnrollmentStatus } from '../../../generated/prisma/enums.js';

export class RemoveStudentDto {
    @ApiPropertyOptional({
        enum: [EnrollmentStatus.removed, EnrollmentStatus.left, EnrollmentStatus.left_after_trial],
        default: EnrollmentStatus.removed,
    })
    @IsOptional()
    @IsEnum([EnrollmentStatus.removed, EnrollmentStatus.left, EnrollmentStatus.left_after_trial])
    enrollmentStatus?: EnrollmentStatus

    @ApiPropertyOptional({ example: 'Schedule conflict' })
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    reason?: string
}