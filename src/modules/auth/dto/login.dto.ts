import { ApiProperty } from '@nestjs/swagger'
import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator'
import { Type } from 'class-transformer'

export class LoginDto {
    @ApiProperty({ example: 10000})
    @IsNotEmpty()
    @Type(() => Number)
    @IsInt()
    @Min(10000)
    login_id : number

    @ApiProperty({ example: '123456' })
    @IsString()
    @IsNotEmpty()
    password : string
}