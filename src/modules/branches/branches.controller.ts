import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BranchesService } from './branches.service.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../generated/prisma/enums.js';
import { type ActiveUserData, CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { createBranchDto } from './dto/create-branch.dto.js';
import { updateBranchDto } from './dto/update-branch.dto.js';

@ApiTags('Branches')
@ApiBearerAuth()
@Controller('branches')
export class BranchesController {
    constructor(private readonly branchesService: BranchesService) {}

    @Post()
    @Roles(Role.center_owner)
    @ApiOperation({ summary: `Allowed roles✅: ${Role.center_owner}` })
    async createBranch(
        @CurrentUser() user: ActiveUserData, 
        @Body() payload: createBranchDto
    ) {
        return this.branchesService.createBranch(user.centerId!, payload)
    }

    @Get('all')
    @Roles(Role.center_owner)
    @ApiOperation({
        summary: `Allowed roles✅: ${Role.center_owner}`
    })
    async getAllBranches(@CurrentUser('centerId') centerId: number) {
        return this.branchesService.getAllBranches(centerId!)
    }

    @Get('current')
    @Roles(Role.branch_admin, Role.admin)
    @ApiOperation({
        summary: `Allowed roles✅: ${Role.branch_admin}, ${Role.admin}`
    })
    async getCurrentBranch(@CurrentUser() user: ActiveUserData) {
        return this.branchesService.getCurrentBranch(user.centerId!, user.branchId!)
    }

    @Patch('current')
    @Roles(Role.branch_admin)
    @ApiOperation({ summary: `Allowed roles✅: ${Role.branch_admin}` })
    async updateCurrentBranch(
        @CurrentUser() user: ActiveUserData,
        @Body() payload: updateBranchDto,
    ) {
        return this.branchesService.updateBranch(user.centerId!, user.branchId!, payload)
    }

    @Patch(':branchId')
    @Roles(Role.center_owner)
    @ApiOperation({ summary: `Allowed roles✅: ${Role.center_owner}` })
    async updateOneBranch(
        @CurrentUser() user: ActiveUserData,
        @Param('branchId', ParseIntPipe) branchId: number,
        @Body() payload: updateBranchDto,
    ) {
        return this.branchesService.updateBranch(user.centerId!, branchId, payload)
    }

    @Delete(':branchId')
    @Roles(Role.center_owner)
    @ApiOperation({ summary: `Allowed roles✅: ${Role.center_owner}` })
    async deleteBranch(
        @CurrentUser() user: ActiveUserData,
        @Param('branchId', ParseIntPipe) branchId: number,
    ) {
        return this.branchesService.deleteBranch(user.centerId!, branchId)
    }
}
