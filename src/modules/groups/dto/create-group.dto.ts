import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ArrayMinSize, ArrayUnique, IsArray, IsDateString, IsEnum, IsInt, IsNotEmpty, IsOptional, IsPositive, IsString, Matches, MaxLength } from 'class-validator';
import { WeekDay } from '../../../generated/prisma/enums.js';

export class CreateGroupDto {
    @ApiProperty({ example: 'Bootcamp Full Stack N30' })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsString()
    @IsNotEmpty()
    @MaxLength(150)
    name: string

    @ApiProperty({ example: 1 })
    @IsInt()
    @IsPositive()
    courseId: number

    @ApiProperty({ example: 2 })
    @IsInt()
    @IsPositive()
    roomId: number

    @ApiProperty({ enum: WeekDay, isArray: true, example: [WeekDay.monday, WeekDay.wednesday, WeekDay.friday] })
    @IsArray()
    @ArrayMinSize(1)
    @ArrayUnique()
    @IsEnum(WeekDay, { each: true })
    lessonDays: WeekDay[]

    @ApiProperty({ example: '15:00', description: '24-hour format HH:mm' })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, { message: 'startTime must be in HH:mm format' })
    startTime: string

    @ApiProperty({ example: '2026-12-20', description: 'YYYY-MM-DD' })
    @IsDateString()
    startDate: string

    @ApiPropertyOptional({ example: [5, 8], description: 'Teacher User IDs (first one is marked is_primary: true)' })
    @IsOptional()
    @IsArray()
    @ArrayUnique()
    @IsInt({ each: true })
    @IsPositive({ each: true })
    teacherIds?: number[]
}