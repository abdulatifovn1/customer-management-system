import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { Status } from '../../../generated/prisma/enums.js';
import { CreateGroupDto } from './create-group.dto.js';

export class UpdateGroupDto extends PartialType(OmitType(CreateGroupDto, ['teacherIds', 'courseId'] as const)) {
    @ApiPropertyOptional({ enum: [Status.active, Status.inactive], example: Status.active })
    @IsOptional()
    @IsIn([Status.active, Status.inactive])
    status?: Status
}
