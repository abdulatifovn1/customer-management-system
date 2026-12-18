import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsPositive } from 'class-validator';

export class AssignTeacherDto {
    @ApiProperty({ example: 5, description: 'Teacher User ID' })
    @IsInt()
    @IsPositive()
    teacherId: number

    @ApiPropertyOptional({ example: false, description: 'Set true to make this teacher the primary mentor (demotes current primary)' })
    @IsOptional()
    @IsBoolean()
    isPrimary?: boolean
}