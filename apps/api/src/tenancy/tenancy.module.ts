import { Global, Module } from '@nestjs/common';
import { CoreModule } from '../core/core.module.js';
import { TenantContextMiddleware } from './tenant-context.middleware.js';

@Global()
@Module({
  imports: [CoreModule],
  providers: [TenantContextMiddleware],
  exports: [TenantContextMiddleware],
})
export class TenancyModule {}
