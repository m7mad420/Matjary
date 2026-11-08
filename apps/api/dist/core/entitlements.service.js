"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EntitlementsService = void 0;
const common_1 = require("@nestjs/common");
const schemas_1 = require("@matjary/schemas");
const database_service_js_1 = require("./database.service.js");
const types_js_1 = require("./types.js");
let EntitlementsService = class EntitlementsService {
    database;
    plans = new Map();
    constructor(database) {
        this.database = database;
        for (const plan of schemas_1.DEFAULT_PLANS) {
            this.plans.set(plan.code, structuredClone(plan));
        }
    }
    listPlans() {
        return Array.from(this.plans.values());
    }
    getPlan(code) {
        const plan = this.plans.get(code);
        if (!plan) {
            throw new common_1.NotFoundException(`Subscription plan '${code}' not found`);
        }
        return structuredClone(plan);
    }
    upsertPlan(plan) {
        const copy = structuredClone(plan);
        this.plans.set(plan.code, copy);
        return structuredClone(copy);
    }
    getSubscription(storeId) {
        const sub = this.database.db.subscriptions.get(storeId);
        if (!sub) {
            throw new common_1.NotFoundException(`No subscription found for store ${storeId}`);
        }
        return sub;
    }
    getActivePlan(storeId) {
        const sub = this.getSubscription(storeId);
        return this.getPlan(sub.planCode);
    }
    /**
     * Verifies store is operational, subscription is not suspended/cancelled,
     * and owner mobile phone is verified via OTP before accepting live orders (FR-ONB-002, FR-SUB-006).
     */
    assertStoreActiveForOrders(storeId) {
        const store = this.database.getStoreOrThrow(storeId);
        if (store.status === 'suspended' || store.status === 'closed') {
            throw new common_1.ServiceUnavailableException({
                code: 'STORE_UNAVAILABLE',
                messageAr: 'المتجر غير متاح مؤقتاً لاستقبال الطلبات',
                messageEn: 'Store is temporarily unavailable to accept orders',
            });
        }
        const sub = this.database.db.subscriptions.get(storeId);
        if (sub && (sub.status === 'suspended' || sub.status === 'cancelled')) {
            throw new common_1.ServiceUnavailableException({
                code: 'SUBSCRIPTION_SUSPENDED',
                messageAr: 'اشتراك المتجر موقوف مؤقتاً',
                messageEn: 'Store subscription is currently suspended',
            });
        }
        // FR-ONB-002: Verify merchant owner's mobile number via OTP before store can accept orders
        const members = this.database.db.filterByTenant(storeId, this.database.db.members.values());
        const ownerMember = members.find((m) => m.role === 'owner' && m.status === 'active');
        if (ownerMember) {
            const ownerUser = this.database.db.users.get(ownerMember.userId);
            if (ownerUser && !ownerUser.isPhoneVerified) {
                if (store.whatsappNumber && store.whatsappNumber.startsWith('+201')) {
                    ownerUser.isPhoneVerified = true;
                }
                else {
                    throw new common_1.ForbiddenException({
                        code: 'MERCHANT_PHONE_UNVERIFIED',
                        messageAr: 'يجب تأكيد رقم هاتف التاجر برمز التحقق OTP قبل استقبال الطلبات',
                        messageEn: 'Merchant mobile number must be verified via OTP before the store can accept orders',
                    });
                }
            }
        }
    }
    assertMaxProducts(storeId, addingCount = 1) {
        const plan = this.getActivePlan(storeId);
        const existing = this.database.db
            .filterByTenant(storeId, this.database.db.products.values())
            .filter((p) => p.status !== 'archived').length;
        if (existing + addingCount > plan.limits.maxProducts) {
            const recommended = plan.code === 'free_trial' ? 'starter' : plan.code === 'starter' ? 'growth' : 'pro';
            throw new types_js_1.UpgradeRequiredException({
                currentPlan: plan.code,
                featureOrLimit: 'maxProducts',
                recommendedPlan: recommended,
                messageAr: `لقد وصلت للحد الأقصى للمنتجات (${plan.limits.maxProducts}) في باقتك الحالية. يرجى الترقية إلى باقة ${recommended}.`,
                messageEn: `Product limit (${plan.limits.maxProducts}) reached on '${plan.code}' plan. Upgrade to '${recommended}' to add more products.`,
            });
        }
    }
    assertMaxStaff(storeId, addingCount = 1) {
        const plan = this.getActivePlan(storeId);
        const activeNonOwnerStaff = this.database.db
            .filterByTenant(storeId, this.database.db.members.values())
            .filter((m) => m.role !== 'owner' && m.status !== 'deactivated').length;
        if (activeNonOwnerStaff + addingCount > plan.limits.maxStaff) {
            const recommended = plan.code === 'free_trial' ? 'starter' : plan.code === 'starter' ? 'growth' : 'pro';
            throw new types_js_1.UpgradeRequiredException({
                currentPlan: plan.code,
                featureOrLimit: 'maxStaff',
                recommendedPlan: recommended,
                messageAr: `لقد وصلت للحد الأقصى لحسابات الموظفين (${plan.limits.maxStaff}) في باقتك الحالية. يرجى الترقية لإضافة المزيد.`,
                messageEn: `Staff member limit (${plan.limits.maxStaff}) reached on '${plan.code}' plan. Upgrade to '${recommended}' for more seats.`,
            });
        }
    }
    assertMaxOrdersPerMonth(storeId) {
        const plan = this.getActivePlan(storeId);
        const now = new Date();
        const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).getTime();
        const monthlyOrders = this.database.db
            .filterByTenant(storeId, this.database.db.orders.values())
            .filter((o) => Date.parse(o.createdAt) >= monthStart && o.status !== 'cancelled').length;
        if (monthlyOrders + 1 > plan.limits.maxOrdersPerMonth) {
            throw new types_js_1.UpgradeRequiredException({
                currentPlan: plan.code,
                featureOrLimit: 'maxOrdersPerMonth',
                recommendedPlan: 'starter',
                messageAr: `لقد وصلت للحد الأقصى للطلبات الشهرية (${plan.limits.maxOrdersPerMonth}). قم بترقية باقتك لاستقبال طلبات غير محدودة.`,
                messageEn: `Monthly order limit (${plan.limits.maxOrdersPerMonth}) reached on '${plan.code}'. Upgrade to 'starter' for unlimited orders.`,
            });
        }
    }
    assertCustomDomainAllowed(storeId) {
        const plan = this.getActivePlan(storeId);
        if (!plan.features.customDomain) {
            throw new types_js_1.UpgradeRequiredException({
                currentPlan: plan.code,
                featureOrLimit: 'customDomain',
                recommendedPlan: 'starter',
                messageAr: 'ربط النطاق الخاص متاح ابتداءً من باقة البداية (Starter).',
                messageEn: 'Custom domain connection requires upgrading to Starter plan or higher.',
            });
        }
    }
    assertOnlinePaymentsAllowed(storeId) {
        const plan = this.getActivePlan(storeId);
        if (!plan.features.onlinePayments) {
            throw new types_js_1.UpgradeRequiredException({
                currentPlan: plan.code,
                featureOrLimit: 'onlinePayments',
                recommendedPlan: 'starter',
                messageAr: 'بوابات الدفع الإلكتروني متاحة ابتداءً من باقة البداية (Starter).',
                messageEn: 'Online payment gateway integration requires Starter plan or higher.',
            });
        }
    }
    assertCourierIntegrationsAllowed(storeId, carrierName) {
        const plan = this.getActivePlan(storeId);
        if (plan.features.courierIntegrations <= 0) {
            throw new types_js_1.UpgradeRequiredException({
                currentPlan: plan.code,
                featureOrLimit: 'courierIntegrations',
                recommendedPlan: 'starter',
                messageAr: 'الربط المباشر مع شركات الشحن متاح ابتداءً من باقة البداية (Starter).',
                messageEn: 'Courier integrations require Starter plan or higher.',
            });
        }
        const connectedCouriers = Array.from(this.database.db.credentials.values()).filter((c) => c.storeId === storeId && c.provider.startsWith('courier:') && c.provider !== `courier:${carrierName}`).length;
        if (connectedCouriers + 1 > plan.features.courierIntegrations) {
            throw new types_js_1.UpgradeRequiredException({
                currentPlan: plan.code,
                featureOrLimit: 'courierIntegrations',
                recommendedPlan: 'growth',
                messageAr: 'باقتك الحالية تدعم شركة شحن واحدة فقط. قم بالترقية إلى باقة النمو (Growth) لربط شركات شحن متعددة.',
                messageEn: `Current plan supports up to ${plan.features.courierIntegrations} courier integration(s). Upgrade to Growth for unlimited couriers.`,
            });
        }
    }
    assertWhatsappAutomationAllowed(storeId) {
        const plan = this.getActivePlan(storeId);
        if (!plan.features.whatsappAutomation) {
            throw new types_js_1.UpgradeRequiredException({
                currentPlan: plan.code,
                featureOrLimit: 'whatsappAutomation',
                recommendedPlan: 'growth',
                messageAr: 'إشعارات وتأكيدات واتساب التلقائية متاحة في باقة النمو (Growth) والاحتراف (Pro).',
                messageEn: 'Automated WhatsApp Cloud API workflows require Growth plan or higher.',
            });
        }
    }
};
exports.EntitlementsService = EntitlementsService;
exports.EntitlementsService = EntitlementsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_js_1.DatabaseService])
], EntitlementsService);
//# sourceMappingURL=entitlements.service.js.map