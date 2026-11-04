import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { MatjaryDatabase, type DbAuditLog, type DbStore } from '@matjary/database';
import { ProviderAdapterRegistry } from '@matjary/integrations-contracts';

export interface PlatformGlobalConfig {
  defaultTrialDays: number;
  gracePeriodDays: number;
  adminIpAllowlist: string[];
  adminTwoFactorSecretCode: string;
  whatsappWebhookAppSecret: string;
  platformPaymobHmacSecret: string;
  enabledCouriers: string[];
  enabledPaymentGateways: string[];
}

@Injectable()
export class DatabaseService {
  readonly db: MatjaryDatabase;
  readonly adapters: ProviderAdapterRegistry;
  globalConfig: PlatformGlobalConfig = {
    defaultTrialDays: 14,
    gracePeriodDays: 7,
    adminIpAllowlist: [],
    adminTwoFactorSecretCode: '246810',
    whatsappWebhookAppSecret: process.env.WA_APP_SECRET || 'matjary-wa-app-secret',
    platformPaymobHmacSecret: process.env.PAYMOB_HMAC_SECRET || 'matjary-platform-paymob-hmac',
    enabledCouriers: ['bosta'],
    enabledPaymentGateways: ['paymob'],
  };

  constructor(@Optional() customDb?: MatjaryDatabase, @Optional() customAdapters?: ProviderAdapterRegistry) {
    const isProduction = process.env.NODE_ENV === 'production';
    const seedDemo = !isProduction && process.env.SEED_DEMO !== 'false';
    this.db = customDb ?? new MatjaryDatabase(seedDemo);
    this.adapters = customAdapters ?? new ProviderAdapterRegistry();
  }

  getStoreOrThrow(storeId: string): DbStore {
    const store = this.db.stores.get(storeId);
    if (!store) {
      throw new NotFoundException(`Store ${storeId} not found`);
    }
    return store;
  }

  findStoreBySubdomain(subdomain: string): DbStore | undefined {
    const clean = subdomain.trim().toLowerCase();
    for (const store of this.db.stores.values()) {
      if (store.subdomain.toLowerCase() === clean) {
        return store;
      }
    }
    return undefined;
  }

  findStoreByVerifiedCustomDomain(hostname: string): DbStore | undefined {
    const clean = hostname.trim().toLowerCase().split(':')[0];
    for (const domain of this.db.domains.values()) {
      if (domain.hostname.toLowerCase() === clean && domain.dnsStatus === 'verified') {
        return this.db.stores.get(domain.storeId);
      }
    }
    return undefined;
  }

  resolveStoreId(params: {
    headerStoreId?: string;
    headerSubdomain?: string;
    host?: string;
    bearerToken?: string;
  }): string | undefined {
    if (params.headerStoreId) {
      return params.headerStoreId.trim();
    }
    if (params.headerSubdomain) {
      const store = this.findStoreBySubdomain(params.headerSubdomain);
      if (store) return store.id;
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
          if (bySub) return bySub.id;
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

  enqueueOutbox(storeId: string | undefined, eventType: string, payload: unknown) {
    const evt = {
      id: randomUUID(),
      storeId,
      eventType,
      payload,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    this.db.outboxEvents.push(evt);
    return evt;
  }

  recordAudit(entry: Omit<DbAuditLog, 'id' | 'createdAt'>): DbAuditLog {
    return this.db.recordAudit(entry);
  }
}
