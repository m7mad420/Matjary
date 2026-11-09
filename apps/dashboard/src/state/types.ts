import type {
  OrderStatus,
  PaymentStatus,
  PlanDefinition,
  StockAdjustmentReasons,
} from '@matjary/schemas';
import type { StoreBrandingConfig, ThemeSection } from '@matjary/themes';
import type { SupportedLocale } from '@matjary/i18n';

export type DashboardSection =
  | 'home'
  | 'orders'
  | 'products'
  | 'inventory'
  | 'customers'
  | 'shipping'
  | 'whatsapp'
  | 'marketing'
  | 'analytics'
  | 'storefront'
  | 'staff'
  | 'settings'
  | 'billing'
  | 'auth_wizard';

export type OrderSource =
  | 'storefront'
  | 'whatsapp'
  | 'instagram'
  | 'facebook'
  | 'phone'
  | 'manual';

export type PaymentMethodType = 'cod' | 'card' | 'wallet' | 'fawry' | 'instapay_manual';

export interface ProductVariant {
  id: string;
  sku: string;
  barcode?: string;
  options: Record<string, string>;
  pricePiasters: number;
  compareAtPricePiasters?: number;
  costPricePiasters?: number;
  weightGrams: number;
  stockQty: number;
  lowStockThreshold: number;
  trackInventory: boolean;
  allowBackorder: boolean;
}

export interface ProductOptionDef {
  name: string;
  values: string[];
}

export interface DashboardProduct {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  slug: string;
  categoryId: string;
  tags: string[];
  status: 'active' | 'draft' | 'archived';
  images: Array<{ url: string; altText: string }>;
  optionDefinitions: ProductOptionDef[];
  variants: ProductVariant[];
  seoTitle: string;
  seoDescription: string;
  updatedAt: string;
}

export interface DashboardCategory {
  id: string;
  nameAr: string;
  nameEn: string;
  slug: string;
  parentId?: string;
  level: 1 | 2 | 3;
}

export interface StockMovementRecord {
  id: string;
  variantId: string;
  productTitleAr: string;
  productTitleEn: string;
  sku: string;
  delta: number;
  beforeQty: number;
  afterQty: number;
  reason: (typeof StockAdjustmentReasons)[number] | 'order_placed' | 'order_restocked';
  notes: string;
  actor: string;
  createdAt: string;
}

export interface OrderLineItem {
  variantId: string;
  productId: string;
  titleAr: string;
  titleEn: string;
  variantLabel: string;
  sku: string;
  quantity: number;
  unitPricePiasters: number;
  weightGrams: number;
}

export interface OrderTimelineEvent {
  id: string;
  timestamp: string;
  actor: string;
  titleAr: string;
  titleEn: string;
  detail?: string;
}

export interface DashboardOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  source: OrderSource;
  status: OrderStatus;
  paymentMethod: PaymentMethodType;
  paymentStatus: PaymentStatus;
  customerName: string;
  customerPhone: string; // E.164 +201...
  customerEmail?: string;
  governorateId: string;
  cityId: string;
  streetAddress: string;
  landmark?: string;
  items: OrderLineItem[];
  subtotalPiasters: number;
  shippingPiasters: number;
  discountPiasters: number;
  discountCode?: string;
  vatPiasters: number;
  totalPiasters: number;
  notes?: string;
  bostaAwb?: string;
  bostaCourierState?: string;
  instapaySenderHandle?: string;
  instapayReference?: string;
  cancellationReason?: string;
  timeline: OrderTimelineEvent[];
}

export interface DashboardCustomer {
  id: string;
  phoneE164: string;
  fullName: string;
  email?: string;
  governorateId: string;
  cityId: string;
  tags: string[];
  notes: string;
  whatsappConsent: boolean;
  whatsappConsentAt?: string;
  codBlocked: boolean;
  codBlockReason?: string;
  anonymized?: boolean;
  createdAt: string;
}

export interface ShippingZoneRule {
  id: string;
  nameAr: string;
  nameEn: string;
  governorateIds: string[];
  flatRatePiasters: number;
  freeShippingAbovePiasters?: number;
  extraKgRatePiasters: number;
  perItemSurchargePiasters: number;
  estimatedDeliveryAr: string;
  estimatedDeliveryEn: string;
  codAvailable: boolean;
}

export interface WhatsAppTemplateItem {
  key:
    | 'order_placed'
    | 'cod_confirmation'
    | 'order_shipped'
    | 'out_for_delivery'
    | 'order_delivered'
    | 'order_cancelled';
  nameAr: string;
  nameEn: string;
  bodyAr: string;
  bodyEn: string;
  metaStatus: 'APPROVED' | 'PENDING';
  enabled: boolean;
}

export interface WhatsAppOptOutEntry {
  id: string;
  phoneE164: string;
  customerName: string;
  keyword: string;
  timestamp: string;
}

export interface DiscountCodeItem {
  id: string;
  code: string;
  type: 'percentage' | 'fixed_amount' | 'free_shipping';
  value: number; // pct or piasters
  minOrderPiasters: number;
  maxTotalUses?: number;
  maxUsesPerCustomer: number;
  usedCount: number;
  expiresAt: string;
  active: boolean;
}

export interface StoreStaticPage {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  contentAr: string;
  contentEn: string;
  published: boolean;
  isLegalTemplate?: boolean;
}

export interface NavMenuItem {
  id: string;
  labelAr: string;
  labelEn: string;
  url: string;
  children: Array<{ id: string; labelAr: string; labelEn: string; url: string }>;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  active: boolean;
  lastActiveAt: string;
  permissions: string[];
}

export interface CustomRoleItem {
  id: string;
  name: string;
  permissions: string[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  actionAr: string;
  actionEn: string;
  module: string;
  ip: string;
}

export interface SubscriptionInvoice {
  id: string;
  invoiceNumber: string;
  issuedAt: string;
  planCode: PlanDefinition['code'];
  billingCycle: 'monthly' | 'annual';
  netPiasters: number;
  vatPiasters: number;
  grossPiasters: number;
  paymentMethod: string;
  status: 'paid' | 'grace_retry';
}

export interface AppNotification {
  id: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  createdAt: string;
  read: boolean;
  targetSection: DashboardSection;
}

export interface StoreSettingsState {
  storeNameAr: string;
  storeNameEn: string;
  subdomain: string;
  customDomain: string;
  customDomainDnsVerified: boolean;
  customDomainSslActive: boolean;
  category: 'fashion' | 'beauty' | 'grocery' | 'electronics' | 'handmade' | 'other';
  primaryLanguage: SupportedLocale;
  enabledLanguages: SupportedLocale[];
  supportPhone: string;
  supportEmail: string;
  maintenanceEnabled: boolean;
  maintenancePassword: string;
  maintenanceMessageAr: string;
  maintenanceMessageEn: string;
  taxEnabled: boolean;
  vatRatePercent: number;
  pricesIncludeVat: boolean;
  taxRegistrationNumber: string;
  paymobConnected: boolean;
  paymobApiKey: string;
  paymobCardIntegrationId: string;
  paymobWalletIntegrationId: string;
  paymobFawryIntegrationId: string;
  codEnabled: boolean;
  codFeePiasters: number;
  instapayEnabled: boolean;
  instapayAddress: string;
  instapayPhone?: string;
  instapayName?: string;
  instapayInstructionsAr?: string;
  instapayInstructionsEn?: string;
  instapayRequireReceipt?: boolean;
  walletTransferEnabled?: boolean;
  walletProvider?: 'vodafone_cash' | 'orange_cash' | 'etisalat_cash' | 'we_pay' | 'smart_wallet';
  walletPhoneNumber?: string;
  walletHolderName?: string;
  walletInstructionsAr?: string;
  walletInstructionsEn?: string;
  walletRequireReceipt?: boolean;
  bankTransferEnabled?: boolean;
  bankName?: string;
  bankAccountHolder?: string;
  bankAccountNumber?: string;
  bankIban?: string;
  bankSwiftCode?: string;
  bankInstructionsAr?: string;
  bankInstructionsEn?: string;
  payoutMethod?: 'bank_account' | 'instapay' | 'mobile_wallet';
  payoutFrequency?: 'daily' | 'weekly' | 'monthly';
  payoutBankName?: string;
  payoutBankAccountHolder?: string;
  payoutBankAccountNumber?: string;
  payoutBankIban?: string;
  payoutBankSwiftCode?: string;
  payoutInstapayAddress?: string;
  payoutInstapayPhone?: string;
  payoutInstapayName?: string;
  payoutWalletProvider?: 'vodafone_cash' | 'orange_cash' | 'etisalat_cash' | 'we_pay' | 'smart_wallet';
  payoutWalletPhone?: string;
  payoutWalletHolderName?: string;
  selfDeliveryEnabled: boolean;
  storePickupEnabled: boolean;
  pickupAddressAr: string;
  pickupAddressEn: string;
  bostaConnected: boolean;
  bostaApiKey: string;
  bostaBusinessId: string;
  whatsappClickToChatPhone: string;
  whatsappFloatingWidget: boolean;
  wabaConnected: boolean;
  wabaDisplayName: string;
  wabaDisplayNameStatus: 'APPROVED' | 'PENDING_REVIEW';
  codTimeoutHours: number;
  codTimeoutAction: 'keep_pending' | 'auto_cancel';
  whatsappSentThisMonth: number;
  whatsappOverageWalletPiasters: number;
  activeThemeId: string;
  branding: StoreBrandingConfig;
  themeSections: ThemeSection[];
  currentPlanCode: PlanDefinition['code'];
  billingCycle: 'monthly' | 'annual';
  daysRemainingInCycle: number;
  scheduledDowngradePlan?: PlanDefinition['code'];
  inGracePeriod: boolean;
  storeClosedAt?: string;
}
