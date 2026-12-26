import { ConfigModule } from '@nestjs/config'
import { Module } from '@nestjs/common';
import { PrismaModule } from './core/database/prisma.module.js';
import { UserSeederService } from './core/seed/user-seeder.service.js';
import { UserCredentialsService } from './common/utils/credentials.utils.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './common/guards/auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { TenantGuard } from './common/guards/tenant.guard.js';
import { CentersModule } from './modules/centers/centers.module.js';
import { UploadsModule } from './modules/uploads/uploads.module.js';
import { BranchesModule } from './modules/branches/branches.module.js';
import { StaffModule } from './modules/staff/staff.module.js';
import { RoomsModule } from './modules/rooms/rooms.module.js';
import { CoursesModule } from './modules/courses/courses.module.js';
import { TeachersModule } from './modules/teachers/teachers.module.js';
import { GroupsModule } from './modules/groups/groups.module.js';
import { StudentsModule } from './modules/students/students.module.js';


@Module({
  imports: [
    ConfigModule.forRoot({isGlobal:true}),
    PrismaModule,
    AuthModule,
    CentersModule,
    BranchesModule,
    UploadsModule,
    StaffModule,
    RoomsModule,
    CoursesModule,
    TeachersModule,
    StudentsModule,
    GroupsModule,
  ],
  providers: [
    UserSeederService,
    UserCredentialsService,
    {
      provide : APP_GUARD,
      useClass : AuthGuard,
    },
    {
      provide : APP_GUARD,
      useClass : RolesGuard,
    },
    {
      provide : APP_GUARD,
      useClass : TenantGuard,
    },
  ]
})
export class AppModule {}
