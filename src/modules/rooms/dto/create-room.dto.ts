import { ApiProperty } from '@nestjs/swagger'
import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator'

export class CreateRoomDto {
    @ApiProperty({ example: 'M.Faktor xonasi' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    name: string

    @ApiProperty({ example: 20 })
    @IsInt()
    @Min(1)
    capacity: number
}