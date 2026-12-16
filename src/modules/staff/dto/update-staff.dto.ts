import { PartialGraphHost } from "@nestjs/core";
import { ApiPropertyOptional, OmitType, PartialType } from "@nestjs/swagger";
import { createStaffDto } from "./create-staff.dto.js";
import { IsIn, IsOptional, IsString } from "class-validator";
import { Status } from "../../../generated/prisma/enums.js";

export class updateStaffDto extends PartialType(
    OmitType(createStaffDto,['birthDate'] as const),
){
    @ApiPropertyOptional({ example: '/uploads/staff-profile.png' })
    @IsOptional()
    @IsString()
    photo?: string

    @ApiPropertyOptional({enum : [Status.active,Status.inactive, Status.frozen], example: `${Status.frozen}`})
    @IsOptional()
    @IsIn([Status.active, Status.inactive, Status.frozen])
    status? : Status
    
}