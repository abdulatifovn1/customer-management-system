import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class FreezeStudentDto {
    @ApiProperty({ example: '2026-12-20' })
    @IsDateString()
    frozenFrom: string

    @ApiProperty({ example: '2027-01-10' })
    @IsDateString()
    frozenUntil: string

    @ApiPropertyOptional({ example: 'Family vacation' })
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    frozenReason?: string
}