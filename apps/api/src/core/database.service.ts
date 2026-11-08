import { Injectable, NotFoundException, OnModuleDestroy, Optional } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  MatjaryDatabase,
  type DbAuditLog,
  type DbStore,
  type MatjaryStateSnapshot,
} from '@matjary/database';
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

interface PersistedEnvelope {
  snapshot: MatjaryStateSnapshot;
  globalConfig?: Partial<PlatformGlobalConfig>;
}

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  readonly db: MatjaryDatabase;
  readonly adapters: ProviderAdapterRegistry;
  private readonly stateFilePath?: string;
  private saveTimer?: ReturnType<typeof setTimeout>;
  private periodicFlushTimer?: ReturnType<typeof setInterval>;

  globalConfig: PlatformGlobalConfig = {
    defaultTrialDays: 14,
    gracePeriodDays: 7,
    adminIpAllowlist: process.env.ADMIN_IP_ALLOWLIST
      ? process.env.ADMIN_IP_ALLOWLIST.split(',').map((s) => s.trim()).filter(Boolean)
      : [],
    adminTwoFactorSecretCode: process.env.ADMIN_2FA_CODE || '246810',
    whatsappWebhookAppSecret:
      process.env.WA_APP_SECRET || process.env.WHATSAPP_APP_SECRET || 'matjary-wa-app-secret',
    platformPaymentHmacSecret: process.env.PAYMENT_HMAC_SECRET || process.env.PAYMOB_HMAC_SECRET || 'matjary-platform-payment-hmac',
    platformPaymobHmacSecret: process.env.PAYMENT_HMAC_SECRET || process.env.PAYMOB_HMAC_SECRET || 'matjary-platform-payment-hmac',
    enabledCouriers: ['bosta'],
    enabledPaymentGateways: ['kashier', 'cod', 'instapay'],
  };

  constructor(@Optional() customDb?: MatjaryDatabase, @Optional() customAdapters?: ProviderAdapterRegistry) {
    const isProduction = process.env.NODE_ENV === 'production';
    const isTest = process.env.NODE_ENV === 'test' || Boolean(process.env.NODE_TEST_CONTEXT);
    const seedDemo =
      process.env.SEED_DEMO === 'true' || (!isProduction && process.env.SEED_DEMO !== 'false');

    this.db = customDb ?? new MatjaryDatabase(seedDemo);
    this.adapters = customAdapters ?? new ProviderAdapterRegistry();

    const persistenceDisabled = process.env.MATJARY_DISABLE_PERSISTENCE === 'true';
    const configuredStateFile =
      process.env.MATJARY_STATE_FILE || (isProduction && !customDb && !isTest ? './data/matjary-state.json' : undefined);

    if (configuredStateFile && !persistenceDisabled && !customDb) {
      this.stateFilePath = resolve(configuredStateFile);
      this.loadPersistedState();

      this.periodicFlushTimer = setInterval(() => {
        this.saveStateNow();
      }, 10_000);
      this.periodicFlushTimer.unref?.();
    }
  }

  onModuleDestroy(): void {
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

  private loadPersistedState(): void {
    if (!this.stateFilePath) return;
    try {
      if (!existsSync(this.stateFilePath)) {
        // Persist initial state so the data directory is verified writable immediately
        this.saveStateNow();
        return;
      }
      const raw = readFileSync(this.stateFilePath, 'utf8');
      const parsed = JSON.parse(raw) as PersistedEnvelope | MatjaryStateSnapshot;
      if ('snapshot' in parsed && parsed.snapshot) {
        this.db.hydrateSnapshot(parsed.snapshot);
        if (parsed.globalConfig) {
          this.globalConfig = {
            ...this.globalConfig,
            ...parsed.globalConfig,
            // Always prefer explicit runtime secrets from environment variables
            whatsappWebhookAppSecret:
              process.env.WA_APP_SECRET ||
              process.env.WHATSAPP_APP_SECRET ||
              parsed.globalConfig.whatsappWebhookAppSecret ||
              this.globalConfig.whatsappWebhookAppSecret,
            platformPaymentHmacSecret:
              process.env.PAYMENT_HMAC_SECRET ||
              process.env.PAYMOB_HMAC_SECRET ||
              parsed.globalConfig.platformPaymentHmacSecret ||
              parsed.globalConfig.platformPaymobHmacSecret ||
              this.globalConfig.platformPaymentHmacSecret,
            platformPaymobHmacSecret:
              process.env.PAYMENT_HMAC_SECRET ||
              process.env.PAYMOB_HMAC_SECRET ||
              parsed.globalConfig.platformPaymentHmacSecret ||
              parsed.globalConfig.platformPaymobHmacSecret ||
              this.globalConfig.platformPaymentHmacSecret,
          };
        }
      } else {
        this.db.hydrateSnapshot(parsed as MatjaryStateSnapshot);
      }
    } catch (err) {
      console.error(`[MatjaryPersistence] Failed to load state from ${this.stateFilePath}:`, err);
    }
  }

  scheduleSave(): void {
    if (!this.stateFilePath || this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = undefined;
      this.saveStateNow();
    }, 250);
    this.saveTimer.unref?.();
  }

  saveStateNow(): void {
    if (!this.stateFilePath) return;
    try {
      mkdirSync(dirname(this.stateFilePath), { recursive: true });
      const envelope: PersistedEnvelope = {
        snapshot: this.db.serializeSnapshot(),
        globalConfig: this.globalConfig,
      };
      const tmpFile = `${this.stateFilePath}.tmp`;
      writeFileSync(tmpFile, JSON.stringify(envelope), 'utf8');
      renameSync(tmpFile, this.stateFilePath);
    } catch (err) {
      console.error(`[MatjaryPersistence] Failed to persist state to ${this.stateFilePath}:`, err);
    }
  }

  getStoreOrThrow(storeId: string): DbStore {
    const store = this.db.stores.get(storeId);
    if (!store) {
      throw new NotFoundException(`Store ${storeId} not found`);
    }
    return store;
  }

  findStoreBySubdomain(subdomain: string): DbStore | undefined {
    const rawClean = subdomain.trim().toLowerCase();
    const clean = rawClean === 'anaka-eg' ? 'anaka' : rawClean;
    for (const store of this.db.stores.values()) {
      if (store.subdomain.toLowerCase() === clean) {
        if (!store.logoUrl) {
          if (clean === 'anaka') store.logoUrl = '/anaka-logo.svg';
          if (clean === 'kitchensoso') store.logoUrl = '/kitchen-soso-logo.svg';
        }
        return store;
      }
    }
    if (clean === 'kitchensoso') {
      const sosoStore: DbStore = {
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
    this.scheduleSave();
    return evt;
  }

  recordAudit(entry: Omit<DbAuditLog, 'id' | 'createdAt'>): DbAuditLog {
    const log = this.db.recordAudit(entry);
    this.scheduleSave();
    return log;
  }
}
