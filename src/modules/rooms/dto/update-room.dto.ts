import { ApiPropertyOptional, PartialType } from '@nestjs/swagger'
import { Status } from '../../../generated/prisma/enums.js'
import { IsIn, IsOptional } from 'class-validator'
import { CreateRoomDto } from './create-room.dto.js'

export class UpdateRoomDto extends PartialType(CreateRoomDto) {
    @ApiPropertyOptional({ enum: [Status.active, Status.inactive] })
    @IsOptional()
    @IsIn([Status.active, Status.inactive])
    status?: Status
    
}

