import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import {IsDateString,IsEmail,IsEnum,IsInt,IsNotEmpty,IsOptional,IsPhoneNumber,IsString,Min,} from 'class-validator'
import { Gender } from '../../../generated/prisma/enums.js'

export class CreateStudentDto {
  @ApiProperty({ example: 'Ali Valiyev' })
  @IsString()
  @IsNotEmpty()
  fullname: string

  @ApiProperty({ example: '+998901234567' })
  @IsPhoneNumber('UZ')
  phone: string

  @ApiPropertyOptional({ example: 'ali@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string

  @ApiProperty({ example: '2009-05-14' })
  @IsDateString()
  birthDate: string

  @ApiProperty({ enum: Gender, example: Gender.male })
  @IsEnum(Gender)
  gender: Gender

  @ApiPropertyOptional({ example: 'Tashkent' })
  @IsOptional()
  @IsString()
  address?: string

  @ApiPropertyOptional({ example: '@alivaliyev' })
  @IsOptional()
  @IsString()
  telegram?: string

  @ApiPropertyOptional({
    example: 1,
    description: 'Optional active group ID for immediate enrollment',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  groupId?: number
}