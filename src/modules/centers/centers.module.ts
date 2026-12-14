import { Module } from '@nestjs/common';
import { CentersController } from './centers.controller.js';
import { CentersService } from './centers.service.js';
import { UserCredentialsService } from '../../common/utils/credentials.utils.js';

@Module({
  controllers: [CentersController],
  providers: [CentersService,UserCredentialsService]
})
export class CentersModule {}
