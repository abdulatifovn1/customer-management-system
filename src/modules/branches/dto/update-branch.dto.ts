import { PartialType } from "@nestjs/swagger";
import { createBranchDto } from "./create-branch.dto.js";

export class updateBranchDto extends PartialType(createBranchDto){}