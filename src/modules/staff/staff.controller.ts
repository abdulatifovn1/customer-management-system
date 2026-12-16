import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { StaffService } from './staff.service.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../generated/prisma/enums.js';
import { type ActiveUserData, CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { createStaffDto } from './dto/create-staff.dto.js';
import { updateStaffDto} from './dto/update-staff.dto.js';

@ApiTags('Staff')
@ApiBearerAuth()
@Controller('staff')
export class StaffController {
    constructor(
        private staffService : StaffService,
    ){}

    @Post()
    @Roles(Role.center_owner, Role.branch_admin)
    @ApiOperation({ summary: `Allowed roles✅: ${Role.center_owner} ${Role.branch_admin}` })
    async createStaff(@CurrentUser() user: ActiveUserData, @Body() payload: createStaffDto) {
        return this.staffService.createStaff(user, payload)
    }

    
    @Get('all')
    @Roles(Role.center_owner, Role.branch_admin, Role.admin)
    @ApiOperation({summary: `Allowed roles✅: ${Role.center_owner} ${Role.branch_admin} ${Role.admin}`})
    async getAllStaff(@CurrentUser() user : ActiveUserData){
        return this.staffService.getAllStaff(user)
    }

    @Post(':staffId/reset-password')
    @Roles(Role.center_owner, Role.branch_admin)
    @ApiOperation({summary: `Allowed roles✅: ${Role.center_owner} ${Role.branch_admin}`})
    async resetPasswordStaff(
        @Param('staffId', ParseIntPipe) staffId : number,
        @CurrentUser() user : ActiveUserData,
    ){
        return this.staffService.resetStaffPassword(user,staffId)
    }

    @Patch(':staffId')
    @Roles(Role.center_owner, Role.branch_admin)
    @ApiOperation({summary: `Allowed roles✅: ${Role.center_owner} ${Role.branch_admin}`})
    async updateStaff(
        @Param('staffId', ParseIntPipe) staffId : number,
        @Body() payload : updateStaffDto,
        @CurrentUser() user : ActiveUserData,
    ){
        return this.staffService.updateStaff(staffId,user,payload)
    }

    @Delete(':staffId')
    @Roles(Role.center_owner, Role.branch_admin)
    @ApiOperation({ summary: `Allowed roles✅: ${Role.center_owner} ${Role.branch_admin}` })
    async deleteStaff(
        @CurrentUser() user: ActiveUserData,
        @Param('staffId', ParseIntPipe) staffId: number,
    ) {
        return this.staffService.deleteStaff(user, staffId)
    }    

}
