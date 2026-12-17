import { Module } from '@nestjs/common';
import { TeachersController } from './teachers.controller.js';
import { TeachersService } from './teachers.service.js';
import { UserCredentialsService } from '../../common/utils/credentials.utils.js';

@Module({
  controllers: [TeachersController],
  providers: [TeachersService, UserCredentialsService]
})
export class TeachersModule {}
