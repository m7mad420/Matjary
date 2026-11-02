import { randomUUID, createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';

export class TenantIsolationError extends Error {
  readonly statusCode = 403;
  constructor(message = 'Cross-tenant access denied by Row-Level Security policy') {
    super(message);
    this.name = 'TenantIsolationError';
  }
}

export class InsufficientStockError extends Error {
  readonly statusCode = 409;
  constructor(sku: string, available: number, requested: number) {
    super(`Insufficient stock for SKU ${sku}: available=${available}, requested=${requested}`);
    this.name = 'InsufficientStockError';
  }
}

export interface DbStore {
  id: string;
  name: string;
  subdomain: string;
  status: 'trial' | 'active' | 'suspended' | 'closed';
  category: string;
  defaultLanguage: 'ar' | 'en';
  enabledLanguages: Array<'ar' | 'en'>;
  currency: 'EGP';
  timezone: string;
  whatsappNumber: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  logoUrl?: string;
  faviconUrl?: string;
  maintenanceMode: boolean;
  maintenancePassword?: string;
  closureRequestedAt?: string;
  permanentDeleteAt?: string;
  nextOrderNumber: number;
  settings: {
    codEnabled: boolean;
    codFeePiasters: number;
    codMinOrderPiasters: number;
    codMaxOrderPiasters: number;
    codGovernorateAllowlist: string[]; // empty = all 27
    minOrderPiasters: number;
    onlineCardEnabled: boolean;
    mobileWalletEnabled: boolean;
    instapayEnabled: boolean;
    instapayAddress?: string;
    hideOutOfStock: boolean;
    lowStockThreshold: number;
  };
  taxSettings: {
    taxEnabled: boolean;
    vatRatePercent: number;
    pricesIncludeVat: boolean;
    taxRegistrationNumber?: string;
  };
  pixelsConfig: {
    metaPixelId?: string;
    metaCapiAccessToken?: string;
    ga4MeasurementId?: string;
    googleAdsId?: string;
    tiktokPixelId?: string;
    snapchatPixelId?: string;
  };
  themeConfig: {
    themeId: string;
    primaryColor: string;
    accentColor: string;
    arabicFont: string;
    buttonStyle: string;
    sections: Array<{ id: string; type: string; visible: boolean; settings: Record<string, unknown> }>;
  };
  navigationMenus: {
    header: Array<{ labelAr: string; labelEn?: string; url: string; children?: Array<{ labelAr: string; labelEn?: string; url: string }> }>;
    footer: Array<{ labelAr: string; labelEn?: string; url: string }>;
  };
  checklist: {
    firstProductAdded: boolean;
    shippingConfigured: boolean;
    paymentConfigured: boolean;
    themeCustomized: boolean;
    whatsappConnected: boolean;
    storeLaunched: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface DbUser {
  id: string;
  name: string;
  phone: string;
  email?: string;
  googleId?: string;
  passwordHash: string;
  isPhoneVerified: boolean;
  isEmailVerified: boolean;
  createdAt: string;
}

export interface DbStoreMember {
  id: string;
  storeId: string;
  userId: string;
  role: string;
  permissions: string[];
  status: 'invited' | 'active' | 'deactivated';
  createdAt: string;
}

export interface DbCustomRole {
  id: string;
  storeId: string;
  name: string;
  permissions: string[];
  createdAt: string;
}

export interface DbSession {
  token: string;
  userId: string;
  storeId?: string;
  expiresAt: number;
  revoked: boolean;
}

export interface DbCategory {
  id: string;
  storeId: string;
  nameAr: string;
  nameEn?: string;
  slug: string;
  level: number;
  parentId?: string;
  seoTitle?: string;
  seoDescription?: string;
  createdAt: string;
}

export interface DbCollection {
  id: string;
  storeId: string;
  titleAr: string;
  titleEn?: string;
  slug: string;
  productIds: string[];
  createdAt: string;
}

export interface DbProductVariant {
  id: string;
  storeId: string;
  productId: string;
  sku: string;
  barcode?: string;
  pricePiasters: number;
  compareAtPricePiasters?: number;
  costPricePiasters?: number;
  weightGrams: number;
  stockQty: number;
  lowStockThreshold: number;
  trackInventory: boolean;
  allowBackorder: boolean;
  imageUrl?: string;
  options: Record<string, string>;
}

export interface DbProduct {
  id: string;
  storeId: string;
  titleAr: string;
  titleEn?: string;
  descriptionAr?: string;
  descriptionEn?: string;
  slug: string;
  status: 'active' | 'draft' | 'archived';
  tags: string[];
  categoryId?: string;
  optionDefinitions: Array<{ name: string; values: string[] }>;
  images: Array<{ url: string; altText?: string; webpUrl?: string }>;
  seoTitle?: string;
  seoDescription?: string;
  variants: DbProductVariant[];
  createdAt: string;
  updatedAt: string;
}

export interface DbStockMovement {
  id: string;
  storeId: string;
  variantId: string;
  delta: number;
  balanceAfter: number;
  reason: string;
  referenceId?: string;
  actorId?: string;
  createdAt: string;
}

export interface DbCustomer {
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
  lastOrderAt?: string;
  createdAt: string;
}

export interface DbShippingZone {
  id: string;
  storeId: string;
  nameAr: string;
  nameEn?: string;
  governorateIds: string[];
  flatRatePiasters: number;
  freeShippingAbovePiasters?: number;
  extraKgRatePiasters: number;
  perItemSurchargePiasters: number;
  estimatedDeliveryAr: string;
  estimatedDeliveryEn: string;
  codAvailable: boolean;
}

export interface DbDiscountCode {
  id: string;
  storeId: string;
  code: string;
  type: 'percentage' | 'fixed_amount' | 'free_shipping';
  value: number;
  minOrderPiasters: number;
  applicableProductIds: string[];
  applicableCategoryIds: string[];
  maxTotalUses?: number;
  maxUsesPerCustomer: number;
  usedCount: number;
  usedByCustomerPhones: Record<string, number>;
  startsAt?: string;
  expiresAt?: string;
  active: boolean;
}

export interface DbOrderItem {
  id: string;
  variantId: string;
  productId: string;
  titleSnapshot: string;
  skuSnapshot: string;
  optionsSnapshot: Record<string, string>;
  unitPricePiasters: number;
  costPricePiasters: number;
  quantity: number;
  totalPiasters: number;
}

export interface DbOrderEvent {
  id: string;
  fromStatus?: string;
  toStatus: string;
  actorType: string;
  actorId?: string;
  notes?: string;
  createdAt: string;
}

export interface DbOrder {
  id: string;
  storeId: string;
  orderNumber: number;
  customerId: string;
  customerPhone: string;
  customerName: string;
  source: string;
  language: 'ar' | 'en';
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  fulfilmentStatus: string;
  shippingMethod: string;
  discountCode?: string;
  subtotalPiasters: number;
  discountPiasters: number;
  shippingPiasters: number;
  codFeePiasters: number;
  taxPiasters: number;
  totalPiasters: number;
  shippingAddress: Record<string, unknown>;
  instapayReceiptUrl?: string;
  notes?: string;
  internalNotes?: string;
  unconfirmedFlagged: boolean;
  stockReserved: boolean;
  reservationExpiresAt?: number;
  items: DbOrderItem[];
  events: DbOrderEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface DbPayment {
  id: string;
  storeId: string;
  orderId: string;
  method: string;
  provider: string;
  providerRef: string;
  amountPiasters: number;
  refundedPiasters: number;
  status: 'pending' | 'awaiting_manual_verification' | 'paid' | 'failed' | 'refunded' | 'partially_refunded';
  checkoutUrl?: string;
  processedEventIds: string[];
  createdAt: string;
}

export interface DbShipment {
  id: string;
  storeId: string;
  orderId: string;
  carrier: string;
  awbNumber: string;
  labelPdfUrl: string;
  trackingUrl: string;
  codAmountPiasters: number;
  status: string;
  queuedRetry: boolean;
  trackingEvents: Array<{ status: string; descriptionAr: string; timestamp: string }>;
  createdAt: string;
}

export interface DbCustomDomain {
  id: string;
  storeId: string;
  hostname: string;
  cnameTarget: string;
  txtVerificationName: string;
  txtVerificationValue: string;
  dnsStatus: 'pending' | 'verified' | 'failed';
  sslStatus: 'pending' | 'active';
  verifiedAt?: string;
  createdAt: string;
}

export interface DbStorePage {
  id: string;
  storeId: string;
  slug: string;
  titleAr: string;
  titleEn?: string;
  contentAr: string;
  contentEn?: string;
  published: boolean;
  updatedAt: string;
}

export interface DbWaConnection {
  id: string;
  storeId: string;
  wabaId: string;
  phoneNumberId: string;
  displayPhone: string;
  displayName: string;
  displayNameStatus: 'pending' | 'approved' | 'rejected';
  eventToggles: Record<string, boolean>;
  codTimeoutMinutes: number;
  messagesUsedMonth: number;
  extraCostPiastersMonth: number;
  connectedAt: string;
}

export interface DbWaTemplate {
  id: string;
  storeId: string;
  name: string;
  category: 'UTILITY' | 'MARKETING';
  language: 'ar' | 'en';
  bodyText: string;
  buttons: string[];
  metaStatus: 'pending' | 'approved' | 'rejected';
}

export interface DbWaMessage {
  id: string;
  storeId: string;
  orderId?: string;
  customerPhone: string;
  direction: 'outbound' | 'inbound';
  templateName?: string;
  content: string;
  waMessageId: string;
  status: 'sent' | 'delivered' | 'read' | 'failed';
  costPiasters: number;
  createdAt: string;
}

export interface DbSubscription {
  id: string;
  storeId: string;
  planCode: 'free_trial' | 'starter' | 'growth' | 'pro';
  billingCycle: 'monthly' | 'quarterly' | 'annual';
  status: 'trialing' | 'active' | 'past_due' | 'suspended' | 'cancelled';
  trialEndsAt?: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  graceEndsAt?: string;
  scheduledPlanCode?: 'starter' | 'growth' | 'pro';
  savedCardToken?: string;
  creditsPiasters: number;
}

export interface DbSubscriptionInvoice {
  id: string;
  storeId: string;
  subscriptionId: string;
  invoiceNumber: string;
  planCode: string;
  netPiasters: number;
  vatPiasters: number;
  totalPiasters: number;
  paymentMethod: string;
  fawryRefCode?: string;
  status: 'paid' | 'pending' | 'refunded' | 'failed';
  issuedAt: string;
}

export interface DbAuditLog {
  id: string;
  storeId?: string;
  actorType: 'merchant' | 'staff' | 'admin' | 'system';
  actorId: string;
  action: string;
  entity: string;
  entityId?: string;
  reason?: string;
  before?: unknown;
  after?: unknown;
  createdAt: string;
}

export interface DbModerationFlag {
  id: string;
  storeId: string;
  productId?: string;
  reason: string;
  status: 'open' | 'approved' | 'taken_down';
  resolvedBy?: string;
  resolutionNotes?: string;
  createdAt: string;
}

export interface DbNotification {
  id: string;
  storeId: string;
  channel: 'in_app' | 'web_push' | 'email' | 'sms' | 'whatsapp';
  recipient: string;
  event: string;
  title: string;
  body: string;
  language: 'ar' | 'en';
  status: 'queued' | 'sent' | 'delivered' | 'failed';
  attempts: number;
  read: boolean;
  createdAt: string;
}

export interface EncryptedVaultRecord {
  storeId: string;
  provider: string;
  encryptedDek: string;
  ciphertext: string;
  iv: string;
  authTag: string;
  updatedAt: string;
}

/**
 * Envelope Encryption KMS Vault (AES-256-GCM with per-record DEK encrypted under Master KEK) — NFR-SEC-007.
 */
export class KmsEnvelopeVault {
  private readonly masterKek: Buffer;

  constructor(masterSecret = process.env.KMS_MASTER_KEY || 'matjary-kms-master-kek-32byte-key!') {
    this.masterKek = scryptSync(masterSecret, 'matjary-kms-salt', 32);
  }

  encrypt(storeId: string, provider: string, secretJson: Record<string, unknown>): EncryptedVaultRecord {
    const dek = randomBytes(32);
    const dekIv = randomBytes(12);
    const dekCipher = createCipheriv('aes-256-gcm', this.masterKek, dekIv);
    const encDekBuf = Buffer.concat([dekCipher.update(dek), dekCipher.final()]);
    const dekTag = dekCipher.getAuthTag();
    const encryptedDek = `${dekIv.toString('hex')}:${dekTag.toString('hex')}:${encDekBuf.toString('hex')}`;

    const dataIv = randomBytes(12);
    const dataCipher = createCipheriv('aes-256-gcm', dek, dataIv);
    const plaintext = Buffer.from(JSON.stringify(secretJson), 'utf8');
    const ciphertext = Buffer.concat([dataCipher.update(plaintext), dataCipher.final()]).toString('hex');
    const authTag = dataCipher.getAuthTag().toString('hex');

    return {
      storeId,
      provider,
      encryptedDek,
      ciphertext,
      iv: dataIv.toString('hex'),
      authTag,
      updatedAt: new Date().toISOString(),
    };
  }

  decrypt(record: EncryptedVaultRecord): Record<string, unknown> {
    const [dekIvHex, dekTagHex, encDekHex] = record.encryptedDek.split(':');
    const dekDecipher = createDecipheriv('aes-256-gcm', this.masterKek, Buffer.from(dekIvHex, 'hex'));
    dekDecipher.setAuthTag(Buffer.from(dekTagHex, 'hex'));
    const dek = Buffer.concat([
      dekDecipher.update(Buffer.from(encDekHex, 'hex')),
      dekDecipher.final(),
    ]);

    const dataDecipher = createDecipheriv('aes-256-gcm', dek, Buffer.from(record.iv, 'hex'));
    dataDecipher.setAuthTag(Buffer.from(record.authTag, 'hex'));
    const plaintext = Buffer.concat([
      dataDecipher.update(Buffer.from(record.ciphertext, 'hex')),
      dataDecipher.final(),
    ]).toString('utf8');

    return JSON.parse(plaintext) as Record<string, unknown>;
  }
}

/**
 * MatjaryDatabase: Tenant-isolated repository enforcing PostgreSQL RLS semantics in application & test runtime.
 * Every tenant-scoped operation requires an explicit `tenantStoreId` and throws `TenantIsolationError`
 * if an entity belonging to another `storeId` is accessed or mutated (SRS CON-1, NFR-SEC-003).
 */
export class MatjaryDatabase {
  readonly stores = new Map<string, DbStore>();
  readonly users = new Map<string, DbUser>();
  readonly members = new Map<string, DbStoreMember>();
  readonly customRoles = new Map<string, DbCustomRole>();
  readonly sessions = new Map<string, DbSession>();
  readonly otps = new Map<string, { code: string; expiresAt: number; attempts: number; windowStart: number }>();
  readonly resetTokens = new Map<string, { userId: string; code: string; expiresAt: number }>();
  readonly categories = new Map<string, DbCategory>();
  readonly collections = new Map<string, DbCollection>();
  readonly products = new Map<string, DbProduct>();
  readonly variants = new Map<string, DbProductVariant>();
  readonly stockMovements: DbStockMovement[] = [];
  readonly customers = new Map<string, DbCustomer>();
  readonly dsrRequests: Array<{ id: string; storeId: string; customerPhone: string; type: string; status: string; createdAt: string }> = [];
  readonly shippingZones = new Map<string, DbShippingZone>();
  readonly discountCodes = new Map<string, DbDiscountCode>();
  readonly orders = new Map<string, DbOrder>();
  readonly payments = new Map<string, DbPayment>();
  readonly shipments = new Map<string, DbShipment>();
  readonly domains = new Map<string, DbCustomDomain>();
  readonly pages = new Map<string, DbStorePage>();
  readonly waConnections = new Map<string, DbWaConnection>();
  readonly waTemplates = new Map<string, DbWaTemplate>();
  readonly waMessages: DbWaMessage[] = [];
  readonly subscriptions = new Map<string, DbSubscription>();
  readonly subscriptionInvoices = new Map<string, DbSubscriptionInvoice>();
  readonly credentials = new Map<string, EncryptedVaultRecord>();
  readonly notifications: DbNotification[] = [];
  readonly notificationPrefs = new Map<string, Record<string, string[]>>();
  readonly moderationFlags = new Map<string, DbModerationFlag>();
  readonly outboxEvents: Array<{ id: string; storeId?: string; eventType: string; payload: unknown; status: string; createdAt: string }> = [];
  readonly auditLogs: DbAuditLog[] = [];
  readonly vault = new KmsEnvelopeVault();

  constructor(seedDemo = true) {
    if (seedDemo) {
      this.seedDemoData();
    }
  }

  /**
   * Enforces Row-Level Security check on any tenant-owned record.
   */
  assertTenant<T extends { storeId?: string }>(tenantStoreId: string | undefined, record: T | undefined): T {
    if (!tenantStoreId) {
      throw new TenantIsolationError('Missing tenant store context (app.current_store_id is null)');
    }
    if (!record) {
      throw new Error('Record not found');
    }
    if (record.storeId !== tenantStoreId) {
      throw new TenantIsolationError(
        `RLS violation: tenant ${tenantStoreId} attempted to access resource owned by ${record.storeId}`,
      );
    }
    return record;
  }

  filterByTenant<T extends { storeId: string }>(tenantStoreId: string | undefined, items: Iterable<T>): T[] {
    if (!tenantStoreId) {
      throw new TenantIsolationError('Missing tenant store context (app.current_store_id is null)');
    }
    const result: T[] = [];
    for (const item of items) {
      if (item.storeId === tenantStoreId) {
        result.push(item);
      }
    }
    return result;
  }

  /**
   * Atomic stock reservation / decrement — guarantees zero overselling under concurrent checkouts (FR-INV-003).
   */
  reserveStockAtomic(
    tenantStoreId: string,
    items: Array<{ variantId: string; quantity: number }>,
    referenceId: string,
    actorId = 'checkout',
  ): void {
    const validated: Array<{ variant: DbProductVariant; quantity: number }> = [];
    for (const item of items) {
      const variant = this.variants.get(item.variantId);
      if (!variant || variant.storeId !== tenantStoreId) {
        throw new TenantIsolationError(`Variant ${item.variantId} not accessible in tenant ${tenantStoreId}`);
      }
      if (variant.trackInventory && !variant.allowBackorder && variant.stockQty < item.quantity) {
        throw new InsufficientStockError(variant.sku, variant.stockQty, item.quantity);
      }
      validated.push({ variant, quantity: item.quantity });
    }

    // All items passed validation — commit stock decrement atomically
    for (const { variant, quantity } of validated) {
      if (variant.trackInventory) {
        variant.stockQty -= quantity;
        this.stockMovements.push({
          id: randomUUID(),
          storeId: tenantStoreId,
          variantId: variant.id,
          delta: -quantity,
          balanceAfter: variant.stockQty,
          reason: 'order_reserved',
          referenceId,
          actorId,
          createdAt: new Date().toISOString(),
        });
      }
    }
  }

  restoreStockAtomic(
    tenantStoreId: string,
    items: Array<{ variantId: string; quantity: number }>,
    reason: string,
    referenceId: string,
    actorId = 'system',
  ): void {
    for (const item of items) {
      const variant = this.variants.get(item.variantId);
      if (variant && variant.storeId === tenantStoreId && variant.trackInventory) {
        variant.stockQty += item.quantity;
        this.stockMovements.push({
          id: randomUUID(),
          storeId: tenantStoreId,
          variantId: variant.id,
          delta: item.quantity,
          balanceAfter: variant.stockQty,
          reason,
          referenceId,
          actorId,
          createdAt: new Date().toISOString(),
        });
      }
    }
  }

  recordAudit(entry: Omit<DbAuditLog, 'id' | 'createdAt'>): DbAuditLog {
    const log: DbAuditLog = {
      ...entry,
      id: randomUUID(),
      createdAt: new Date().toISOString(),
    };
    this.auditLogs.push(log);
    return log;
  }

  private seedDemoData(): void {
    const now = new Date().toISOString();
    const userId = '00000000-0000-4000-8000-000000000001';
    const storeId = '00000000-0000-4000-8000-000000000101';

    this.users.set(userId, {
      id: userId,
      name: 'أحمد محمود',
      phone: '+201012345678',
      email: 'merchant@matjary.com',
      passwordHash: 'demo_seeded_hash',
      isPhoneVerified: true,
      isEmailVerified: true,
      createdAt: now,
    });

    this.stores.set(storeId, {
      id: storeId,
      name: 'متجر الأناقة للأزياء',
      subdomain: 'anaka',
      status: 'active',
      category: 'fashion',
      defaultLanguage: 'ar',
      enabledLanguages: ['ar', 'en'],
      currency: 'EGP',
      timezone: 'Africa/Cairo',
      whatsappNumber: '+201012345678',
      contactEmail: 'hello@anaka.matjary.com',
      contactPhone: '+201012345678',
      maintenanceMode: false,
      nextOrderNumber: 1001,
      settings: {
        codEnabled: true,
        codFeePiasters: 1500, // 15 EGP COD fee
        codMinOrderPiasters: 10000,
        codMaxOrderPiasters: 1000000,
        codGovernorateAllowlist: [],
        minOrderPiasters: 0,
        onlineCardEnabled: true,
        mobileWalletEnabled: true,
        instapayEnabled: true,
        instapayAddress: 'anaka@instapay',
        hideOutOfStock: false,
        lowStockThreshold: 5,
      },
      taxSettings: {
        taxEnabled: true,
        vatRatePercent: 14,
        pricesIncludeVat: true,
        taxRegistrationNumber: '312-456-789',
      },
      pixelsConfig: {},
      themeConfig: {
        themeId: 'theme-rawnaq',
        primaryColor: '#10B981',
        accentColor: '#0F172A',
        arabicFont: 'Cairo',
        buttonStyle: 'rounded',
        sections: [
          {
            id: 's1',
            type: 'hero_banner',
            visible: true,
            settings: { titleAr: 'أحدث تشكيلة قطن مصري ١٠٠٪', ctaTextAr: 'تسوق الآن' },
          },
          {
            id: 's2',
            type: 'featured_products',
            visible: true,
            settings: { limit: 8, titleAr: 'الأكثر مبيعاً' },
          },
        ],
      },
      navigationMenus: {
        header: [
          { labelAr: 'الرئيسية', labelEn: 'Home', url: '/' },
          { labelAr: 'كل المنتجات', labelEn: 'All Products', url: '/products' },
          { labelAr: 'تتبع طلبك', labelEn: 'Track Order', url: '/track' },
        ],
        footer: [
          { labelAr: 'سياسة الاستبدال والاسترجاع', labelEn: 'Return Policy', url: '/pages/return-policy' },
          { labelAr: 'سياسة الخصوصية', labelEn: 'Privacy Policy', url: '/pages/privacy-policy' },
          { labelAr: 'سياسة الشحن', labelEn: 'Shipping Policy', url: '/pages/shipping-policy' },
        ],
      },
      checklist: {
        firstProductAdded: true,
        shippingConfigured: true,
        paymentConfigured: true,
        themeCustomized: true,
        whatsappConnected: true,
        storeLaunched: true,
      },
      createdAt: now,
      updatedAt: now,
    });

    const memberId = randomUUID();
    this.members.set(memberId, {
      id: memberId,
      storeId,
      userId,
      role: 'owner',
      permissions: ['*'],
      status: 'active',
      createdAt: now,
    });

    const trialEnds = new Date(Date.now() + 14 * 86400 * 1000).toISOString();
    this.subscriptions.set(storeId, {
      id: randomUUID(),
      storeId,
      planCode: 'growth',
      billingCycle: 'monthly',
      status: 'active',
      trialEndsAt: trialEnds,
      currentPeriodStart: now,
      currentPeriodEnd: new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
      creditsPiasters: 0,
    });

    const zoneCairoId = randomUUID();
    this.shippingZones.set(zoneCairoId, {
      id: zoneCairoId,
      storeId,
      nameAr: 'القاهرة والجيزة',
      nameEn: 'Cairo & Giza',
      governorateIds: ['eg-cai', 'eg-giz'],
      flatRatePiasters: 5000, // 50 EGP
      freeShippingAbovePiasters: 100000, // Free above 1,000 EGP
      extraKgRatePiasters: 1000,
      perItemSurchargePiasters: 0,
      estimatedDeliveryAr: '١-٢ يوم عمل',
      estimatedDeliveryEn: '1-2 business days',
      codAvailable: true,
    });

    const zoneAllId = randomUUID();
    this.shippingZones.set(zoneAllId, {
      id: zoneAllId,
      storeId,
      nameAr: 'باقي محافظات مصر',
      nameEn: 'Rest of Egypt',
      governorateIds: ['eg-alx', 'eg-dak', 'eg-shg', 'eg-gha', 'eg-qal', 'eg-mnf', 'eg-asy', 'eg-lux', 'eg-asw'],
      flatRatePiasters: 7500, // 75 EGP
      freeShippingAbovePiasters: 150000,
      extraKgRatePiasters: 1500,
      perItemSurchargePiasters: 0,
      estimatedDeliveryAr: '٢-٤ أيام عمل',
      estimatedDeliveryEn: '2-4 business days',
      codAvailable: true,
    });

    const catId = '00000000-0000-4000-8000-000000000201';
    this.categories.set(catId, {
      id: catId,
      storeId,
      nameAr: 'ملابس رجالي',
      nameEn: 'Men Apparel',
      slug: 'men-apparel',
      level: 1,
      createdAt: now,
    });

    const prodId = '00000000-0000-4000-8000-000000000301';
    const var1Id = '00000000-0000-4000-8000-000000000401';
    const var2Id = '00000000-0000-4000-8000-000000000402';

    const v1: DbProductVariant = {
      id: var1Id,
      storeId,
      productId: prodId,
      sku: 'SHIRT-WHT-L',
      pricePiasters: 45000,
      compareAtPricePiasters: 55000,
      costPricePiasters: 25000,
      weightGrams: 350,
      stockQty: 25,
      lowStockThreshold: 5,
      trackInventory: true,
      allowBackorder: false,
      options: { Color: 'أبيض', Size: 'L' },
    };
    const v2: DbProductVariant = {
      id: var2Id,
      storeId,
      productId: prodId,
      sku: 'SHIRT-BLK-XL',
      pricePiasters: 45000,
      compareAtPricePiasters: 55000,
      costPricePiasters: 25000,
      weightGrams: 350,
      stockQty: 18,
      lowStockThreshold: 5,
      trackInventory: true,
      allowBackorder: false,
      options: { Color: 'أسود', Size: 'XL' },
    };
    this.variants.set(var1Id, v1);
    this.variants.set(var2Id, v2);

    this.products.set(prodId, {
      id: prodId,
      storeId,
      titleAr: 'قميص كلاسيك قطن مصري ١٠٠٪',
      titleEn: 'Classic 100% Egyptian Cotton Shirt',
      descriptionAr: 'قميص رجالي أنيق مصنوع من أجود خيوط القطن المصري طويل التيلة.',
      descriptionEn: 'Premium tailored shirt woven from long-staple Egyptian cotton.',
      slug: 'classic-cotton-shirt',
      status: 'active',
      tags: ['قمصان', 'قطن مصري', 'رجالي'],
      categoryId: catId,
      optionDefinitions: [
        { name: 'Color', values: ['أبيض', 'أسود'] },
        { name: 'Size', values: ['L', 'XL'] },
      ],
      images: [{ url: 'https://media.matjary.com/demo/classic-shirt.webp', altText: 'قميص قطن مصري' }],
      seoTitle: 'قميص كلاسيك قطن مصري ١٠٠٪ | متجر الأناقة',
      seoDescription: 'اطلب قميص قطن مصري أصلي مع التوصيل لجميع المحافظات والدفع عند الاستلام.',
      variants: [v1, v2],
      createdAt: now,
      updatedAt: now,
    });
  }
}

export const defaultDb = new MatjaryDatabase(true);

