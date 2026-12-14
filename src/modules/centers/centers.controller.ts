import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CentersService } from './centers.service.js';
import { CreateCenterDto } from './dto/create-center.dto.js';
import { type ActiveUserData, CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../generated/prisma/enums.js';
import { UpdateCenterDto } from './dto/update-center.dto.js';

@ApiTags('Centers')
@ApiBearerAuth()
@Controller('centers')
export class CentersController {
    constructor(
        private centersService : CentersService
    ){}

    @Post()
    @Roles('superadmin')
    @ApiOperation({summary : `Allowed roles✅: ${Role.superadmin}`})
    async createCenter(
        @Body() payload : CreateCenterDto,
    ){
        return this.centersService.createCenter(payload)
    }

    @Get('all')
    @Roles('superadmin')
    @ApiOperation({ summary: `Allowed roles✅: ${Role.superadmin}` })
    async getAllCenters() {
        return this.centersService.getAllCenters()
    }

    @Get('current')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({ summary: `Allowed roles✅: ${Role.center_owner}, ${Role.branch_admin}, ${Role.admin}` })
    async getCurrentCenter(@CurrentUser() user: ActiveUserData) {
        return this.centersService.getOneCenter(user.centerId!)
    }

    @Patch('current')
    @Roles('center_owner')
    @ApiOperation({summary : `Allowed roles✅: ${Role.center_owner}`})
    async updateCurrentCenter(
        @CurrentUser() user : ActiveUserData,
        @Body() payload : UpdateCenterDto,
    ){
        return this.centersService.updateCenter(user.centerId!,payload)
    }

    @Get(':centerId')
    @Roles('superadmin')
    @ApiOperation({ summary: `Allowed roles✅: ${Role.superadmin}` })
    async getOneCenter(@Param('centerId', ParseIntPipe) centerId : number,) {
        return this.centersService.getOneCenter(centerId)
    }

    @Patch(':centerId')
    @Roles('superadmin')
    @ApiOperation({summary : `Allowed roles✅: ${Role.superadmin}`})
    async updateCenter(
        @Param('centerId', ParseIntPipe) centerId : number,
        @Body() payload : UpdateCenterDto,
    ){
        return this.centersService.updateCenter(centerId,payload)
    }


    @Delete(':centerId')
    @Roles(Role.superadmin)
    @ApiOperation({summary : `Allowed roles✅: ${Role.superadmin}`})
    async deleteCenter(
        @Param('centerId', ParseIntPipe) centerId: number
    ){
        return this.centersService.deleteCenter(centerId)
    }
    
}
