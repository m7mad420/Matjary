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
const database_1 = require("@matjary/database");
const integrations_contracts_1 = require("@matjary/integrations-contracts");
let DatabaseService = class DatabaseService {
    db;
    adapters;
    globalConfig = {
        defaultTrialDays: 14,
        gracePeriodDays: 7,
        adminIpAllowlist: [],
        adminTwoFactorSecretCode: '246810',
        whatsappWebhookAppSecret: process.env.WA_APP_SECRET || 'matjary-wa-app-secret',
        platformPaymobHmacSecret: process.env.PAYMOB_HMAC_SECRET || 'matjary-platform-paymob-hmac',
        enabledCouriers: ['bosta'],
        enabledPaymentGateways: ['paymob'],
    };
    constructor(customDb, customAdapters) {
        const isProduction = process.env.NODE_ENV === 'production';
        const seedDemo = !isProduction && process.env.SEED_DEMO !== 'false';
        this.db = customDb ?? new database_1.MatjaryDatabase(seedDemo);
        this.adapters = customAdapters ?? new integrations_contracts_1.ProviderAdapterRegistry();
    }
    getStoreOrThrow(storeId) {
        const store = this.db.stores.get(storeId);
        if (!store) {
            throw new common_1.NotFoundException(`Store ${storeId} not found`);
        }
        return store;
    }
    findStoreBySubdomain(subdomain) {
        const clean = subdomain.trim().toLowerCase();
        for (const store of this.db.stores.values()) {
            if (store.subdomain.toLowerCase() === clean) {
                return store;
            }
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
        return evt;
    }
    recordAudit(entry) {
        return this.db.recordAudit(entry);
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