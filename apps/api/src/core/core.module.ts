import { Global, Module } from '@nestjs/common';
import { DatabaseService } from './database.service.js';
import { EntitlementsService } from './entitlements.service.js';
import { AuthGuard, PlatformAdminGuard, RbacGuard } from './guards.js';

@Global()
@Module({
  providers: [DatabaseService, EntitlementsService, AuthGuard, RbacGuard, PlatformAdminGuard],
  exports: [DatabaseService, EntitlementsService, AuthGuard, RbacGuard, PlatformAdminGuard],
})
export class CoreModule {}
