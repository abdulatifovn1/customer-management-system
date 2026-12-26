import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { EnrollmentStatus } from '../../../generated/prisma/enums.js';

export class EnrollStudentDto {
    @ApiProperty({ example: 12, description: 'Student user ID (users.id)' })
    @IsInt()
    @Min(1)
    studentId: number

    @ApiPropertyOptional({
        enum: [EnrollmentStatus.active, EnrollmentStatus.trial],
        example: EnrollmentStatus.active,
    })
    @IsOptional()
    @IsEnum([EnrollmentStatus.active, EnrollmentStatus.trial])
    enrollmentStatus?: EnrollmentStatus

    @ApiPropertyOptional({ example: '2026-12-19' })
    @IsOptional()
    @IsDateString()
    joinedAt?: string

    @ApiPropertyOptional({ example: 10, description: 'Optional discount percent (0-100)' })
    @IsOptional()
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0)
    @Max(100)
    discountPercent?: number
}