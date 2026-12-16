import { IsDateString, IsEmail, IsEnum, IsIn, IsInt, IsNotEmpty, IsOptional, IsPhoneNumber, IsString, MaxLength, Min } from 'class-validator';
import { Gender, Role } from '../../../generated/prisma/enums.js';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class createStaffDto {
    @ApiProperty({enum : [Role.branch_admin,Role.admin], example : Role.admin})
    @IsIn([Role.branch_admin,Role.admin])
    role : Role

    @ApiPropertyOptional({example : 1})
    @IsOptional()
    @IsInt()
    @Min(1)
    branchId? : number

    @ApiProperty({ example: 'Alisher Karimov' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    fullname: string

    @ApiProperty({ example: '+998901112233' })
    @IsPhoneNumber('UZ')
    phone: string

    @ApiPropertyOptional({ example: 'sardor@example.com' })
    @IsOptional()
    @IsEmail()
    email?: string

    @ApiPropertyOptional({ example: '@sardorkarimov' })
    @IsOptional()
    @IsString()
    telegram?: string

    @ApiProperty({ example: '1998-03-20' })
    @IsDateString()
    birthDate: string

    @ApiProperty({ enum: Gender, example: Gender.male })
    @IsEnum(Gender)
    gender: Gender
}
