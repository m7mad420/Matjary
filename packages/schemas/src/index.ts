import { z } from 'zod';

// Egyptian mobile phone regex (010, 011, 012, 015) — Western & Eastern Arabic numerals
export const egyptianPhoneRegex = /^(?:\+20|0020|20|0)?1[0125]\d{8}$/;

export const PhoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660)).replace(/[\s\-().]/g, ''))
  .refine((val) => egyptianPhoneRegex.test(val), {
    message: 'Invalid Egyptian mobile number. Must start with 010, 011, 012, or 015',
  });

// ==========================================
// 1. Onboarding & Authentication (FR-ONB-*)
// ==========================================
export const SignUpMobileSchema = z.object({
  name: z.string().min(2).max(100),
  phone: PhoneSchema,
  password: z.string().min(8).optional(),
});

export const SignUpSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  phone: PhoneSchema,
  email: z.string().email('Invalid email address').optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const GoogleSignInSchema = z.object({
  idToken: z.string().min(10),
  email: z.string().email(),
  name: z.string().min(2),
  phone: z.string().optional().nullable().transform((v) => (v && v.trim() ? v.trim() : undefined)),
});

export const LoginSchema = z.object({
  identifier: z.string().trim().min(3), // phone or email
  password: z.string().min(1),
  rememberMe: z.boolean().default(false),
});

export const OtpVerificationSchema = z.object({
  phone: PhoneSchema,
  otpCode: z.string().min(4).max(6),
});

export const PasswordResetRequestSchema = z.object({
  identifier: z.string().trim().min(3), // email or phone
});

export const PasswordResetConfirmSchema = z.object({
  identifier: z.string().trim().min(3),
  tokenOrOtp: z.string().min(4),
  newPassword: z.string().min(8),
});

export const ReservedSubdomains = [
  'admin',
  'api',
  'app',
  'auth',
  'billing',
  'blog',
  'cdn',
  'checkout',
  'dashboard',
  'docs',
  'help',
  'mail',
  'matjary',
  'media',
  'pay',
  'portal',
  'root',
  'staging',
  'status',
  'store',
  'support',
  'webhooks',
  'www',
];

export const SubdomainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Subdomain must be at least 3 characters')
  .max(40, 'Subdomain cannot exceed 40 characters')
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'Subdomain can only contain lowercase letters, numbers, and single hyphens',
  )
  .refine((sub) => !ReservedSubdomains.includes(sub), {
    message: 'This subdomain is reserved by the platform',
  });

export const CreateStoreWizardSchema = z.object({
  name: z.string().min(2).max(100),
  nameAr: z.string().max(100).optional(),
  nameEn: z.string().max(100).optional(),
  subdomain: SubdomainSchema,
  category: z.enum(['fashion', 'beauty', 'grocery', 'electronics', 'handmade', 'other']),
  primaryLanguage: z.enum(['ar', 'en']).default('ar'),
  whatsappNumber: PhoneSchema,
  logoUrl: z.string().optional(),
  primaryColor: z.string().optional(),
  accentColor: z.string().optional(),
});

export const MaintenanceModeSchema = z.object({
  enabled: z.boolean(),
  password: z.string().min(4).max(50).optional(),
  messageAr: z.string().max(300).optional(),
  messageEn: z.string().max(300).optional(),
});

export const StoreClosureRequestSchema = z.object({
  reason: z.string().min(3).max(500),
  confirmSubdomain: z.string().min(3),
});

// ==========================================
// 2. Staff Accounts & RBAC (FR-ACC-*)
// ==========================================
export const PredefinedRoles = [
  'owner',
  'admin',
  'order_manager',
  'inventory_manager',
  'marketing',
  'support_agent',
] as const;

export type PredefinedRole = (typeof PredefinedRoles)[number];

export const PermissionModules = [
  'products',
  'inventory',
  'orders',
  'customers',
  'shipping',
  'whatsapp',
  'marketing',
  'analytics',
  'storefront',
  'settings',
  'staff',
  'billing',
] as const;

export type PermissionModule = (typeof PermissionModules)[number];
export type PermissionAction = 'view' | 'create' | 'edit' | 'delete';
export type PermissionKey = `${PermissionModule}:${PermissionAction}`;

export const SensitivePermissions: PermissionKey[] = [
  'billing:view',
  'billing:edit',
  'settings:edit',
  'settings:delete',
  'staff:create',
  'staff:edit',
  'staff:delete',
];

export const InviteStaffSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().optional(),
  phone: PhoneSchema.optional(),
  role: z.string().min(2).max(50),
  permissions: z.array(z.string()).default([]),
});

export const CreateCustomRoleSchema = z.object({
  name: z.string().min(2).max(50),
  permissions: z.array(z.string()).min(1),
});

// ==========================================
// 3. Catalog & Inventory (FR-CAT-*, FR-INV-*)
// ==========================================
export const ProductOptionDefinitionSchema = z.object({
  name: z.string().min(1).max(50), // e.g. "Size", "Color"
  values: z.array(z.string().min(1).max(50)).min(1).max(30),
});

export const ProductVariantInputSchema = z.object({
  sku: z.string().min(1).max(50),
  barcode: z.string().max(50).optional(),
  pricePiasters: z.number().int().nonnegative(),
  compareAtPricePiasters: z.number().int().nonnegative().optional(),
  costPricePiasters: z.number().int().nonnegative().optional(),
  weightGrams: z.number().int().nonnegative().default(500),
  stockQty: z.number().int().nonnegative().default(0),
  lowStockThreshold: z.number().int().nonnegative().default(5),
  trackInventory: z.boolean().default(true),
  allowBackorder: z.boolean().default(false),
  imageUrl: z.string().optional(),
  options: z.record(z.string(), z.string()).default({}),
});

export const CreateProductSchema = z.object({
  titleAr: z.string().min(2).max(200),
  titleEn: z.string().max(200).optional(),
  descriptionAr: z.string().optional(),
  descriptionEn: z.string().optional(),
  slug: z.string().min(2).max(150),
  categoryId: z.string().optional(),
  tags: z.array(z.string()).default([]),
  status: z.enum(['active', 'draft', 'archived']).default('active'),
  optionDefinitions: z.array(ProductOptionDefinitionSchema).max(3).default([]),
  images: z
    .array(
      z.object({
        url: z.string(),
        altText: z.string().max(200).optional(),
      }),
    )
    .max(10)
    .default([]),
  seoTitle: z.string().max(120).optional(),
  seoDescription: z.string().max(300).optional(),
  variants: z.array(ProductVariantInputSchema).min(1),
});

export const BulkProductActionSchema = z.object({
  productIds: z.array(z.string()).min(1),
  action: z.enum([
    'activate',
    'deactivate',
    'delete',
    'change_category',
    'adjust_price_percent',
    'adjust_price_fixed',
    'add_tags',
  ]),
  categoryId: z.string().optional(),
  priceAdjustmentValue: z.number().optional(),
  tags: z.array(z.string()).optional(),
});

export const CreateCategorySchema = z.object({
  nameAr: z.string().min(2).max(100),
  nameEn: z.string().max(100).optional(),
  slug: z.string().min(2).max(120),
  parentId: z.string().optional(),
  seoTitle: z.string().max(120).optional(),
  seoDescription: z.string().max(300).optional(),
});

export const StockAdjustmentReasons = [
  'received',
  'damaged',
  'correction',
  'returned',
  'other',
] as const;

export const StockAdjustmentSchema = z.object({
  variantId: z.string(),
  delta: z.number().int().refine((n) => n !== 0, 'Delta cannot be zero'),
  reason: z.enum(StockAdjustmentReasons),
  notes: z.string().max(300).optional(),
});

// ==========================================
// 4. Store Builder & Domains (FR-STB-*)
// ==========================================
export const StorePageSchema = z.object({
  slug: z.string().min(2).max(120),
  titleAr: z.string().min(2).max(150),
  titleEn: z.string().max(150).optional(),
  contentAr: z.string(),
  contentEn: z.string().optional(),
  published: z.boolean().default(true),
});

export const NavMenuItemSchema: z.ZodType<{
  labelAr: string;
  labelEn?: string;
  url: string;
  children?: Array<{ labelAr: string; labelEn?: string; url: string }>;
}> = z.object({
  labelAr: z.string().min(1).max(60),
  labelEn: z.string().max(60).optional(),
  url: z.string().min(1),
  children: z
    .array(
      z.object({
        labelAr: z.string().min(1).max(60),
        labelEn: z.string().max(60).optional(),
        url: z.string().min(1),
      }),
    )
    .max(10)
    .optional(),
});

export const ConnectCustomDomainSchema = z.object({
  hostname: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/, 'Invalid domain hostname'),
});

// ==========================================
// 5. Checkout, Payments & Orders (FR-PAY-*, FR-ORD-*)
// ==========================================
export const OrderStatuses = [
  'pending_payment',
  'pending_confirmation',
  'new',
  'confirmed',
  'processing',
  'ready_to_ship',
  'shipped',
  'out_for_delivery',
  'delivered',
  'failed_attempt',
  'returned_to_sender',
  'return_requested',
  'returned',
  'refunded',
  'completed',
  'cancelled',
] as const;

export type OrderStatus = (typeof OrderStatuses)[number];

export const PaymentStatuses = [
  'pending',
  'awaiting_manual_verification',
  'paid',
  'partially_paid',
  'failed',
  'refunded',
  'partially_refunded',
  'cod_pending',
  'cod_collected',
] as const;

export type PaymentStatus = (typeof PaymentStatuses)[number];

export const FulfilmentStatuses = [
  'unfulfilled',
  'partially_fulfilled',
  'fulfilled',
  'returned',
] as const;

export type FulfilmentStatus = (typeof FulfilmentStatuses)[number];

/**
 * Valid Order Lifecycle State Machine Transitions per SRS Section 7.3 (ADR-006).
 */
export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ['new', 'confirmed', 'cancelled'],
  pending_confirmation: ['confirmed', 'cancelled'],
  new: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'ready_to_ship', 'shipped', 'cancelled'],
  processing: ['ready_to_ship', 'shipped', 'cancelled'],
  ready_to_ship: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered', 'failed_attempt', 'returned_to_sender'],
  out_for_delivery: ['delivered', 'failed_attempt', 'returned_to_sender'],
  failed_attempt: ['out_for_delivery', 'delivered', 'returned_to_sender'],
  delivered: ['return_requested', 'completed'],
  return_requested: ['returned', 'completed'],
  returned: ['refunded'],
  returned_to_sender: [],
  refunded: [],
  completed: [],
  cancelled: [],
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export const CheckoutAddressSchema = z.object({
  fullName: z.string().min(2).max(100),
  phone: PhoneSchema,
  email: z.string().email().optional(),
  governorateId: z.string().min(2),
  cityId: z.string().min(2),
  streetAddress: z.string().min(4).max(300),
  building: z.string().max(50).optional(),
  floor: z.string().max(20).optional(),
  apartment: z.string().max(20).optional(),
  landmark: z.string().max(150).optional(),
});

export const CreateOrderCheckoutSchema = z.object({
  address: CheckoutAddressSchema,
  paymentMethod: z.enum(['cod', 'card', 'wallet', 'fawry', 'instapay_manual']),
  shippingMethod: z.enum(['courier', 'self_delivery', 'pickup']).default('courier'),
  discountCode: z.string().trim().max(40).optional(),
  instapayReceiptUrl: z.string().url().optional(),
  notes: z.string().max(500).optional(),
  language: z.enum(['ar', 'en']).default('ar'),
  whatsappConsent: z.boolean().default(true),
  captchaToken: z.string().optional(),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().positive(),
      }),
    )
    .min(1),
});

export const CreateManualOrderSchema = CreateOrderCheckoutSchema.extend({
  source: z.enum(['whatsapp', 'instagram', 'facebook', 'phone', 'manual']).default('whatsapp'),
});

export const EditOrderPreShipmentSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().positive(),
      }),
    )
    .min(1)
    .optional(),
  shippingPiasters: z.number().int().nonnegative().optional(),
  discountPiasters: z.number().int().nonnegative().optional(),
  address: CheckoutAddressSchema.optional(),
  notes: z.string().max(500).optional(),
});

// ==========================================
// 6. Shipping, Marketing, WhatsApp & Billing
// ==========================================
export const ShippingZoneSchema = z.object({
  nameAr: z.string().min(2).max(100),
  nameEn: z.string().max(100).optional(),
  governorateIds: z.array(z.string()).min(1),
  flatRatePiasters: z.number().int().nonnegative(),
  freeShippingAbovePiasters: z.number().int().positive().optional(),
  extraKgRatePiasters: z.number().int().nonnegative().default(0),
  perItemSurchargePiasters: z.number().int().nonnegative().default(0),
  estimatedDeliveryAr: z.string().default('١-٣ أيام عمل'),
  estimatedDeliveryEn: z.string().default('1-3 business days'),
  codAvailable: z.boolean().default(true),
});

export const DiscountCodeSchema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(30),
  type: z.enum(['percentage', 'fixed_amount', 'free_shipping']),
  value: z.number().int().nonnegative(), // pct (1-100) or piasters
  minOrderPiasters: z.number().int().nonnegative().default(0),
  applicableProductIds: z.array(z.string()).default([]),
  applicableCategoryIds: z.array(z.string()).default([]),
  maxTotalUses: z.number().int().positive().optional(),
  maxUsesPerCustomer: z.number().int().positive().default(1),
  startsAt: z.string().optional(),
  expiresAt: z.string().optional(),
  active: z.boolean().default(true),
});

export const TrackingPixelsConfigSchema = z.object({
  metaPixelId: z.string().max(50).optional(),
  metaCapiAccessToken: z.string().max(255).optional(),
  ga4MeasurementId: z.string().max(50).optional(),
  googleAdsId: z.string().max(50).optional(),
  tiktokPixelId: z.string().max(50).optional(),
  snapchatPixelId: z.string().max(50).optional(),
});

export const StoreTaxSettingsSchema = z.object({
  taxEnabled: z.boolean().default(true),
  vatRatePercent: z.number().min(0).max(100).default(14),
  pricesIncludeVat: z.boolean().default(true),
  taxRegistrationNumber: z.string().max(50).optional(),
});

export interface PlanDefinition {
  code: 'free_trial' | 'starter' | 'growth' | 'pro';
  nameAr: string;
  nameEn: string;
  monthlyPricePiasters: number;
  annualPricePiasters: number; // 10x monthly (2 months free)
  limits: {
    maxProducts: number;
    maxStaff: number;
    maxOrdersPerMonth: number;
    whatsappIncludedQuota: number;
  };
  features: {
    customDomain: boolean;
    onlinePayments: boolean;
    courierIntegrations: number; // 0, 1, or 999
    whatsappAutomation: boolean;
    advancedAnalytics: boolean;
    removeBranding: boolean;
  };
}

/**
 * Finalized Phase 1 Subscription Plans (closes SRS OI-4 & OI-6: bundled quota + pass-through metering).
 */
export const DEFAULT_PLANS: PlanDefinition[] = [
  {
    code: 'free_trial',
    nameAr: 'فترة تجريبية مجانية (١٤ يوماً)',
    nameEn: 'Free Trial (14 Days)',
    monthlyPricePiasters: 0,
    annualPricePiasters: 0,
    limits: { maxProducts: 25, maxStaff: 1, maxOrdersPerMonth: 50, whatsappIncludedQuota: 25 },
    features: {
      customDomain: false,
      onlinePayments: false,
      courierIntegrations: 0,
      whatsappAutomation: true,
      advancedAnalytics: false,
      removeBranding: false,
    },
  },
  {
    code: 'starter',
    nameAr: 'باقة البداية (Starter)',
    nameEn: 'Starter',
    monthlyPricePiasters: 29900, // 299 EGP
    annualPricePiasters: 299000, // 2,990 EGP (2 months free)
    limits: { maxProducts: 100, maxStaff: 2, maxOrdersPerMonth: 999999, whatsappIncludedQuota: 100 },
    features: {
      customDomain: true,
      onlinePayments: true,
      courierIntegrations: 1,
      whatsappAutomation: false,
      advancedAnalytics: false,
      removeBranding: false,
    },
  },
  {
    code: 'growth',
    nameAr: 'باقة النمو (Growth)',
    nameEn: 'Growth',
    monthlyPricePiasters: 69900, // 699 EGP
    annualPricePiasters: 699000, // 6,990 EGP
    limits: { maxProducts: 1000, maxStaff: 5, maxOrdersPerMonth: 999999, whatsappIncludedQuota: 500 },
    features: {
      customDomain: true,
      onlinePayments: true,
      courierIntegrations: 999,
      whatsappAutomation: true,
      advancedAnalytics: true,
      removeBranding: true,
    },
  },
  {
    code: 'pro',
    nameAr: 'باقة الاحتراف (Pro)',
    nameEn: 'Pro',
    monthlyPricePiasters: 149900, // 1,499 EGP
    annualPricePiasters: 1499000, // 14,990 EGP
    limits: { maxProducts: 50000, maxStaff: 15, maxOrdersPerMonth: 999999, whatsappIncludedQuota: 2000 },
    features: {
      customDomain: true,
      onlinePayments: true,
      courierIntegrations: 999,
      whatsappAutomation: true,
      advancedAnalytics: true,
      removeBranding: true,
    },
  },
];

export type SignUpInput = z.infer<typeof SignUpSchema>;
export type CreateStoreWizardInput = z.infer<typeof CreateStoreWizardSchema>;
export type CreateProductInput = z.infer<typeof CreateProductSchema>;
export type CreateOrderCheckoutInput = z.infer<typeof CreateOrderCheckoutSchema>;

// ==========================================
// 12. Beta Program & In-App Feedback (Phase 1b)
// ==========================================
export const BetaFeedbackSchema = z.object({
  category: z.enum(['bug', 'feature_request', 'ux_issue', 'payment_shipping', 'general']),
  rating: z.number().int().min(1).max(5),
  message: z.string().trim().min(3, 'Feedback message must be at least 3 characters').max(2000),
  screen: z.string().max(100).optional(),
  viewport: z.string().max(50).optional(),
  userAgent: z.string().max(300).optional(),
});

export const BetaParticipantSchema = z.object({
  storeName: z.string().min(2).max(100),
  subdomain: z.string().min(3).max(63),
  ownerName: z.string().min(2).max(100),
  ownerPhone: PhoneSchema,
  governorate: z.string().min(2),
  category: z.string().min(2),
  wave: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
  signedBetaTerms: z.boolean().default(true),
});

export const TelemetryEventSchema = z.object({
  event: z.string().min(2).max(100),
  category: z.enum(['funnel', 'activation', 'retention', 'system']),
  properties: z.record(z.unknown()).default({}),
  timestamp: z.string().optional(),
});

export type BetaFeedbackInput = z.infer<typeof BetaFeedbackSchema>;
export type BetaParticipantInput = z.infer<typeof BetaParticipantSchema>;
export type TelemetryEventInput = z.infer<typeof TelemetryEventSchema>;

