import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { AdminModule } from './admin/admin.module.js';
import { AnalyticsModule } from './analytics/analytics.module.js';
import { BillingModule } from './billing/billing.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { CoreModule } from './core/core.module.js';
import { CustomersModule } from './customers/customers.module.js';
import { FeedbackModule } from './feedback/feedback.module.js';
import { HealthModule } from './health/health.module.js';
import { IntegrationsModule } from './integrations/integrations.module.js';
import { InventoryModule } from './inventory/inventory.module.js';
import { MarketingModule } from './marketing/marketing.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { OnboardingModule } from './onboarding/onboarding.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { ShippingModule } from './shipping/shipping.module.js';
import { StaffModule } from './staff/staff.module.js';
import { StorefrontModule } from './storefront/storefront.module.js';
import { TenancyModule } from './tenancy/tenancy.module.js';
import { TenantContextMiddleware } from './tenancy/tenant-context.middleware.js';
import { WhatsappModule } from './whatsapp/whatsapp.module.js';

@Module({
  imports: [
    CoreModule,
    TenancyModule,
    HealthModule,
    OnboardingModule,
    StaffModule,
    NotificationsModule,
    CatalogModule,
    InventoryModule,
    StorefrontModule,
    CustomersModule,
    MarketingModule,
    WhatsappModule,
    ShippingModule,
    PaymentsModule,
    OrdersModule,
    AnalyticsModule,
    BillingModule,
    AdminModule,
    FeedbackModule,
    IntegrationsModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(TenantContextMiddleware).forRoutes('*');
  }
}
