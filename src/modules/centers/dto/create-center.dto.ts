import { IsDateString, IsEmail, IsEnum, IsNotEmpty, IsOptional, IsPhoneNumber, IsString, MaxLength } from "class-validator"
import { Gender } from "../../../generated/prisma/enums.js"
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger"

export class CreateCenterDto {
    // Center

    @ApiProperty({ example: "Najot Ta'lim" })
    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    name : string


    @ApiPropertyOptional({ example: '+998788889888' })
    @IsOptional()
    @IsPhoneNumber('UZ')
    phone? : string

    @ApiPropertyOptional({ example: 'IT va zamonaviy kasblar markazi' })
    @IsOptional()
    @IsString()
    description? : string
    
    //Branch

    @ApiProperty({ example: 'Chilonzor filiali' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    branchName : string

    @ApiProperty({ example: '+998788889888' })
    @IsPhoneNumber('UZ')
    branchPhone : string

    @ApiProperty({ example: "Toshkent sh., Chilonzor tumani, Qatortol ko'chasi" })
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    branchAddress : string

    //Center owner

    @ApiProperty({ example: 'Ali Valiyev' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    ownerFullName : string

    @ApiProperty({ example: '+998901234567' })
    @IsPhoneNumber('UZ')    
    ownerPhone : string

    @ApiPropertyOptional({example : 'owner@gmail.com'})
    @IsEmail()
    @IsOptional()
    ownerEmail? : string

    @ApiPropertyOptional({example : '@alivaliyev'})
    @IsString()
    @IsOptional()
    ownerTelegram?  : string

    @ApiProperty({example : '1995-05-15'})
    @IsDateString()
    ownerBirthDate : string

    @ApiProperty({example : Gender.male, enum:Gender})
    @IsEnum(Gender)
    ownerGender : Gender

}