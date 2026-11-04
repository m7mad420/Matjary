"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const admin_module_js_1 = require("./admin/admin.module.js");
const analytics_module_js_1 = require("./analytics/analytics.module.js");
const billing_module_js_1 = require("./billing/billing.module.js");
const catalog_module_js_1 = require("./catalog/catalog.module.js");
const core_module_js_1 = require("./core/core.module.js");
const customers_module_js_1 = require("./customers/customers.module.js");
const feedback_module_js_1 = require("./feedback/feedback.module.js");
const health_module_js_1 = require("./health/health.module.js");
const integrations_module_js_1 = require("./integrations/integrations.module.js");
const inventory_module_js_1 = require("./inventory/inventory.module.js");
const marketing_module_js_1 = require("./marketing/marketing.module.js");
const notifications_module_js_1 = require("./notifications/notifications.module.js");
const onboarding_module_js_1 = require("./onboarding/onboarding.module.js");
const orders_module_js_1 = require("./orders/orders.module.js");
const payments_module_js_1 = require("./payments/payments.module.js");
const shipping_module_js_1 = require("./shipping/shipping.module.js");
const staff_module_js_1 = require("./staff/staff.module.js");
const storefront_module_js_1 = require("./storefront/storefront.module.js");
const tenancy_module_js_1 = require("./tenancy/tenancy.module.js");
const tenant_context_middleware_js_1 = require("./tenancy/tenant-context.middleware.js");
const whatsapp_module_js_1 = require("./whatsapp/whatsapp.module.js");
let AppModule = class AppModule {
    configure(consumer) {
        consumer.apply(tenant_context_middleware_js_1.TenantContextMiddleware).forRoutes('*');
    }
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            core_module_js_1.CoreModule,
            tenancy_module_js_1.TenancyModule,
            health_module_js_1.HealthModule,
            onboarding_module_js_1.OnboardingModule,
            staff_module_js_1.StaffModule,
            notifications_module_js_1.NotificationsModule,
            catalog_module_js_1.CatalogModule,
            inventory_module_js_1.InventoryModule,
            storefront_module_js_1.StorefrontModule,
            customers_module_js_1.CustomersModule,
            marketing_module_js_1.MarketingModule,
            whatsapp_module_js_1.WhatsappModule,
            shipping_module_js_1.ShippingModule,
            payments_module_js_1.PaymentsModule,
            orders_module_js_1.OrdersModule,
            analytics_module_js_1.AnalyticsModule,
            billing_module_js_1.BillingModule,
            admin_module_js_1.AdminModule,
            feedback_module_js_1.FeedbackModule,
            integrations_module_js_1.IntegrationsModule,
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map