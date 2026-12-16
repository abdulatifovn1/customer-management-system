import { ApiProperty } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import { IsInt, IsNotEmpty, IsNumber, IsPositive, IsString, MaxLength, Min } from 'class-validator'

export class CreateCourseDto {
    @ApiProperty({ example: 'Backend (Node.js & NestJS)' })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name: string

    @ApiProperty({ example: 120 })
    @IsInt()
    @IsPositive()
    durationMin: number

    @ApiProperty({ example: 8})
    @IsInt()
    @IsPositive()
    durationMonth: number

    @ApiProperty({ example: 2400000, description: 'Monthly course price in UZS' })
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0)
    price: number

    @ApiProperty({ example: 'Backend engineering course with PostgreSQL and Prisma ORM' })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsString()
    @IsNotEmpty()
    description: string
}