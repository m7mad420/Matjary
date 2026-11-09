"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TelemetryEventSchema = exports.BetaParticipantSchema = exports.BetaFeedbackSchema = exports.DEFAULT_PLANS = exports.StoreTaxSettingsSchema = exports.TrackingPixelsConfigSchema = exports.DiscountCodeSchema = exports.ShippingZoneSchema = exports.EditOrderPreShipmentSchema = exports.CreateManualOrderSchema = exports.CreateOrderCheckoutSchema = exports.CheckoutAddressSchema = exports.ALLOWED_ORDER_TRANSITIONS = exports.FulfilmentStatuses = exports.PaymentStatuses = exports.OrderStatuses = exports.ConnectCustomDomainSchema = exports.NavMenuItemSchema = exports.StorePageSchema = exports.StockAdjustmentSchema = exports.StockAdjustmentReasons = exports.CreateCategorySchema = exports.BulkProductActionSchema = exports.CreateProductSchema = exports.ProductVariantInputSchema = exports.ProductOptionDefinitionSchema = exports.CreateCustomRoleSchema = exports.InviteStaffSchema = exports.SensitivePermissions = exports.PermissionModules = exports.PredefinedRoles = exports.StoreClosureRequestSchema = exports.MaintenanceModeSchema = exports.CreateStoreWizardSchema = exports.SubdomainSchema = exports.ReservedSubdomains = exports.PasswordResetConfirmSchema = exports.PasswordResetRequestSchema = exports.OtpVerificationSchema = exports.LoginSchema = exports.GoogleSignInSchema = exports.SignUpSchema = exports.SignUpMobileSchema = exports.PhoneSchema = exports.egyptianPhoneRegex = void 0;
exports.canTransitionOrderStatus = canTransitionOrderStatus;
const zod_1 = require("zod");
// Egyptian mobile phone regex (010, 011, 012, 015) — Western & Eastern Arabic numerals
exports.egyptianPhoneRegex = /^(?:\+20|0020|20|0)?1[0125]\d{8}$/;
exports.PhoneSchema = zod_1.z
    .string()
    .trim()
    .transform((v) => v.replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660)).replace(/[\s\-().]/g, ''))
    .refine((val) => exports.egyptianPhoneRegex.test(val), {
    message: 'Invalid Egyptian mobile number. Must start with 010, 011, 012, or 015',
});
// ==========================================
// 1. Onboarding & Authentication (FR-ONB-*)
// ==========================================
exports.SignUpMobileSchema = zod_1.z.object({
    name: zod_1.z.string().min(2).max(100),
    phone: exports.PhoneSchema,
    password: zod_1.z.string().min(8).optional(),
});
exports.SignUpSchema = zod_1.z.object({
    name: zod_1.z.string().min(2, 'Name must be at least 2 characters').max(100),
    phone: exports.PhoneSchema,
    email: zod_1.z.string().email('Invalid email address').optional(),
    password: zod_1.z.string().min(8, 'Password must be at least 8 characters'),
});
exports.GoogleSignInSchema = zod_1.z.object({
    idToken: zod_1.z.string().min(10),
    email: zod_1.z.string().email(),
    name: zod_1.z.string().min(2),
    phone: zod_1.z.string().optional().nullable().transform((v) => (v && v.trim() ? v.trim() : undefined)),
});
exports.LoginSchema = zod_1.z.object({
    identifier: zod_1.z.string().trim().min(3), // phone or email
    password: zod_1.z.string().min(1),
    rememberMe: zod_1.z.boolean().default(false),
});
exports.OtpVerificationSchema = zod_1.z.object({
    phone: exports.PhoneSchema,
    otpCode: zod_1.z.string().min(4).max(6),
});
exports.PasswordResetRequestSchema = zod_1.z.object({
    identifier: zod_1.z.string().trim().min(3), // email or phone
});
exports.PasswordResetConfirmSchema = zod_1.z.object({
    identifier: zod_1.z.string().trim().min(3),
    tokenOrOtp: zod_1.z.string().min(4),
    newPassword: zod_1.z.string().min(8),
});
exports.ReservedSubdomains = [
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
exports.SubdomainSchema = zod_1.z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Subdomain must be at least 3 characters')
    .max(40, 'Subdomain cannot exceed 40 characters')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Subdomain can only contain lowercase letters, numbers, and single hyphens')
    .refine((sub) => !exports.ReservedSubdomains.includes(sub), {
    message: 'This subdomain is reserved by the platform',
});
exports.CreateStoreWizardSchema = zod_1.z.object({
    name: zod_1.z.string().min(2).max(100),
    nameAr: zod_1.z.string().max(100).optional(),
    nameEn: zod_1.z.string().max(100).optional(),
    subdomain: exports.SubdomainSchema,
    category: zod_1.z.enum(['fashion', 'beauty', 'grocery', 'electronics', 'handmade', 'other']),
    primaryLanguage: zod_1.z.enum(['ar', 'en']).default('ar'),
    whatsappNumber: exports.PhoneSchema,
    logoUrl: zod_1.z.string().optional(),
    primaryColor: zod_1.z.string().optional(),
    accentColor: zod_1.z.string().optional(),
});
exports.MaintenanceModeSchema = zod_1.z.object({
    enabled: zod_1.z.boolean(),
    password: zod_1.z.string().min(4).max(50).optional(),
    messageAr: zod_1.z.string().max(300).optional(),
    messageEn: zod_1.z.string().max(300).optional(),
});
exports.StoreClosureRequestSchema = zod_1.z.object({
    reason: zod_1.z.string().min(3).max(500),
    confirmSubdomain: zod_1.z.string().min(3),
});
// ==========================================
// 2. Staff Accounts & RBAC (FR-ACC-*)
// ==========================================
exports.PredefinedRoles = [
    'owner',
    'admin',
    'order_manager',
    'inventory_manager',
    'marketing',
    'support_agent',
];
exports.PermissionModules = [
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
];
exports.SensitivePermissions = [
    'billing:view',
    'billing:edit',
    'settings:edit',
    'settings:delete',
    'staff:create',
    'staff:edit',
    'staff:delete',
];
exports.InviteStaffSchema = zod_1.z.object({
    name: zod_1.z.string().min(2).max(100),
    email: zod_1.z.string().email().optional(),
    phone: exports.PhoneSchema.optional(),
    role: zod_1.z.string().min(2).max(50),
    permissions: zod_1.z.array(zod_1.z.string()).default([]),
});
exports.CreateCustomRoleSchema = zod_1.z.object({
    name: zod_1.z.string().min(2).max(50),
    permissions: zod_1.z.array(zod_1.z.string()).min(1),
});
// ==========================================
// 3. Catalog & Inventory (FR-CAT-*, FR-INV-*)
// ==========================================
exports.ProductOptionDefinitionSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(50), // e.g. "Size", "Color"
    values: zod_1.z.array(zod_1.z.string().min(1).max(50)).min(1).max(30),
});
exports.ProductVariantInputSchema = zod_1.z.object({
    sku: zod_1.z.string().min(1).max(50),
    barcode: zod_1.z.string().max(50).optional(),
    pricePiasters: zod_1.z.number().int().nonnegative(),
    compareAtPricePiasters: zod_1.z.number().int().nonnegative().optional(),
    costPricePiasters: zod_1.z.number().int().nonnegative().optional(),
    weightGrams: zod_1.z.number().int().nonnegative().default(500),
    stockQty: zod_1.z.number().int().nonnegative().default(0),
    lowStockThreshold: zod_1.z.number().int().nonnegative().default(5),
    trackInventory: zod_1.z.boolean().default(true),
    allowBackorder: zod_1.z.boolean().default(false),
    imageUrl: zod_1.z.string().optional(),
    options: zod_1.z.record(zod_1.z.string(), zod_1.z.string()).default({}),
});
exports.CreateProductSchema = zod_1.z.object({
    titleAr: zod_1.z.string().min(2).max(200),
    titleEn: zod_1.z.string().max(200).optional(),
    descriptionAr: zod_1.z.string().optional(),
    descriptionEn: zod_1.z.string().optional(),
    slug: zod_1.z.string().min(2).max(150),
    categoryId: zod_1.z.string().optional(),
    tags: zod_1.z.array(zod_1.z.string()).default([]),
    status: zod_1.z.enum(['active', 'draft', 'archived']).default('active'),
    optionDefinitions: zod_1.z.array(exports.ProductOptionDefinitionSchema).max(3).default([]),
    images: zod_1.z
        .array(zod_1.z.object({
        url: zod_1.z.string(),
        altText: zod_1.z.string().max(200).optional(),
    }))
        .max(10)
        .default([]),
    seoTitle: zod_1.z.string().max(120).optional(),
    seoDescription: zod_1.z.string().max(300).optional(),
    variants: zod_1.z.array(exports.ProductVariantInputSchema).min(1),
});
exports.BulkProductActionSchema = zod_1.z.object({
    productIds: zod_1.z.array(zod_1.z.string()).min(1),
    action: zod_1.z.enum([
        'activate',
        'deactivate',
        'delete',
        'change_category',
        'adjust_price_percent',
        'adjust_price_fixed',
        'add_tags',
    ]),
    categoryId: zod_1.z.string().optional(),
    priceAdjustmentValue: zod_1.z.number().optional(),
    tags: zod_1.z.array(zod_1.z.string()).optional(),
});
exports.CreateCategorySchema = zod_1.z.object({
    nameAr: zod_1.z.string().min(2).max(100),
    nameEn: zod_1.z.string().max(100).optional(),
    slug: zod_1.z.string().min(2).max(120),
    parentId: zod_1.z.string().optional(),
    seoTitle: zod_1.z.string().max(120).optional(),
    seoDescription: zod_1.z.string().max(300).optional(),
});
exports.StockAdjustmentReasons = [
    'received',
    'damaged',
    'correction',
    'returned',
    'other',
];
exports.StockAdjustmentSchema = zod_1.z.object({
    variantId: zod_1.z.string(),
    delta: zod_1.z.number().int().refine((n) => n !== 0, 'Delta cannot be zero'),
    reason: zod_1.z.enum(exports.StockAdjustmentReasons),
    notes: zod_1.z.string().max(300).optional(),
});
// ==========================================
// 4. Store Builder & Domains (FR-STB-*)
// ==========================================
exports.StorePageSchema = zod_1.z.object({
    slug: zod_1.z.string().min(2).max(120),
    titleAr: zod_1.z.string().min(2).max(150),
    titleEn: zod_1.z.string().max(150).optional(),
    contentAr: zod_1.z.string(),
    contentEn: zod_1.z.string().optional(),
    published: zod_1.z.boolean().default(true),
});
exports.NavMenuItemSchema = zod_1.z.object({
    labelAr: zod_1.z.string().min(1).max(60),
    labelEn: zod_1.z.string().max(60).optional(),
    url: zod_1.z.string().min(1),
    children: zod_1.z
        .array(zod_1.z.object({
        labelAr: zod_1.z.string().min(1).max(60),
        labelEn: zod_1.z.string().max(60).optional(),
        url: zod_1.z.string().min(1),
    }))
        .max(10)
        .optional(),
});
exports.ConnectCustomDomainSchema = zod_1.z.object({
    hostname: zod_1.z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/, 'Invalid domain hostname'),
});
// ==========================================
// 5. Checkout, Payments & Orders (FR-PAY-*, FR-ORD-*)
// ==========================================
exports.OrderStatuses = [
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
];
exports.PaymentStatuses = [
    'pending',
    'awaiting_manual_verification',
    'paid',
    'partially_paid',
    'failed',
    'refunded',
    'partially_refunded',
    'cod_pending',
    'cod_collected',
];
exports.FulfilmentStatuses = [
    'unfulfilled',
    'partially_fulfilled',
    'fulfilled',
    'returned',
];
/**
 * Valid Order Lifecycle State Machine Transitions per SRS Section 7.3 (ADR-006).
 */
exports.ALLOWED_ORDER_TRANSITIONS = {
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
function canTransitionOrderStatus(from, to) {
    return exports.ALLOWED_ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}
exports.CheckoutAddressSchema = zod_1.z.object({
    fullName: zod_1.z.string().min(2).max(100),
    phone: exports.PhoneSchema,
    email: zod_1.z.string().email().optional(),
    governorateId: zod_1.z.string().min(2),
    cityId: zod_1.z.string().min(2),
    streetAddress: zod_1.z.string().min(4).max(300),
    building: zod_1.z.string().max(50).optional(),
    floor: zod_1.z.string().max(20).optional(),
    apartment: zod_1.z.string().max(20).optional(),
    landmark: zod_1.z.string().max(150).optional(),
});
exports.CreateOrderCheckoutSchema = zod_1.z.object({
    address: exports.CheckoutAddressSchema,
    paymentMethod: zod_1.z.enum(['cod', 'card', 'wallet', 'fawry', 'instapay_manual']),
    shippingMethod: zod_1.z.enum(['courier', 'self_delivery', 'pickup']).default('courier'),
    discountCode: zod_1.z.string().trim().max(40).optional(),
    instapayReceiptUrl: zod_1.z.string().url().optional(),
    notes: zod_1.z.string().max(500).optional(),
    language: zod_1.z.enum(['ar', 'en']).default('ar'),
    whatsappConsent: zod_1.z.boolean().default(true),
    captchaToken: zod_1.z.string().optional(),
    items: zod_1.z
        .array(zod_1.z.object({
        variantId: zod_1.z.string().min(1),
        quantity: zod_1.z.number().int().positive(),
    }))
        .min(1),
});
exports.CreateManualOrderSchema = exports.CreateOrderCheckoutSchema.extend({
    source: zod_1.z.enum(['whatsapp', 'instagram', 'facebook', 'phone', 'manual']).default('whatsapp'),
});
exports.EditOrderPreShipmentSchema = zod_1.z.object({
    items: zod_1.z
        .array(zod_1.z.object({
        variantId: zod_1.z.string().min(1),
        quantity: zod_1.z.number().int().positive(),
    }))
        .min(1)
        .optional(),
    shippingPiasters: zod_1.z.number().int().nonnegative().optional(),
    discountPiasters: zod_1.z.number().int().nonnegative().optional(),
    address: exports.CheckoutAddressSchema.optional(),
    notes: zod_1.z.string().max(500).optional(),
});
// ==========================================
// 6. Shipping, Marketing, WhatsApp & Billing
// ==========================================
exports.ShippingZoneSchema = zod_1.z.object({
    nameAr: zod_1.z.string().min(2).max(100),
    nameEn: zod_1.z.string().max(100).optional(),
    governorateIds: zod_1.z.array(zod_1.z.string()).min(1),
    flatRatePiasters: zod_1.z.number().int().nonnegative(),
    freeShippingAbovePiasters: zod_1.z.number().int().positive().optional(),
    extraKgRatePiasters: zod_1.z.number().int().nonnegative().default(0),
    perItemSurchargePiasters: zod_1.z.number().int().nonnegative().default(0),
    estimatedDeliveryAr: zod_1.z.string().default('١-٣ أيام عمل'),
    estimatedDeliveryEn: zod_1.z.string().default('1-3 business days'),
    codAvailable: zod_1.z.boolean().default(true),
});
exports.DiscountCodeSchema = zod_1.z.object({
    code: zod_1.z.string().trim().toUpperCase().min(3).max(30),
    type: zod_1.z.enum(['percentage', 'fixed_amount', 'free_shipping']),
    value: zod_1.z.number().int().nonnegative(), // pct (1-100) or piasters
    minOrderPiasters: zod_1.z.number().int().nonnegative().default(0),
    applicableProductIds: zod_1.z.array(zod_1.z.string()).default([]),
    applicableCategoryIds: zod_1.z.array(zod_1.z.string()).default([]),
    maxTotalUses: zod_1.z.number().int().positive().optional(),
    maxUsesPerCustomer: zod_1.z.number().int().positive().default(1),
    startsAt: zod_1.z.string().optional(),
    expiresAt: zod_1.z.string().optional(),
    active: zod_1.z.boolean().default(true),
});
exports.TrackingPixelsConfigSchema = zod_1.z.object({
    metaPixelId: zod_1.z.string().max(50).optional(),
    metaCapiAccessToken: zod_1.z.string().max(255).optional(),
    ga4MeasurementId: zod_1.z.string().max(50).optional(),
    googleAdsId: zod_1.z.string().max(50).optional(),
    tiktokPixelId: zod_1.z.string().max(50).optional(),
    snapchatPixelId: zod_1.z.string().max(50).optional(),
});
exports.StoreTaxSettingsSchema = zod_1.z.object({
    taxEnabled: zod_1.z.boolean().default(true),
    vatRatePercent: zod_1.z.number().min(0).max(100).default(14),
    pricesIncludeVat: zod_1.z.boolean().default(true),
    taxRegistrationNumber: zod_1.z.string().max(50).optional(),
});
/**
 * Finalized Phase 1 Subscription Plans (closes SRS OI-4 & OI-6: bundled quota + pass-through metering).
 */
exports.DEFAULT_PLANS = [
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
// ==========================================
// 12. Beta Program & In-App Feedback (Phase 1b)
// ==========================================
exports.BetaFeedbackSchema = zod_1.z.object({
    category: zod_1.z.enum(['bug', 'feature_request', 'ux_issue', 'payment_shipping', 'general']),
    rating: zod_1.z.number().int().min(1).max(5),
    message: zod_1.z.string().trim().min(3, 'Feedback message must be at least 3 characters').max(2000),
    screen: zod_1.z.string().max(100).optional(),
    viewport: zod_1.z.string().max(50).optional(),
    userAgent: zod_1.z.string().max(300).optional(),
});
exports.BetaParticipantSchema = zod_1.z.object({
    storeName: zod_1.z.string().min(2).max(100),
    subdomain: zod_1.z.string().min(3).max(63),
    ownerName: zod_1.z.string().min(2).max(100),
    ownerPhone: exports.PhoneSchema,
    governorate: zod_1.z.string().min(2),
    category: zod_1.z.string().min(2),
    wave: zod_1.z.union([zod_1.z.literal(1), zod_1.z.literal(2), zod_1.z.literal(3)]).default(1),
    signedBetaTerms: zod_1.z.boolean().default(true),
});
exports.TelemetryEventSchema = zod_1.z.object({
    event: zod_1.z.string().min(2).max(100),
    category: zod_1.z.enum(['funnel', 'activation', 'retention', 'system']),
    properties: zod_1.z.record(zod_1.z.unknown()).default({}),
    timestamp: zod_1.z.string().optional(),
});
//# sourceMappingURL=index.js.map