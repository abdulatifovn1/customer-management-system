import { Module } from '@nestjs/common';
import { PrismaModule } from './core/database/prisma.module.js';
import { UserSeederService } from './core/seed/user-seeder.service.js';
import { UserCredentialsService } from './common/utils/credentials.utils.js';


@Module({
  imports: [PrismaModule],
  providers: [
    UserSeederService,
    UserCredentialsService,
  ]
})
export class AppModule {}
