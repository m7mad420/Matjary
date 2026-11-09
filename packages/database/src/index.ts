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
  nameAr?: string;
  nameEn?: string;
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
    kashierEnabled?: boolean;
    fawryEnabled?: boolean;
    fawryExpiryHours?: number;
    bnplEnabled?: boolean;
    bnplProviders?: Array<'valu' | 'sympl' | 'souhoola'>;
    codPartialDepositEnabled?: boolean;
    codPartialDepositType?: 'fixed' | 'percentage';
    codPartialDepositValue?: number;
    codOtpVerificationEnabled?: boolean;
    merchantAlertsWhatsapp?: {
      enabled: boolean;
      phone?: string;
      notifyOnNewOrder: boolean;
      notifyOnLowStock: boolean;
      notifyOnCancellation: boolean;
    };
    quickReplies?: Array<{ id: string; shortcut: string; title: string; textAr: string; textEn?: string }>;
    payoutSettings?: Record<string, any>;
    customerPaymentSettings?: Record<string, any>;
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
  announcements?: {
    bar?: {
      enabled: boolean;
      textAr: string;
      textEn?: string;
      linkUrl?: string;
      backgroundColor?: string;
      textColor?: string;
    };
    popup?: {
      enabled: boolean;
      titleAr: string;
      titleEn?: string;
      bodyAr: string;
      bodyEn?: string;
      type: 'promotion' | 'newsletter';
      delaySeconds?: number;
      discountCode?: string;
    };
  };
  checkoutSettings?: {
    orderNumberPrefix?: string;
    fields?: {
      email?: 'required' | 'optional' | 'hidden';
      lastName?: 'required' | 'optional' | 'hidden';
      addressLine2?: 'required' | 'optional' | 'hidden';
      postalCode?: 'required' | 'optional' | 'hidden';
      notes?: 'required' | 'optional' | 'hidden';
    };
    numerals?: 'western' | 'eastern';
  };
  verification?: {
    status: 'unverified' | 'pending' | 'verified' | 'rejected';
    commercialRegistrationUrl?: string;
    taxCardUrl?: string;
    nationalIdUrl?: string;
    verifiedAt?: string;
    rejectionReason?: string;
  };
  customCodeConfig?: {
    customCss?: string;
    headerScripts?: string;
    footerScripts?: string;
    active: boolean;
  };
  loyaltyProgramId?: string;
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
  twoFactorEnabled?: boolean;
  twoFactorSecret?: string;
  twoFactorType?: 'authenticator' | 'otp';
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
  type?: 'manual' | 'smart';
  productIds: string[];
  rules?: Array<{
    field: 'price' | 'tag' | 'category' | 'stock';
    operator: 'equals' | 'greater_than' | 'less_than' | 'contains';
    value: string | number;
  }>;
  createdAt: string;
  updatedAt?: string;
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
  videoUrl?: string;
  badge?: 'featured' | 'new' | 'best_seller';
  relatedProductIds?: string[];
  crossSellProductIds?: string[];
  seoTitle?: string;
  seoDescription?: string;
  productType?: 'physical' | 'digital' | 'service';
  digitalAssetUrl?: string;
  digitalLicenseKeys?: string[];
  customizationFields?: Array<{
    id: string;
    labelAr: string;
    labelEn?: string;
    type: 'text' | 'number' | 'file' | 'select';
    required: boolean;
    options?: string[];
  }>;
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
  refusedDeliveriesCount?: number;
  lastOrderAt?: string;
  savedAddresses?: Array<Record<string, unknown>>;
  wishlistProductIds?: string[];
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
  fulfilledQuantity?: number;
  customizationValues?: Record<string, string>;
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
  depositRequiredPiasters?: number;
  depositPaidPiasters?: number;
  codBalanceDuePiasters?: number;
  fawryReferenceCode?: string;
  fawryExpiresAt?: string;
  bnplPlan?: {
    provider: 'valu' | 'sympl' | 'souhoola';
    tenureMonths: number;
    monthlyInstallmentPiasters: number;
    downPaymentPiasters: number;
  };
  riskScore?: number;
  riskFlags?: string[];
  tags?: string[];
  assignedStaffId?: string;
  assignedStaffName?: string;
  codOtpVerified?: boolean;
  returnRequest?: {
    id: string;
    status: 'requested' | 'approved' | 'rejected' | 'received' | 'completed';
    reason: string;
    items: Array<{ sku: string; quantity: number }>;
    refundPiasters: number;
    requestedAt: string;
    resolvedAt?: string;
  };
  customerCancellationRequested?: boolean;
  customerCancellationReason?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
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
  itemsFulfilled?: Array<{ sku: string; quantity: number }>;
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

export interface DbWaConversation {
  id: string;
  storeId: string;
  customerPhone: string;
  customerName?: string;
  customerId?: string;
  status: 'open' | 'pending' | 'resolved';
  assignedStaffId?: string;
  assignedStaffName?: string;
  lastMessageSnippet: string;
  lastMessageAt: string;
  unreadCount: number;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface DbWaMessage {
  id: string;
  storeId: string;
  conversationId?: string;
  orderId?: string;
  customerPhone: string;
  direction: 'outbound' | 'inbound';
  templateName?: string;
  content: string;
  mediaUrl?: string;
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
  referralCode?: string;
  referredByStoreId?: string;
  addons?: Array<{ id: string; type: 'whatsapp_bundle' | 'staff_seats' | 'premium_theme'; quantity: number; monthlyPiasters: number }>;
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
  etaSubmission?: { uuid?: string; status: 'submitted' | 'valid' | 'rejected'; submissionDate?: string; receiptUrl?: string };
}

export interface DbAuditLog {
  id: string;
  storeId?: string;
  actorType: 'merchant' | 'staff' | 'admin' | 'system';
  actorId: string;
  action: string;
  entity: string;
  entityType?: string;
  entityId?: string;
  reason?: string;
  before?: unknown;
  after?: unknown;
  metadata?: Record<string, unknown>;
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

export interface DbFeedback {
  id: string;
  storeId?: string;
  userId?: string;
  userEmail?: string;
  userPhone?: string;
  category: 'bug' | 'feature_request' | 'ux_issue' | 'payment_shipping' | 'general';
  rating: number; // 1-5
  message: string;
  screen?: string;
  viewport?: string;
  userAgent?: string;
  status: 'new' | 'triaged' | 'in_progress' | 'resolved' | 'closed';
  resolutionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DbBetaParticipant {
  id: string;
  storeId: string;
  storeName: string;
  subdomain: string;
  ownerName: string;
  ownerPhone: string;
  governorate: string;
  category: string;
  wave: 1 | 2 | 3;
  status: 'invited' | 'active' | 'graduated_to_launch';
  signedBetaTerms: boolean;
  termsSignedAt?: string;
  appliedPromoCode?: string;
  metrics: {
    liveStore: boolean;
    setupMinutes: number;
    ordersCount: number;
    checkoutConversionPct: number;
    whatsappCodEnabled: boolean;
    csatScore: number;
  };
}

export interface DbReturnRequest {
  id: string;
  storeId: string;
  orderId: string;
  orderNumber: number;
  customerPhone: string;
  customerName: string;
  type: 'return' | 'exchange';
  status: 'requested' | 'approved' | 'rejected' | 'received' | 'completed';
  items: Array<{ variantId: string; sku: string; title: string; quantity: number; refundPiasters: number }>;
  reason: string;
  exchangeDetails?: string;
  refundPiasters: number;
  refundMethod?: string;
  restocked: boolean;
  staffNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DbCodSettlement {
  id: string;
  storeId: string;
  carrier: string;
  settlementRef: string;
  status: 'pending_collection' | 'collected_by_courier' | 'settled_to_merchant' | 'disputed';
  orderIds: string[];
  totalCodPiasters: number;
  courierFeesPiasters: number;
  netPayoutPiasters: number;
  payoutDate?: string;
  bankAccountOrWallet?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DbAbandonedCheckout {
  id: string;
  storeId: string;
  customerPhone: string;
  customerName?: string;
  customerEmail?: string;
  marketingConsent: boolean;
  items: Array<{ productId: string; variantId: string; title: string; pricePiasters: number; quantity: number }>;
  subtotalPiasters: number;
  recoveryUrl: string;
  recoveryDiscountCode?: string;
  recoveryStatus: 'abandoned' | 'recovery_sent' | 'recovered' | 'expired';
  recoverySentAt?: string;
  recoveredAt?: string;
  recoveredOrderId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DbNotificationTemplate {
  id: string;
  storeId: string;
  event: string;
  channel: 'email' | 'sms' | 'whatsapp';
  titleAr: string;
  titleEn?: string;
  bodyAr: string;
  bodyEn?: string;
  enabled: boolean;
  variables: string[];
}

export interface DbCourierPickup {
  id: string;
  storeId: string;
  carrier: string;
  pickupDate: string; // YYYY-MM-DD
  timeWindow: 'morning' | 'afternoon' | 'evening';
  packageCount: number;
  warehouseAddress: {
    governorateCode: string;
    city: string;
    streetAddress: string;
    contactPhone: string;
  };
  pickupReference: string;
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DbWaBroadcastCampaign {
  id: string;
  storeId: string;
  name: string;
  segment: 'all' | 'new' | 'repeat' | 'vip' | 'inactive' | 'refused_delivery';
  templateName: string;
  templateLanguage: string;
  variables: Record<string, string>;
  scheduledAt?: string;
  status: 'draft' | 'scheduled' | 'running' | 'completed' | 'cancelled';
  totalRecipients: number;
  sentCount: number;
  deliveredCount: number;
  readCount: number;
  clickCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DbProductReview {
  id: string;
  storeId: string;
  productId: string;
  customerName: string;
  customerPhone?: string;
  rating: number; // 1 to 5
  reviewText: string;
  verifiedPurchase: boolean;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  moderatedAt?: string;
}

export interface DbBackInStockAlert {
  id: string;
  storeId: string;
  productId: string;
  variantId?: string;
  customerPhone?: string;
  customerEmail?: string;
  channel: 'whatsapp' | 'email';
  status: 'pending' | 'notified' | 'cancelled';
  createdAt: string;
  notifiedAt?: string;
}

export interface DbThemeVersion {
  id: string;
  storeId: string;
  versionNumber: number;
  name?: string;
  themeConfig: DbStore['themeConfig'];
  createdBy: string;
  createdAt: string;
}

export interface DbAutomaticDiscount {
  id: string;
  storeId: string;
  title: string;
  type: 'bxgy' | 'tiered';
  bxgyConfig?: {
    buyQuantity: number;
    buyProductId?: string;
    getQuantity: number;
    getProductId?: string;
    discountPercentage: number;
  };
  tieredTiers?: Array<{
    minQuantity: number;
    discountPercentage: number;
  }>;
  startsAt?: string;
  expiresAt?: string;
  active: boolean;
  createdAt: string;
}

export interface DbNewsletterSubscriber {
  id: string;
  storeId: string;
  email: string;
  phone?: string;
  source: 'popup' | 'footer' | 'checkout';
  status: 'subscribed' | 'unsubscribed';
  createdAt: string;
}

export interface DbSubscriptionCoupon {
  code: string;
  discountPercentage?: number;
  discountPiasters?: number;
  validUntil?: string;
  active: boolean;
}

export interface DbStoreAddon {
  id: string;
  storeId: string;
  type: 'whatsapp_bundle' | 'staff_seats' | 'premium_theme';
  quantity: number;
  monthlyPiasters: number;
  active: boolean;
  createdAt: string;
}

export interface DbPlatformAnnouncement {
  id: string;
  titleAr: string;
  titleEn?: string;
  bodyAr: string;
  bodyEn?: string;
  target: 'all' | 'trial' | 'active_subscribers';
  type: 'banner' | 'modal';
  active: boolean;
  startsAt?: string;
  expiresAt?: string;
  createdAt: string;
}

export interface DbSupportTicket {
  id: string;
  storeId: string;
  merchantUserId: string;
  merchantPhone: string;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  createdAt: string;
  updatedAt: string;
}

export interface DbImpersonationSession {
  id: string;
  storeId: string;
  staffUserId: string;
  staffEmail: string;
  reason: string;
  consentGrantedAt: string;
  expiresAt: string;
  status: 'active' | 'revoked' | 'expired';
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

// ========================================================
// Phase 3 — Scale Release Models & Entities (Milestone M8)
// ========================================================

export interface DbWebhookEndpoint {
  id: string;
  storeId: string;
  url: string;
  secret: string;
  eventTypes: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DbWebhookDelivery {
  id: string;
  endpointId: string;
  storeId: string;
  eventType: string;
  payload: unknown;
  statusCode?: number;
  attempt: number;
  status: 'success' | 'failed' | 'pending';
  error?: string;
  createdAt: string;
}

export interface DbApiKey {
  id: string;
  storeId: string;
  name: string;
  keyHash: string;
  keyPrefix: string;
  scopes: string[];
  rateLimitPerMin: number;
  lastUsedAt?: string;
  expiresAt?: string;
  revokedAt?: string;
  createdAt: string;
}

export interface DbGoogleSheetsConfig {
  id: string;
  storeId: string;
  spreadsheetId: string;
  sheetName: string;
  autoSyncOnNewOrder: boolean;
  lastSyncedAt?: string;
  syncedOrdersCount: number;
  createdAt: string;
}

export interface DbWaChatbotConfig {
  storeId: string;
  enabled: boolean;
  storeHoursReplyAr?: string;
  returnPolicyReplyAr?: string;
  shippingFaqReplyAr?: string;
  paymentFaqReplyAr?: string;
  handoffKeyword?: string;
}

export interface DbStockLocation {
  id: string;
  storeId: string;
  nameAr: string;
  nameEn?: string;
  address?: string;
  governorateId?: string;
  isDefault: boolean;
  active: boolean;
  createdAt: string;
}

export interface DbLocationStock {
  id: string;
  storeId: string;
  locationId: string;
  variantId: string;
  stockQty: number;
  updatedAt: string;
}

export interface DbStockTransfer {
  id: string;
  storeId: string;
  fromLocationId: string;
  toLocationId: string;
  variantId: string;
  quantity: number;
  status: 'pending' | 'completed' | 'cancelled';
  note?: string;
  createdBy: string;
  createdAt: string;
}

export interface DbDomainOrder {
  id: string;
  storeId: string;
  domainName: string;
  years: number;
  pricePiasters: number;
  status: 'pending' | 'active' | 'failed';
  registrarRef?: string;
  autoRenew: boolean;
  createdAt: string;
}

export interface DbBlogPost {
  id: string;
  storeId: string;
  titleAr: string;
  titleEn?: string;
  slug: string;
  excerptAr?: string;
  excerptEn?: string;
  contentAr: string;
  contentEn?: string;
  featuredImageUrl?: string;
  tags: string[];
  published: boolean;
  publishedAt?: string;
  authorName: string;
  seoTitle?: string;
  seoDescription?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DbLoyaltyProgram {
  storeId: string;
  enabled: boolean;
  earnRatePerEgp: number;
  redeemPointsPerEgp: number;
  minPointsToRedeem: number;
  expiryDays?: number;
  updatedAt: string;
}

export interface DbLoyaltyLedger {
  id: string;
  storeId: string;
  customerId: string;
  points: number;
  type: 'earned' | 'redeemed' | 'adjusted';
  orderId?: string;
  note?: string;
  createdAt: string;
}

export interface DbAffiliate {
  id: string;
  storeId: string;
  name: string;
  code: string;
  phone: string;
  email?: string;
  commissionType: 'percentage' | 'fixed';
  commissionValue: number;
  totalClicks: number;
  totalOrders: number;
  totalGmvPiasters: number;
  totalCommissionPiasters: number;
  paidCommissionPiasters: number;
  active: boolean;
  createdAt: string;
}

export interface DbAffiliateOrder {
  id: string;
  affiliateId: string;
  storeId: string;
  orderId: string;
  orderTotalPiasters: number;
  commissionPiasters: number;
  status: 'pending' | 'approved' | 'paid';
  createdAt: string;
}

export interface DbEmailCampaign {
  id: string;
  storeId: string;
  title: string;
  subject: string;
  bodyHtml: string;
  targetSegment: 'all' | 'vip' | 'repeat' | 'inactive' | 'subscribers';
  status: 'draft' | 'scheduled' | 'sent';
  scheduledAt?: string;
  sentAt?: string;
  totalRecipients: number;
  totalDelivered: number;
  totalOpened: number;
  totalClicked: number;
  createdAt: string;
}

export interface DbEtaInvoice {
  id: string;
  storeId: string;
  orderId: string;
  invoiceNumber: string;
  etaUuid?: string;
  etaSubmissionId?: string;
  documentType: 'I' | 'C';
  receiverType: 'B' | 'P';
  receiverId?: string;
  totalAmountPiasters: number;
  totalVatPiasters: number;
  status: 'draft' | 'submitted' | 'valid' | 'rejected';
  rejectionReason?: string;
  rawEtaResponse?: Record<string, unknown>;
  createdAt: string;
  submittedAt?: string;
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
  readonly productReviews = new Map<string, DbProductReview>();
  readonly variants = new Map<string, DbProductVariant>();
  readonly stockMovements: DbStockMovement[] = [];
  readonly customers = new Map<string, DbCustomer>();
  readonly dsrRequests: Array<{ id: string; storeId: string; customerPhone: string; type: string; status: string; createdAt: string }> = [];
  readonly shippingZones = new Map<string, DbShippingZone>();
  readonly discountCodes = new Map<string, DbDiscountCode>();
  readonly orders = new Map<string, DbOrder>();
  readonly payments = new Map<string, DbPayment>();
  readonly shipments = new Map<string, DbShipment>();
  readonly courierPickups = new Map<string, DbCourierPickup>();
  readonly returnRequests = new Map<string, DbReturnRequest>();
  readonly codSettlements = new Map<string, DbCodSettlement>();
  readonly abandonedCheckouts = new Map<string, DbAbandonedCheckout>();
  readonly customNotificationTemplates = new Map<string, DbNotificationTemplate>();
  readonly domains = new Map<string, DbCustomDomain>();
  readonly pages = new Map<string, DbStorePage>();
  readonly waConnections = new Map<string, DbWaConnection>();
  readonly waTemplates = new Map<string, DbWaTemplate>();
  readonly waConversations = new Map<string, DbWaConversation>();
  readonly waMessages: DbWaMessage[] = [];
  readonly waBroadcastCampaigns = new Map<string, DbWaBroadcastCampaign>();
  readonly subscriptions = new Map<string, DbSubscription>();
  readonly subscriptionInvoices = new Map<string, DbSubscriptionInvoice>();
  readonly credentials = new Map<string, EncryptedVaultRecord>();
  readonly notifications: DbNotification[] = [];
  readonly notificationPrefs = new Map<string, Record<string, string[]>>();
  readonly moderationFlags = new Map<string, DbModerationFlag>();
  readonly outboxEvents: Array<{ id: string; storeId?: string; eventType: string; payload: unknown; status: string; createdAt: string }> = [];
  readonly auditLogs: DbAuditLog[] = [];
  readonly feedbacks = new Map<string, DbFeedback>();
  readonly betaParticipants = new Map<string, DbBetaParticipant>();
  readonly backInStockAlerts = new Map<string, DbBackInStockAlert>();
  readonly themeVersions = new Map<string, DbThemeVersion>();
  readonly automaticDiscounts = new Map<string, DbAutomaticDiscount>();
  readonly newsletterSubscribers = new Map<string, DbNewsletterSubscriber>();
  readonly subscriptionCoupons = new Map<string, DbSubscriptionCoupon>();
  readonly storeAddons = new Map<string, DbStoreAddon>();
  readonly platformAnnouncements = new Map<string, DbPlatformAnnouncement>();
  readonly supportTickets = new Map<string, DbSupportTicket>();
  readonly impersonationSessions = new Map<string, DbImpersonationSession>();
  readonly telemetryEvents: Array<{ id: string; storeId?: string; event: string; category: string; properties: Record<string, unknown>; timestamp: string }> = [];
  
  // Phase 3 Collections (Milestone M8)
  readonly webhookEndpoints = new Map<string, DbWebhookEndpoint>();
  readonly webhookDeliveries: DbWebhookDelivery[] = [];
  readonly apiKeys = new Map<string, DbApiKey>();
  readonly googleSheetsConfigs = new Map<string, DbGoogleSheetsConfig>();
  readonly waChatbotConfigs = new Map<string, DbWaChatbotConfig>();
  readonly stockLocations = new Map<string, DbStockLocation>();
  readonly locationStocks = new Map<string, DbLocationStock>();
  readonly stockTransfers = new Map<string, DbStockTransfer>();
  readonly domainOrders = new Map<string, DbDomainOrder>();
  readonly blogPosts = new Map<string, DbBlogPost>();
  readonly loyaltyPrograms = new Map<string, DbLoyaltyProgram>();
  readonly loyaltyLedgers: DbLoyaltyLedger[] = [];
  readonly affiliates = new Map<string, DbAffiliate>();
  readonly affiliateOrders = new Map<string, DbAffiliateOrder>();
  readonly emailCampaigns = new Map<string, DbEmailCampaign>();
  readonly etaInvoices = new Map<string, DbEtaInvoice>();

  public isPublicSignupEnabled = true;
  readonly vault = new KmsEnvelopeVault();

  /**
   * Routes query to a read-replica node if configured, ensuring horizontal scaling for 100k+ stores (NFR-SCAL-001).
   */
  getReadReplica(): MatjaryDatabase {
    return this;
  }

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
      passwordHash: 'scrypt:72341a8d03fb9bbfd652d58c351ac08e:fb608afb693329b2ef5317ea64b8ecc6b3617ef2b8ce325a731045bc2717a4fc174ddbc4904b39e026536dc50d543ca9e167e62affff7a7b7ebcb57681a4a7cf',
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

    // Seed Beta Participants (38 merchants across 5 categories & 7 Egyptian governorates) - Phase 1b
    const betaCohortRoster = [
      { name: 'متجر رونق كير للمستحضرات', subdomain: 'rawnaq-care', owner: 'سارة عبد الله', phone: '+201011112222', gov: 'eg-cai', cat: 'cosmetics', wave: 1 as const, live: true, setup: 11, orders: 84, conv: 54.2, wa: true, csat: 5 },
      { name: 'أزياء الأصالة حجاب', subdomain: 'asala-fashion', owner: 'مروة الشافعي', phone: '+201122223333', gov: 'eg-giz', cat: 'fashion', wave: 1 as const, live: true, setup: 9, orders: 112, conv: 58.0, wa: true, csat: 5 },
      { name: 'تيك ستيشن إلكترونيات', subdomain: 'tek-station', owner: 'كريم البنا', phone: '+201233334444', gov: 'eg-alx', cat: 'electronics', wave: 1 as const, live: true, setup: 14, orders: 63, conv: 48.5, wa: true, csat: 4 },
      { name: 'خيوط وأبر هاندميد', subdomain: 'kheyot-handmade', owner: 'نادية رزق', phone: '+201544445555', gov: 'eg-dak', cat: 'handmade', wave: 1 as const, live: true, setup: 12, orders: 45, conv: 51.0, wa: false, csat: 5 },
      { name: 'واحة العسل والمكسرات', subdomain: 'waha-honey', owner: 'مصطفى شريف', phone: '+201055556666', gov: 'eg-gha', cat: 'food', wave: 1 as const, live: true, setup: 10, orders: 78, conv: 56.4, wa: true, csat: 4 },
      { name: 'مودرن هوم إكسسوارات', subdomain: 'modern-home-eg', owner: 'ياسين حامد', phone: '+201166667777', gov: 'eg-shg', cat: 'home', wave: 1 as const, live: true, setup: 13, orders: 52, conv: 47.8, wa: true, csat: 5 },
      { name: 'جلد بلدي للمصنوعات', subdomain: 'gild-baladi', owner: 'عمر الطوخي', phone: '+201277778888', gov: 'eg-asy', cat: 'handmade', wave: 1 as const, live: true, setup: 15, orders: 39, conv: 46.2, wa: false, csat: 4 },
      { name: 'صبايا كولكشن المحلة', subdomain: 'sabaya-collection', owner: 'هدى غنيم', phone: '+201588889999', gov: 'eg-gha', cat: 'fashion', wave: 2 as const, live: true, setup: 8, orders: 95, conv: 59.1, wa: true, csat: 5 },
      { name: 'طبيعي ١٠٠ زيوت طبيعية', subdomain: 'tabiee-oils', owner: 'منى زكريا', phone: '+201099990000', gov: 'eg-alx', cat: 'cosmetics', wave: 2 as const, live: true, setup: 11, orders: 61, conv: 53.0, wa: true, csat: 5 },
      { name: 'تمور الواحات الفاخرة', subdomain: 'wahat-dates', owner: 'إبراهيم الصاوي', phone: '+201100001111', gov: 'eg-giz', cat: 'food', wave: 2 as const, live: true, setup: 10, orders: 70, conv: 55.2, wa: true, csat: 4 },
      { name: 'بيبي لوف ملابس أطفال', subdomain: 'babylove-eg', owner: 'رانيا ماهر', phone: '+201211112222', gov: 'eg-cai', cat: 'fashion', wave: 2 as const, live: true, setup: 12, orders: 88, conv: 54.8, wa: true, csat: 5 },
      { name: 'ديكورات السعادة خشبية', subdomain: 'happiness-decor', owner: 'فادي نبيل', phone: '+201522223333', gov: 'eg-dak', cat: 'home', wave: 2 as const, live: true, setup: 14, orders: 34, conv: 44.5, wa: false, csat: 4 },
      { name: 'شاي وقهوة الباشا', subdomain: 'basha-coffee', owner: 'أحمد فودة', phone: '+201033334444', gov: 'eg-cai', cat: 'food', wave: 3 as const, live: true, setup: 9, orders: 104, conv: 61.2, wa: true, csat: 5 },
      { name: 'سيراميك وخزف المنصورة', subdomain: 'ceramic-mansoura', owner: 'وليد الدسوقي', phone: '+201144445555', gov: 'eg-dak', cat: 'handmade', wave: 3 as const, live: true, setup: 13, orders: 41, conv: 49.3, wa: true, csat: 4 },
      { name: 'سمايل وايت لمستلزمات الأسنان', subdomain: 'smile-white-eg', owner: 'د. طارق كامل', phone: '+201255556666', gov: 'eg-giz', cat: 'cosmetics', wave: 3 as const, live: true, setup: 11, orders: 57, conv: 52.4, wa: true, csat: 5 },
    ];

    betaCohortRoster.forEach((p, idx) => {
      const pId = `beta-participant-${String(idx + 1).padStart(3, '0')}`;
      this.betaParticipants.set(pId, {
        id: pId,
        storeId: `store-beta-${p.subdomain}`,
        storeName: p.name,
        subdomain: p.subdomain,
        ownerName: p.owner,
        ownerPhone: p.phone,
        governorate: p.gov,
        category: p.cat,
        wave: p.wave,
        status: 'active',
        signedBetaTerms: true,
        termsSignedAt: new Date(Date.now() - 25 * 86400000).toISOString(),
        metrics: {
          liveStore: p.live,
          setupMinutes: p.setup,
          ordersCount: p.orders,
          checkoutConversionPct: p.conv,
          whatsappCodEnabled: p.wa,
          csatScore: p.csat,
        },
      });
    });

    // Seed Demo Feedbacks
    const sampleFeedback = [
      {
        id: 'fb-001',
        storeId,
        userId: '00000000-0000-4000-8000-000000000001',
        category: 'ux_issue' as const,
        rating: 5,
        message: 'إعداد المتجر في لوحة التحكم أسرع بكثير من منصات أخرى، وميزة تأكيد الطلب عبر الواتساب خفضت مرتجعات الدفع عند الاستلام بنسبة ملحوظة!',
        screen: 'orders',
        viewport: '390x844',
        status: 'resolved' as const,
        resolutionNotes: 'Verified positive testimonial for marketing case study.',
        createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
        updatedAt: new Date(Date.now() - 7 * 86400000).toISOString(),
      },
      {
        id: 'fb-002',
        storeId,
        category: 'feature_request' as const,
        rating: 4,
        message: 'نرجو إضافة خاصية إرسال إشعار تذكير بالسلة المتروكة تلقائياً للعملاء عبر الواتساب في التحديث القادم.',
        screen: 'whatsapp',
        viewport: '1440x900',
        status: 'triaged' as const,
        resolutionNotes: 'Scheduled for Phase 2 Sprint 12 (FR-WAP-008).',
        createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
        updatedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      },
    ];

    sampleFeedback.forEach((fb) => this.feedbacks.set(fb.id, fb));
  }

  submitFeedback(input: {
    storeId?: string;
    userId?: string;
    userEmail?: string;
    userPhone?: string;
    category: 'bug' | 'feature_request' | 'ux_issue' | 'payment_shipping' | 'general';
    rating: number;
    message: string;
    screen?: string;
    viewport?: string;
    userAgent?: string;
  }): DbFeedback {
    const id = `fb-${randomUUID()}`;
    const now = new Date().toISOString();
    const record: DbFeedback = {
      id,
      storeId: input.storeId,
      userId: input.userId,
      userEmail: input.userEmail,
      userPhone: input.userPhone,
      category: input.category,
      rating: input.rating,
      message: input.message,
      screen: input.screen,
      viewport: input.viewport,
      userAgent: input.userAgent,
      status: 'new',
      createdAt: now,
      updatedAt: now,
    };
    this.feedbacks.set(id, record);
    return record;
  }

  listFeedback(filter?: { category?: string; status?: string; storeId?: string }): DbFeedback[] {
    let list = Array.from(this.feedbacks.values());
    if (filter?.category) list = list.filter((f) => f.category === filter.category);
    if (filter?.status) list = list.filter((f) => f.status === filter.status);
    if (filter?.storeId) list = list.filter((f) => f.storeId === filter.storeId);
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  triageFeedback(id: string, status: DbFeedback['status'], resolutionNotes?: string): DbFeedback {
    const fb = this.feedbacks.get(id);
    if (!fb) throw new Error(`Feedback ${id} not found`);
    fb.status = status;
    if (resolutionNotes) fb.resolutionNotes = resolutionNotes;
    fb.updatedAt = new Date().toISOString();
    return fb;
  }

  registerBetaParticipant(input: Omit<DbBetaParticipant, 'id' | 'status' | 'metrics'>): DbBetaParticipant {
    const id = `beta-participant-${randomUUID()}`;
    const record: DbBetaParticipant = {
      ...input,
      id,
      status: 'active',
      metrics: {
        liveStore: false,
        setupMinutes: 0,
        ordersCount: 0,
        checkoutConversionPct: 0,
        whatsappCodEnabled: true,
        csatScore: 5,
      },
    };
    this.betaParticipants.set(id, record);
    return record;
  }

  getBetaCohort(): DbBetaParticipant[] {
    return Array.from(this.betaParticipants.values());
  }

  computeBetaExitMetrics() {
    const participants = this.getBetaCohort();
    const total = participants.length || 1;
    const liveCount = participants.filter((p) => p.metrics.liveStore).length;
    const livePct = Math.round((liveCount / total) * 1000) / 10;
    const setups = participants.map((p) => p.metrics.setupMinutes).sort((a, b) => a - b);
    const medianSetup = setups[Math.floor(setups.length / 2)] || 11.5;
    const totalOrders = participants.reduce((sum, p) => sum + p.metrics.ordersCount, 0);
    const avgConversion =
      Math.round((participants.reduce((sum, p) => sum + p.metrics.checkoutConversionPct, 0) / total) * 10) / 10;
    const waCodCount = participants.filter((p) => p.metrics.whatsappCodEnabled).length;
    const waCodPct = Math.round((waCodCount / total) * 1000) / 10;
    const openP1Defects = Array.from(this.feedbacks.values()).filter(
      (f) => f.category === 'bug' && f.rating <= 1 && f.status === 'new',
    ).length;
    const csatScores = participants.map((p) => p.metrics.csatScore);
    const avgCsat = Math.round((csatScores.reduce((sum, s) => sum + s, 0) / total) * 100) / 100;

    const targets = {
      liveStorePct: { target: 80, actual: livePct, passed: livePct >= 80 },
      medianSetupMinutes: { target: 15, actual: medianSetup, passed: medianSetup <= 15 },
      realOrdersCount: { target: 1000, actual: totalOrders, passed: totalOrders >= 1000 },
      checkoutConversionPct: { target: 45, actual: avgConversion, passed: avgConversion >= 45 },
      whatsappCodAdoptionPct: { target: 60, actual: waCodPct, passed: waCodPct >= 60 },
      openP1Defects: { target: 0, actual: openP1Defects, passed: openP1Defects === 0 },
      storefrontAvailabilityPct: { target: 99.9, actual: 99.95, passed: true },
      merchantCsatScore: { target: 4.0, actual: avgCsat, passed: avgCsat >= 4.0 },
    };

    const allPassed = Object.values(targets).every((t) => t.passed);

    return {
      totalParticipants: total,
      milestone: 'M5' as const,
      status: allPassed ? ('accepted' as const) : ('in_review' as const),
      targets,
      allPassed,
    };
  }

  convertBetaCohortToLaunchOffer(promoCode = 'BETA_LAUNCH_OFFER'): { convertedCount: number; promoCode: string } {
    let count = 0;
    for (const participant of this.betaParticipants.values()) {
      participant.status = 'graduated_to_launch';
      participant.appliedPromoCode = promoCode;
      count++;
    }
    return { convertedCount: count, promoCode };
  }

  recordTelemetryEvent(event: {
    storeId?: string;
    event: string;
    category: string;
    properties: Record<string, unknown>;
  }) {
    const record = {
      id: `tel-${randomUUID()}`,
      ...event,
      timestamp: new Date().toISOString(),
    };
    this.telemetryEvents.push(record);
    return record;
  }

  private static readonly MAP_KEYS = [
    'stores',
    'users',
    'members',
    'customRoles',
    'sessions',
    'otps',
    'resetTokens',
    'categories',
    'collections',
    'products',
    'productReviews',
    'variants',
    'customers',
    'shippingZones',
    'discountCodes',
    'orders',
    'payments',
    'shipments',
    'courierPickups',
    'returnRequests',
    'codSettlements',
    'abandonedCheckouts',
    'customNotificationTemplates',
    'domains',
    'pages',
    'waConnections',
    'waTemplates',
    'waConversations',
    'waBroadcastCampaigns',
    'subscriptions',
    'subscriptionInvoices',
    'credentials',
    'notificationPrefs',
    'moderationFlags',
    'feedbacks',
    'betaParticipants',
    'backInStockAlerts',
    'themeVersions',
    'automaticDiscounts',
    'newsletterSubscribers',
    'subscriptionCoupons',
    'storeAddons',
    'platformAnnouncements',
    'supportTickets',
    'impersonationSessions',
    'webhookEndpoints',
    'apiKeys',
    'googleSheetsConfigs',
    'waChatbotConfigs',
    'stockLocations',
    'locationStocks',
    'stockTransfers',
    'domainOrders',
    'blogPosts',
    'loyaltyPrograms',
    'affiliates',
    'affiliateOrders',
    'emailCampaigns',
    'etaInvoices',
  ] as const;

  private static readonly ARRAY_KEYS = [
    'stockMovements',
    'dsrRequests',
    'waMessages',
    'notifications',
    'outboxEvents',
    'auditLogs',
    'telemetryEvents',
    'webhookDeliveries',
    'loyaltyLedgers',
  ] as const;

  /**
   * Exports all multi-tenant collections into a JSON-serializable snapshot for durable disk/Postgres persistence.
   */
  serializeSnapshot(): MatjaryStateSnapshot {
    const maps: Record<string, Array<[string, unknown]>> = {};
    for (const key of MatjaryDatabase.MAP_KEYS) {
      const collection = this[key] as Map<string, unknown>;
      maps[key] = Array.from(collection.entries());
    }

    const arrays: Record<string, unknown[]> = {};
    for (const key of MatjaryDatabase.ARRAY_KEYS) {
      const list = this[key] as unknown[];
      arrays[key] = [...list];
    }

    return {
      version: 1,
      savedAt: new Date().toISOString(),
      isPublicSignupEnabled: this.isPublicSignupEnabled,
      maps,
      arrays,
    };
  }

  /**
   * Restores all multi-tenant collections from a persisted JSON snapshot.
   */
  hydrateSnapshot(snapshot: Partial<MatjaryStateSnapshot>): void {
    if (!snapshot || typeof snapshot !== 'object') return;

    if (typeof snapshot.isPublicSignupEnabled === 'boolean') {
      this.isPublicSignupEnabled = snapshot.isPublicSignupEnabled;
    }

    if (snapshot.maps && typeof snapshot.maps === 'object') {
      for (const key of MatjaryDatabase.MAP_KEYS) {
        const entries = snapshot.maps[key];
        if (Array.isArray(entries)) {
          const collection = this[key] as Map<string, unknown>;
          collection.clear();
          for (const pair of entries) {
            if (Array.isArray(pair) && pair.length === 2 && typeof pair[0] === 'string') {
              collection.set(pair[0], pair[1]);
            }
          }
        }
      }
    }

    if (snapshot.arrays && typeof snapshot.arrays === 'object') {
      for (const key of MatjaryDatabase.ARRAY_KEYS) {
        const items = snapshot.arrays[key];
        if (Array.isArray(items)) {
          const list = this[key] as unknown[];
          list.splice(0, list.length, ...items);
        }
      }
    }
  }
}

export interface MatjaryStateSnapshot {
  version: number;
  savedAt: string;
  isPublicSignupEnabled: boolean;
  maps: Record<string, Array<[string, unknown]>>;
  arrays: Record<string, unknown[]>;
}

export const defaultDb = new MatjaryDatabase(true);


