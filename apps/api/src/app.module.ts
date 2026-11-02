import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { TenancyModule } from './tenancy/tenancy.module.js';
import { HealthModule } from './health/health.module.js';
import { TenantContextMiddleware } from './tenancy/tenant-context.middleware.js';

@Module({
  imports: [TenancyModule, HealthModule],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(TenantContextMiddleware).forRoutes('*');
  }
}

