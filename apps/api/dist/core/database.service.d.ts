import { OnModuleDestroy } from '@nestjs/common';
import { MatjaryDatabase, type DbAuditLog, type DbStore } from '@matjary/database';
import { ProviderAdapterRegistry } from '@matjary/integrations-contracts';
export interface PlatformGlobalConfig {
    defaultTrialDays: number;
    gracePeriodDays: number;
    adminIpAllowlist: string[];
    adminTwoFactorSecretCode: string;
    whatsappWebhookAppSecret: string;
    platformPaymentHmacSecret: string;
    platformPaymobHmacSecret: string;
    enabledCouriers: string[];
    enabledPaymentGateways: string[];
}
export declare class DatabaseService implements OnModuleDestroy {
    readonly db: MatjaryDatabase;
    readonly adapters: ProviderAdapterRegistry;
    private readonly stateFilePath?;
    private saveTimer?;
    private periodicFlushTimer?;
    globalConfig: PlatformGlobalConfig;
    constructor(customDb?: MatjaryDatabase, customAdapters?: ProviderAdapterRegistry);
    onModuleDestroy(): void;
    private loadPersistedState;
    scheduleSave(): void;
    saveStateNow(): void;
    getStoreOrThrow(storeId: string): DbStore;
    findStoreBySubdomain(subdomain: string): DbStore | undefined;
    findStoreByVerifiedCustomDomain(hostname: string): DbStore | undefined;
    resolveStoreId(params: {
        headerStoreId?: string;
        headerSubdomain?: string;
        host?: string;
        bearerToken?: string;
    }): string | undefined;
    enqueueOutbox(storeId: string | undefined, eventType: string, payload: unknown): {
        id: `${string}-${string}-${string}-${string}-${string}`;
        storeId: string | undefined;
        eventType: string;
        payload: unknown;
        status: string;
        createdAt: string;
    };
    recordAudit(entry: Omit<DbAuditLog, 'id' | 'createdAt'>): DbAuditLog;
}
//# sourceMappingURL=database.service.d.ts.map