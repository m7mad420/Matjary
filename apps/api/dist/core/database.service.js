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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const database_1 = require("@matjary/database");
const integrations_contracts_1 = require("@matjary/integrations-contracts");
let DatabaseService = class DatabaseService {
    db;
    adapters;
    stateFilePath;
    saveTimer;
    periodicFlushTimer;
    globalConfig = {
        defaultTrialDays: 14,
        gracePeriodDays: 7,
        adminIpAllowlist: process.env.ADMIN_IP_ALLOWLIST
            ? process.env.ADMIN_IP_ALLOWLIST.split(',').map((s) => s.trim()).filter(Boolean)
            : [],
        adminTwoFactorSecretCode: process.env.ADMIN_2FA_CODE || '246810',
        whatsappWebhookAppSecret: process.env.WA_APP_SECRET || process.env.WHATSAPP_APP_SECRET || 'matjary-wa-app-secret',
        platformPaymentHmacSecret: process.env.PAYMENT_HMAC_SECRET || process.env.PAYMOB_HMAC_SECRET || 'matjary-platform-payment-hmac',
        platformPaymobHmacSecret: process.env.PAYMENT_HMAC_SECRET || process.env.PAYMOB_HMAC_SECRET || 'matjary-platform-payment-hmac',
        enabledCouriers: ['bosta'],
        enabledPaymentGateways: ['kashier', 'cod', 'instapay'],
    };
    constructor(customDb, customAdapters) {
        const isProduction = process.env.NODE_ENV === 'production';
        const isTest = process.env.NODE_ENV === 'test' || Boolean(process.env.NODE_TEST_CONTEXT);
        const seedDemo = process.env.SEED_DEMO === 'true' || (!isProduction && process.env.SEED_DEMO !== 'false');
        this.db = customDb ?? new database_1.MatjaryDatabase(seedDemo);
        this.adapters = customAdapters ?? new integrations_contracts_1.ProviderAdapterRegistry();
        const persistenceDisabled = process.env.MATJARY_DISABLE_PERSISTENCE === 'true';
        const configuredStateFile = process.env.MATJARY_STATE_FILE || (isProduction && !customDb && !isTest ? './data/matjary-state.json' : undefined);
        if (configuredStateFile && !persistenceDisabled && !customDb) {
            this.stateFilePath = (0, node_path_1.resolve)(configuredStateFile);
            this.loadPersistedState();
            this.periodicFlushTimer = setInterval(() => {
                this.saveStateNow();
            }, 10_000);
            this.periodicFlushTimer.unref?.();
        }
    }
    onModuleDestroy() {
        if (this.saveTimer) {
            clearTimeout(this.saveTimer);
            this.saveTimer = undefined;
        }
        if (this.periodicFlushTimer) {
            clearInterval(this.periodicFlushTimer);
            this.periodicFlushTimer = undefined;
        }
        this.saveStateNow();
    }
    loadPersistedState() {
        if (!this.stateFilePath)
            return;
        try {
            if (!(0, node_fs_1.existsSync)(this.stateFilePath)) {
                // Persist initial state so the data directory is verified writable immediately
                this.saveStateNow();
                return;
            }
            const raw = (0, node_fs_1.readFileSync)(this.stateFilePath, 'utf8');
            const parsed = JSON.parse(raw);
            if ('snapshot' in parsed && parsed.snapshot) {
                this.db.hydrateSnapshot(parsed.snapshot);
                if (parsed.globalConfig) {
                    this.globalConfig = {
                        ...this.globalConfig,
                        ...parsed.globalConfig,
                        // Always prefer explicit runtime secrets from environment variables
                        whatsappWebhookAppSecret: process.env.WA_APP_SECRET ||
                            process.env.WHATSAPP_APP_SECRET ||
                            parsed.globalConfig.whatsappWebhookAppSecret ||
                            this.globalConfig.whatsappWebhookAppSecret,
                        platformPaymentHmacSecret: process.env.PAYMENT_HMAC_SECRET ||
                            process.env.PAYMOB_HMAC_SECRET ||
                            parsed.globalConfig.platformPaymentHmacSecret ||
                            parsed.globalConfig.platformPaymobHmacSecret ||
                            this.globalConfig.platformPaymentHmacSecret,
                        platformPaymobHmacSecret: process.env.PAYMENT_HMAC_SECRET ||
                            process.env.PAYMOB_HMAC_SECRET ||
                            parsed.globalConfig.platformPaymentHmacSecret ||
                            parsed.globalConfig.platformPaymobHmacSecret ||
                            this.globalConfig.platformPaymentHmacSecret,
                    };
                }
            }
            else {
                this.db.hydrateSnapshot(parsed);
            }
        }
        catch (err) {
            console.error(`[MatjaryPersistence] Failed to load state from ${this.stateFilePath}:`, err);
        }
    }
    scheduleSave() {
        if (!this.stateFilePath || this.saveTimer)
            return;
        this.saveTimer = setTimeout(() => {
            this.saveTimer = undefined;
            this.saveStateNow();
        }, 250);
        this.saveTimer.unref?.();
    }
    saveStateNow() {
        if (!this.stateFilePath)
            return;
        try {
            (0, node_fs_1.mkdirSync)((0, node_path_1.dirname)(this.stateFilePath), { recursive: true });
            const envelope = {
                snapshot: this.db.serializeSnapshot(),
                globalConfig: this.globalConfig,
            };
            const tmpFile = `${this.stateFilePath}.tmp`;
            (0, node_fs_1.writeFileSync)(tmpFile, JSON.stringify(envelope), 'utf8');
            (0, node_fs_1.renameSync)(tmpFile, this.stateFilePath);
        }
        catch (err) {
            console.error(`[MatjaryPersistence] Failed to persist state to ${this.stateFilePath}:`, err);
        }
    }
    getStoreOrThrow(storeId) {
        const store = this.db.stores.get(storeId);
        if (!store) {
            throw new common_1.NotFoundException(`Store ${storeId} not found`);
        }
        return store;
    }
    findStoreBySubdomain(subdomain) {
        const rawClean = subdomain.trim().toLowerCase();
        const clean = rawClean === 'anaka-eg' ? 'anaka' : rawClean;
        for (const store of this.db.stores.values()) {
            if (store.subdomain.toLowerCase() === clean) {
                if (!store.logoUrl) {
                    if (clean === 'anaka')
                        store.logoUrl = '/anaka-logo.svg';
                    if (clean === 'kitchensoso')
                        store.logoUrl = '/kitchen-soso-logo.svg';
                }
                return store;
            }
        }
        if (clean === 'kitchensoso') {
            const sosoStore = {
                id: '00000000-0000-4000-8000-000000000102',
                name: 'Kitchen Soso',
                subdomain: 'kitchensoso',
                status: 'active',
                category: 'food_grocery',
                defaultLanguage: 'ar',
                enabledLanguages: ['ar', 'en'],
                currency: 'EGP',
                timezone: 'Africa/Cairo',
                whatsappNumber: '+201099887766',
                contactEmail: 'orders@kitchensoso.matjary.com',
                contactPhone: '+201099887766',
                logoUrl: '/kitchen-soso-logo.svg',
                maintenanceMode: false,
                nextOrderNumber: 1001,
                settings: {
                    codEnabled: true,
                    codFeePiasters: 1000,
                    codMinOrderPiasters: 0,
                    codMaxOrderPiasters: 2000000,
                    codGovernorateAllowlist: [],
                    minOrderPiasters: 0,
                    onlineCardEnabled: true,
                    mobileWalletEnabled: true,
                    instapayEnabled: true,
                    instapayAddress: 'kitchensoso@instapay',
                    hideOutOfStock: false,
                    lowStockThreshold: 5,
                },
                taxSettings: {
                    taxEnabled: true,
                    vatRatePercent: 14,
                    pricesIncludeVat: true,
                    taxRegistrationNumber: '619-440-118',
                },
                pixelsConfig: {},
                themeConfig: {
                    themeId: 'theme-baqala',
                    primaryColor: '#F59E0B',
                    accentColor: '#D97706',
                    arabicFont: 'Cairo',
                    buttonStyle: 'rounded',
                    sections: [],
                },
                navigationMenus: {
                    header: [
                        { labelAr: 'الرئيسية', labelEn: 'Home', url: '/' },
                        { labelAr: 'الأكلات والحلويات', labelEn: 'Menu', url: '/products' },
                    ],
                    footer: [],
                },
                checklist: {
                    firstProductAdded: true,
                    themeCustomized: true,
                    paymentConfigured: true,
                    shippingConfigured: true,
                    whatsappConnected: true,
                    storeLaunched: true,
                },
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };
            this.db.stores.set(sosoStore.id, sosoStore);
            return sosoStore;
        }
        return undefined;
    }
    findStoreByVerifiedCustomDomain(hostname) {
        const clean = hostname.trim().toLowerCase().split(':')[0];
        for (const domain of this.db.domains.values()) {
            if (domain.hostname.toLowerCase() === clean && domain.dnsStatus === 'verified') {
                return this.db.stores.get(domain.storeId);
            }
        }
        return undefined;
    }
    resolveStoreId(params) {
        if (params.headerStoreId) {
            return params.headerStoreId.trim();
        }
        if (params.headerSubdomain) {
            const store = this.findStoreBySubdomain(params.headerSubdomain);
            if (store)
                return store.id;
        }
        if (params.host) {
            const cleanHost = params.host.trim().toLowerCase().split(':')[0];
            const byDomain = this.findStoreByVerifiedCustomDomain(cleanHost);
            if (byDomain) {
                return byDomain.id;
            }
            if (cleanHost.endsWith('.matjary.com')) {
                const sub = cleanHost.slice(0, -'.matjary.com'.length);
                if (sub && !sub.includes('.')) {
                    const bySub = this.findStoreBySubdomain(sub);
                    if (bySub)
                        return bySub.id;
                }
            }
        }
        if (params.bearerToken) {
            const session = this.db.sessions.get(params.bearerToken);
            if (session && !session.revoked && session.expiresAt > Date.now() && session.storeId) {
                return session.storeId;
            }
        }
        return undefined;
    }
    enqueueOutbox(storeId, eventType, payload) {
        const evt = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            eventType,
            payload,
            status: 'pending',
            createdAt: new Date().toISOString(),
        };
        this.db.outboxEvents.push(evt);
        this.scheduleSave();
        return evt;
    }
    recordAudit(entry) {
        const log = this.db.recordAudit(entry);
        this.scheduleSave();
        return log;
    }
};
exports.DatabaseService = DatabaseService;
exports.DatabaseService = DatabaseService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Optional)()),
    __param(1, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [database_1.MatjaryDatabase, integrations_contracts_1.ProviderAdapterRegistry])
], DatabaseService);
//# sourceMappingURL=database.service.js.map