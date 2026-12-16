import { Module } from '@nestjs/common';
import { StaffController } from './staff.controller.js';
import { StaffService } from './staff.service.js';
import { UserCredentialsService } from '../../common/utils/credentials.utils.js';

@Module({
  controllers: [StaffController],
  providers: [
    StaffService,
    UserCredentialsService,
  ]
})
export class StaffModule {}
