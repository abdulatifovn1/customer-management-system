import { Module } from '@nestjs/common';
import { StudentsController } from './students.controller.js';
import { StudentsService } from './students.service.js';
import { UserCredentialsService } from '../../common/utils/credentials.utils.js';

@Module({
  controllers: [StudentsController],
  providers: [
    StudentsService,
    UserCredentialsService,
  ]
})
export class StudentsModule {}
