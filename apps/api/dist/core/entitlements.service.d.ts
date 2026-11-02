import { type PlanDefinition } from '@matjary/schemas';
import type { DbSubscription } from '@matjary/database';
import { DatabaseService } from './database.service.js';
export declare class EntitlementsService {
    private readonly database;
    private readonly plans;
    constructor(database: DatabaseService);
    listPlans(): PlanDefinition[];
    getPlan(code: PlanDefinition['code']): PlanDefinition;
    upsertPlan(plan: PlanDefinition): PlanDefinition;
    getSubscription(storeId: string): DbSubscription;
    getActivePlan(storeId: string): PlanDefinition;
    /**
     * Verifies store is operational, subscription is not suspended/cancelled,
     * and owner mobile phone is verified via OTP before accepting live orders (FR-ONB-002, FR-SUB-006).
     */
    assertStoreActiveForOrders(storeId: string): void;
    assertMaxProducts(storeId: string, addingCount?: number): void;
    assertMaxStaff(storeId: string, addingCount?: number): void;
    assertMaxOrdersPerMonth(storeId: string): void;
    assertCustomDomainAllowed(storeId: string): void;
    assertOnlinePaymentsAllowed(storeId: string): void;
    assertCourierIntegrationsAllowed(storeId: string, carrierName: string): void;
    assertWhatsappAutomationAllowed(storeId: string): void;
}
//# sourceMappingURL=entitlements.service.d.ts.map