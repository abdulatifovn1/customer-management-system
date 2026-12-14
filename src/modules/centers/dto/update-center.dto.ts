import { ApiPropertyOptional, PartialType, PickType } from "@nestjs/swagger";
import { CreateCenterDto } from "./create-center.dto.js";
import { IsOptional, IsString } from "class-validator";

export class UpdateCenterDto extends PartialType(
    PickType(CreateCenterDto,['name','phone','description'] as const)
){
    @ApiPropertyOptional({ example: '/uploads/center-logo.png' })
    @IsOptional()
    @IsString()
    logo? : string
}

