import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common'
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger'
import { Role } from '../../generated/prisma/enums.js'
import { CurrentUser } from '../../common/decorators/current-user.decorator.js'
import type { ActiveUserData } from '../../common/decorators/current-user.decorator.js'
import { CreateRoomDto } from './dto/create-room.dto.js'
import { RoomsService } from './rooms.service.js'
import { Roles } from '../../common/decorators/roles.decorator.js'
import { UpdateRoomDto } from './dto/update-room.dto.js'

@ApiTags('Rooms')
@ApiBearerAuth()
@ApiHeader({
    name : 'x-branch-id',
    required : false,
    description:  'Required onlfy for center owner'
})
@Controller('rooms')
export class RoomsController {
    constructor(private roomsService : RoomsService){}

    @Post()
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({
        summary: `Allowed roles✅: ${Role.center_owner}, ${Role.branch_admin}, ${Role.admin}`,
    })
    async createRoom(
        @CurrentUser() user: ActiveUserData,
        @Body() payload: CreateRoomDto,
    ) {
        return this.roomsService.createRoom(user, payload)
    }

    @Get()
    @Roles(Role.center_owner, Role.branch_admin, Role.admin, Role.teacher)
    @ApiOperation({
        summary: `Allowed roles✅: ${Role.center_owner}, ${Role.branch_admin}, ${Role.admin}, ${Role.teacher}`,
    })
    async getAllRooms(@CurrentUser() user: ActiveUserData) {
        return this.roomsService.getAllRooms(user)
    }

    @Patch(':roomId')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({
        summary: `Allowed roles✅: ${Role.center_owner}, ${Role.branch_admin}, ${Role.admin}`,
    })
    async updateRoom(
        @CurrentUser() user: ActiveUserData,
        @Param('roomId', ParseIntPipe) roomId: number,
        @Body() payload: UpdateRoomDto,
    ) {
        return this.roomsService.updateRoom(user, roomId, payload)
    }

    @Delete(':roomId')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({
        summary: `Allowed roles✅: ${Role.center_owner}, ${Role.branch_admin}, ${Role.admin}`,
    })
    async deleteRoom(
        @CurrentUser() user: ActiveUserData,
        @Param('roomId', ParseIntPipe) roomId: number,
    ) {
        return this.roomsService.deleteRoom(user, roomId)
    }
}

