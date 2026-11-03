import type { ApiRequest } from '../core/types.js';
import { CustomersService } from './customers.service.js';
export declare class CustomersController {
    private readonly customers;
    constructor(customers: CustomersService);
    listCustomers(req: ApiRequest, search?: string, tag?: string, segment?: 'new' | 'repeat' | 'vip' | 'inactive' | 'refused_delivery' | 'blocked'): import("@matjary/database").DbCustomer[];
    importCsv(req: ApiRequest, body: {
        csv: string;
        consentAttested: boolean;
    }): {
        imported: number;
        skipped: number;
        errors: string[];
    };
    exportCsv(req: ApiRequest): {
        csv: string;
    };
    getProfile(req: ApiRequest, id: string): {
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
    updateCustomer(req: ApiRequest, id: string, body: {
        notes?: string;
        tags?: string[];
        marketingConsent?: boolean;
    }): import("@matjary/database").DbCustomer;
    setBlocklist(req: ApiRequest, body: {
        phone: string;
        blocked: boolean;
    }): import("@matjary/database").DbCustomer;
    processDsr(req: ApiRequest, body: {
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
        personalData: import("@matjary/database").DbCustomer;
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
        customer: import("@matjary/database").DbCustomer;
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
    requestOtp(req: ApiRequest, body: {
        phone: string;
    }): Promise<{
        sent: true;
        phone: string;
    }>;
    verifyOtp(req: ApiRequest, body: {
        phone: string;
        code: string;
    }): {
        customer: import("@matjary/database").DbCustomer;
        token: string;
    };
    addWishlist(req: ApiRequest, id: string, productId: string): string[];
    removeWishlist(req: ApiRequest, id: string, productId: string): string[];
    getWishlist(req: ApiRequest, id: string): {
        wishlist: string[];
    };
    addAddress(req: ApiRequest, id: string, body: {
        address: Record<string, unknown>;
    }): Record<string, unknown>[];
    listAddresses(req: ApiRequest, id: string): Record<string, unknown>[];
}
//# sourceMappingURL=customers.controller.d.ts.map