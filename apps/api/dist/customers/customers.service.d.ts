import type { DbCustomer, DbLoyaltyLedger, DbLoyaltyProgram } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';
export declare class CustomersService {
    private readonly database;
    constructor(database: DatabaseService);
    /**
     * Automatically creates or deduplicates customer by normalized Egyptian mobile number on every order (FR-CRM-001).
     */
    upsertFromOrder(params: {
        storeId: string;
        name: string;
        phone: string;
        email?: string;
        address: Record<string, unknown>;
        orderTotalPiasters: number;
        marketingConsent: boolean;
    }): DbCustomer;
    findByPhone(storeId: string, rawOrNormalizedPhone: string): DbCustomer | undefined;
    getCustomer(storeId: string, customerId: string): DbCustomer;
    /**
     * Full customer profile with stats, average order value, order history, notes, tags, and consent (FR-CRM-002).
     */
    getCustomerProfile(storeId: string, customerId: string): {
        averageOrderValuePiasters: number;
        orders: import("@matjary/database").DbOrder[];
        id: string;
        storeId: string;
        name: string;
        phone: string;
        email?: string;
        notes?: string;
        tags: string[];
        addresses: Array<Record<string, unknown>>;
        isBlocked: boolean;
        marketingConsent: boolean;
        consentTimestamp?: string;
        whatsappOptedOut: boolean;
        totalOrders: number;
        totalSpentPiasters: number;
        refusedDeliveriesCount?: number;
        lastOrderAt?: string;
        savedAddresses?: Array<Record<string, unknown>>;
        wishlistProductIds?: string[];
        createdAt: string;
    };
    /**
     * Search, filter, and segment customers (FR-CRM-003, 004).
     */
    listCustomers(storeId: string, filters?: {
        search?: string;
        tag?: string;
        segment?: 'new' | 'repeat' | 'vip' | 'inactive' | 'refused_delivery' | 'blocked';
    }): DbCustomer[];
    updateCustomer(storeId: string, actorId: string, customerId: string, patch: {
        notes?: string;
        tags?: string[];
        marketingConsent?: boolean;
    }): DbCustomer;
    /**
     * Store-level COD phone blocklist (FR-CRM-005, FR-PAY-015).
     */
    setPhoneCodBlocklist(storeId: string, actorId: string, rawPhone: string, blocked: boolean): DbCustomer;
    isPhoneCodBlocked(storeId: string, rawOrNormalizedPhone: string): boolean;
    exportCustomersCsv(storeId: string): string;
    /**
     * Import customers via CSV with mandatory PDPL consent attestation (FR-CRM-006).
     */
    importCustomersCsv(storeId: string, actorId: string, csvContent: string, options: {
        consentAttested: boolean;
    }): {
        imported: number;
        skipped: number;
        errors: string[];
    };
    /**
     * PDPL Law 151/2020 Data Subject Requests: access, rectification, erasure (FR-CRM-007, NFR-PRV-005).
     */
    handleDataSubjectRequest(storeId: string, actorId: string, input: {
        customerPhone: string;
        type: 'access' | 'rectification' | 'erasure';
        updates?: {
            name?: string;
            email?: string;
        };
    }): {
        dsr: {
            id: `${string}-${string}-${string}-${string}-${string}`;
            storeId: string;
            customerPhone: string;
            type: "access" | "rectification" | "erasure";
            status: string;
            createdAt: string;
        };
        personalData: DbCustomer;
        ordersCount: number;
        orders: import("@matjary/database").DbOrder[];
        whatsappMessagesCount: number;
        customer?: undefined;
        anonymized?: undefined;
        customerId?: undefined;
    } | {
        dsr: {
            id: `${string}-${string}-${string}-${string}-${string}`;
            storeId: string;
            customerPhone: string;
            type: "access" | "rectification" | "erasure";
            status: string;
            createdAt: string;
        };
        customer: DbCustomer;
        personalData?: undefined;
        ordersCount?: undefined;
        orders?: undefined;
        whatsappMessagesCount?: undefined;
        anonymized?: undefined;
        customerId?: undefined;
    } | {
        dsr: {
            id: `${string}-${string}-${string}-${string}-${string}`;
            storeId: string;
            customerPhone: string;
            type: "access" | "rectification" | "erasure";
            status: string;
            createdAt: string;
        };
        anonymized: boolean;
        customerId: string;
        personalData?: undefined;
        ordersCount?: undefined;
        orders?: undefined;
        whatsappMessagesCount?: undefined;
        customer?: undefined;
    };
    /**
     * Request customer mobile OTP for passwordless login on storefront (FR-STF-009).
     */
    requestCustomerOtp(storeId: string, rawPhone: string): Promise<{
        sent: true;
        phone: string;
    }>;
    /**
     * Verify customer OTP and issue authenticated session (FR-STF-009).
     */
    verifyCustomerOtp(storeId: string, rawPhone: string, code: string): {
        customer: DbCustomer;
        token: string;
    };
    /**
     * Manage customer wishlist (FR-STF-009).
     */
    addToWishlist(storeId: string, customerId: string, productId: string): string[];
    removeFromWishlist(storeId: string, customerId: string, productId: string): string[];
    getWishlist(storeId: string, customerId: string): string[];
    /**
     * Manage saved shipping addresses (FR-STF-009).
     */
    addSavedAddress(storeId: string, customerId: string, address: Record<string, unknown>): Array<Record<string, unknown>>;
    listSavedAddresses(storeId: string, customerId: string): Array<Record<string, unknown>>;
    configureLoyalty(storeId: string, actorId: string, config: {
        enabled: boolean;
        earnRatePerEgp?: number;
        redeemPointsPerEgp?: number;
        minPointsToRedeem?: number;
    }): DbLoyaltyProgram;
    getLoyaltyConfig(storeId: string): DbLoyaltyProgram;
    getLoyaltyBalance(storeId: string, customerId: string): number;
    addLoyaltyPoints(storeId: string, customerId: string, orderTotalPiasters: number, orderId?: string): DbLoyaltyLedger;
    redeemLoyaltyPoints(storeId: string, customerId: string, pointsToRedeem: number, orderId?: string): {
        discountPiasters: number;
        remainingPoints: number;
    };
}
//# sourceMappingURL=customers.service.d.ts.map