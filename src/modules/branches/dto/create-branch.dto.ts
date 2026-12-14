import { ApiProperty } from "@nestjs/swagger"
import { IsNotEmpty, IsPhoneNumber, IsString, MaxLength } from "class-validator"

export class createBranchDto {
    @ApiProperty({ example: 'Chilonzor filiali' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    name : string

    @ApiProperty({ example: '+998788889888' })
    @IsPhoneNumber('UZ')
    phone : string

    @ApiProperty({ example: "Toshkent sh., Chilonzor tumani, Qatortol ko'chasi" })
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    address : string
}