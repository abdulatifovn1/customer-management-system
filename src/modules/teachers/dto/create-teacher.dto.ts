import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsDateString, IsEmail, IsEnum, IsNotEmpty, IsOptional, IsPhoneNumber, IsString, MaxLength } from 'class-validator';
import { Gender } from '../../../generated/prisma/enums.js';

export class CreateTeacherDto {
    @ApiProperty({ example: 'Alisher Karimov' })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsString()
    @IsNotEmpty()
    @MaxLength(150)
    fullname: string

    @ApiProperty({ example: '+998901234567' })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsPhoneNumber('UZ')
    phone: string

    @ApiPropertyOptional({ example: 'alisher@example.com' })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsOptional()
    @IsEmail()
    email?: string

    @ApiPropertyOptional({ example: '@alisher_dev' })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsOptional()
    @IsString()
    @MaxLength(100)
    telegram?: string

    @ApiProperty({ example: '1996-05-14', description: 'YYYY-MM-DD' })
    @IsDateString()
    birthDate: string

    @ApiProperty({ enum: Gender, example: Gender.male })
    @IsEnum(Gender)
    gender: Gender
    
}