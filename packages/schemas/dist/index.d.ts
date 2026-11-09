import { z } from 'zod';
export declare const egyptianPhoneRegex: RegExp;
export declare const PhoneSchema: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
export declare const SignUpMobileSchema: z.ZodObject<{
    name: z.ZodString;
    phone: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
    password: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    phone: string;
    password?: string | undefined;
}, {
    name: string;
    phone: string;
    password?: string | undefined;
}>;
export declare const SignUpSchema: z.ZodObject<{
    name: z.ZodString;
    phone: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
    email: z.ZodOptional<z.ZodString>;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    name: string;
    phone: string;
    password: string;
    email?: string | undefined;
}, {
    name: string;
    phone: string;
    password: string;
    email?: string | undefined;
}>;
export declare const GoogleSignInSchema: z.ZodObject<{
    idToken: z.ZodString;
    email: z.ZodString;
    name: z.ZodString;
    phone: z.ZodEffects<z.ZodNullable<z.ZodOptional<z.ZodString>>, string | undefined, string | null | undefined>;
}, "strip", z.ZodTypeAny, {
    name: string;
    email: string;
    idToken: string;
    phone?: string | undefined;
}, {
    name: string;
    email: string;
    idToken: string;
    phone?: string | null | undefined;
}>;
export declare const LoginSchema: z.ZodObject<{
    identifier: z.ZodString;
    password: z.ZodString;
    rememberMe: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    password: string;
    identifier: string;
    rememberMe: boolean;
}, {
    password: string;
    identifier: string;
    rememberMe?: boolean | undefined;
}>;
export declare const OtpVerificationSchema: z.ZodObject<{
    phone: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
    otpCode: z.ZodString;
}, "strip", z.ZodTypeAny, {
    phone: string;
    otpCode: string;
}, {
    phone: string;
    otpCode: string;
}>;
export declare const PasswordResetRequestSchema: z.ZodObject<{
    identifier: z.ZodString;
}, "strip", z.ZodTypeAny, {
    identifier: string;
}, {
    identifier: string;
}>;
export declare const PasswordResetConfirmSchema: z.ZodObject<{
    identifier: z.ZodString;
    tokenOrOtp: z.ZodString;
    newPassword: z.ZodString;
}, "strip", z.ZodTypeAny, {
    identifier: string;
    tokenOrOtp: string;
    newPassword: string;
}, {
    identifier: string;
    tokenOrOtp: string;
    newPassword: string;
}>;
export declare const ReservedSubdomains: string[];
export declare const SubdomainSchema: z.ZodEffects<z.ZodString, string, string>;
export declare const CreateStoreWizardSchema: z.ZodObject<{
    name: z.ZodString;
    nameAr: z.ZodOptional<z.ZodString>;
    nameEn: z.ZodOptional<z.ZodString>;
    subdomain: z.ZodEffects<z.ZodString, string, string>;
    category: z.ZodEnum<["fashion", "beauty", "grocery", "electronics", "handmade", "other"]>;
    primaryLanguage: z.ZodDefault<z.ZodEnum<["ar", "en"]>>;
    whatsappNumber: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
    logoUrl: z.ZodOptional<z.ZodString>;
    primaryColor: z.ZodOptional<z.ZodString>;
    accentColor: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    subdomain: string;
    category: "fashion" | "beauty" | "grocery" | "electronics" | "handmade" | "other";
    primaryLanguage: "ar" | "en";
    whatsappNumber: string;
    nameAr?: string | undefined;
    nameEn?: string | undefined;
    logoUrl?: string | undefined;
    primaryColor?: string | undefined;
    accentColor?: string | undefined;
}, {
    name: string;
    subdomain: string;
    category: "fashion" | "beauty" | "grocery" | "electronics" | "handmade" | "other";
    whatsappNumber: string;
    nameAr?: string | undefined;
    nameEn?: string | undefined;
    primaryLanguage?: "ar" | "en" | undefined;
    logoUrl?: string | undefined;
    primaryColor?: string | undefined;
    accentColor?: string | undefined;
}>;
export declare const MaintenanceModeSchema: z.ZodObject<{
    enabled: z.ZodBoolean;
    password: z.ZodOptional<z.ZodString>;
    messageAr: z.ZodOptional<z.ZodString>;
    messageEn: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    enabled: boolean;
    password?: string | undefined;
    messageAr?: string | undefined;
    messageEn?: string | undefined;
}, {
    enabled: boolean;
    password?: string | undefined;
    messageAr?: string | undefined;
    messageEn?: string | undefined;
}>;
export declare const StoreClosureRequestSchema: z.ZodObject<{
    reason: z.ZodString;
    confirmSubdomain: z.ZodString;
}, "strip", z.ZodTypeAny, {
    reason: string;
    confirmSubdomain: string;
}, {
    reason: string;
    confirmSubdomain: string;
}>;
export declare const PredefinedRoles: readonly ["owner", "admin", "order_manager", "inventory_manager", "marketing", "support_agent"];
export type PredefinedRole = (typeof PredefinedRoles)[number];
export declare const PermissionModules: readonly ["products", "inventory", "orders", "customers", "shipping", "whatsapp", "marketing", "analytics", "storefront", "settings", "staff", "billing"];
export type PermissionModule = (typeof PermissionModules)[number];
export type PermissionAction = 'view' | 'create' | 'edit' | 'delete';
export type PermissionKey = `${PermissionModule}:${PermissionAction}`;
export declare const SensitivePermissions: PermissionKey[];
export declare const InviteStaffSchema: z.ZodObject<{
    name: z.ZodString;
    email: z.ZodOptional<z.ZodString>;
    phone: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>>;
    role: z.ZodString;
    permissions: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
}, "strip", z.ZodTypeAny, {
    name: string;
    role: string;
    permissions: string[];
    phone?: string | undefined;
    email?: string | undefined;
}, {
    name: string;
    role: string;
    phone?: string | undefined;
    email?: string | undefined;
    permissions?: string[] | undefined;
}>;
export declare const CreateCustomRoleSchema: z.ZodObject<{
    name: z.ZodString;
    permissions: z.ZodArray<z.ZodString, "many">;
}, "strip", z.ZodTypeAny, {
    name: string;
    permissions: string[];
}, {
    name: string;
    permissions: string[];
}>;
export declare const ProductOptionDefinitionSchema: z.ZodObject<{
    name: z.ZodString;
    values: z.ZodArray<z.ZodString, "many">;
}, "strip", z.ZodTypeAny, {
    name: string;
    values: string[];
}, {
    name: string;
    values: string[];
}>;
export declare const ProductVariantInputSchema: z.ZodObject<{
    sku: z.ZodString;
    barcode: z.ZodOptional<z.ZodString>;
    pricePiasters: z.ZodNumber;
    compareAtPricePiasters: z.ZodOptional<z.ZodNumber>;
    costPricePiasters: z.ZodOptional<z.ZodNumber>;
    weightGrams: z.ZodDefault<z.ZodNumber>;
    stockQty: z.ZodDefault<z.ZodNumber>;
    lowStockThreshold: z.ZodDefault<z.ZodNumber>;
    trackInventory: z.ZodDefault<z.ZodBoolean>;
    allowBackorder: z.ZodDefault<z.ZodBoolean>;
    imageUrl: z.ZodOptional<z.ZodString>;
    options: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    options: Record<string, string>;
    sku: string;
    pricePiasters: number;
    weightGrams: number;
    stockQty: number;
    lowStockThreshold: number;
    trackInventory: boolean;
    allowBackorder: boolean;
    barcode?: string | undefined;
    compareAtPricePiasters?: number | undefined;
    costPricePiasters?: number | undefined;
    imageUrl?: string | undefined;
}, {
    sku: string;
    pricePiasters: number;
    options?: Record<string, string> | undefined;
    barcode?: string | undefined;
    compareAtPricePiasters?: number | undefined;
    costPricePiasters?: number | undefined;
    weightGrams?: number | undefined;
    stockQty?: number | undefined;
    lowStockThreshold?: number | undefined;
    trackInventory?: boolean | undefined;
    allowBackorder?: boolean | undefined;
    imageUrl?: string | undefined;
}>;
export declare const CreateProductSchema: z.ZodObject<{
    titleAr: z.ZodString;
    titleEn: z.ZodOptional<z.ZodString>;
    descriptionAr: z.ZodOptional<z.ZodString>;
    descriptionEn: z.ZodOptional<z.ZodString>;
    slug: z.ZodString;
    categoryId: z.ZodOptional<z.ZodString>;
    tags: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    status: z.ZodDefault<z.ZodEnum<["active", "draft", "archived"]>>;
    optionDefinitions: z.ZodDefault<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        values: z.ZodArray<z.ZodString, "many">;
    }, "strip", z.ZodTypeAny, {
        name: string;
        values: string[];
    }, {
        name: string;
        values: string[];
    }>, "many">>;
    images: z.ZodDefault<z.ZodArray<z.ZodObject<{
        url: z.ZodString;
        altText: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        url: string;
        altText?: string | undefined;
    }, {
        url: string;
        altText?: string | undefined;
    }>, "many">>;
    seoTitle: z.ZodOptional<z.ZodString>;
    seoDescription: z.ZodOptional<z.ZodString>;
    variants: z.ZodArray<z.ZodObject<{
        sku: z.ZodString;
        barcode: z.ZodOptional<z.ZodString>;
        pricePiasters: z.ZodNumber;
        compareAtPricePiasters: z.ZodOptional<z.ZodNumber>;
        costPricePiasters: z.ZodOptional<z.ZodNumber>;
        weightGrams: z.ZodDefault<z.ZodNumber>;
        stockQty: z.ZodDefault<z.ZodNumber>;
        lowStockThreshold: z.ZodDefault<z.ZodNumber>;
        trackInventory: z.ZodDefault<z.ZodBoolean>;
        allowBackorder: z.ZodDefault<z.ZodBoolean>;
        imageUrl: z.ZodOptional<z.ZodString>;
        options: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        options: Record<string, string>;
        sku: string;
        pricePiasters: number;
        weightGrams: number;
        stockQty: number;
        lowStockThreshold: number;
        trackInventory: boolean;
        allowBackorder: boolean;
        barcode?: string | undefined;
        compareAtPricePiasters?: number | undefined;
        costPricePiasters?: number | undefined;
        imageUrl?: string | undefined;
    }, {
        sku: string;
        pricePiasters: number;
        options?: Record<string, string> | undefined;
        barcode?: string | undefined;
        compareAtPricePiasters?: number | undefined;
        costPricePiasters?: number | undefined;
        weightGrams?: number | undefined;
        stockQty?: number | undefined;
        lowStockThreshold?: number | undefined;
        trackInventory?: boolean | undefined;
        allowBackorder?: boolean | undefined;
        imageUrl?: string | undefined;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    status: "active" | "draft" | "archived";
    titleAr: string;
    slug: string;
    tags: string[];
    optionDefinitions: {
        name: string;
        values: string[];
    }[];
    images: {
        url: string;
        altText?: string | undefined;
    }[];
    variants: {
        options: Record<string, string>;
        sku: string;
        pricePiasters: number;
        weightGrams: number;
        stockQty: number;
        lowStockThreshold: number;
        trackInventory: boolean;
        allowBackorder: boolean;
        barcode?: string | undefined;
        compareAtPricePiasters?: number | undefined;
        costPricePiasters?: number | undefined;
        imageUrl?: string | undefined;
    }[];
    titleEn?: string | undefined;
    descriptionAr?: string | undefined;
    descriptionEn?: string | undefined;
    categoryId?: string | undefined;
    seoTitle?: string | undefined;
    seoDescription?: string | undefined;
}, {
    titleAr: string;
    slug: string;
    variants: {
        sku: string;
        pricePiasters: number;
        options?: Record<string, string> | undefined;
        barcode?: string | undefined;
        compareAtPricePiasters?: number | undefined;
        costPricePiasters?: number | undefined;
        weightGrams?: number | undefined;
        stockQty?: number | undefined;
        lowStockThreshold?: number | undefined;
        trackInventory?: boolean | undefined;
        allowBackorder?: boolean | undefined;
        imageUrl?: string | undefined;
    }[];
    status?: "active" | "draft" | "archived" | undefined;
    titleEn?: string | undefined;
    descriptionAr?: string | undefined;
    descriptionEn?: string | undefined;
    categoryId?: string | undefined;
    tags?: string[] | undefined;
    optionDefinitions?: {
        name: string;
        values: string[];
    }[] | undefined;
    images?: {
        url: string;
        altText?: string | undefined;
    }[] | undefined;
    seoTitle?: string | undefined;
    seoDescription?: string | undefined;
}>;
export declare const BulkProductActionSchema: z.ZodObject<{
    productIds: z.ZodArray<z.ZodString, "many">;
    action: z.ZodEnum<["activate", "deactivate", "delete", "change_category", "adjust_price_percent", "adjust_price_fixed", "add_tags"]>;
    categoryId: z.ZodOptional<z.ZodString>;
    priceAdjustmentValue: z.ZodOptional<z.ZodNumber>;
    tags: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
}, "strip", z.ZodTypeAny, {
    productIds: string[];
    action: "delete" | "activate" | "deactivate" | "change_category" | "adjust_price_percent" | "adjust_price_fixed" | "add_tags";
    categoryId?: string | undefined;
    tags?: string[] | undefined;
    priceAdjustmentValue?: number | undefined;
}, {
    productIds: string[];
    action: "delete" | "activate" | "deactivate" | "change_category" | "adjust_price_percent" | "adjust_price_fixed" | "add_tags";
    categoryId?: string | undefined;
    tags?: string[] | undefined;
    priceAdjustmentValue?: number | undefined;
}>;
export declare const CreateCategorySchema: z.ZodObject<{
    nameAr: z.ZodString;
    nameEn: z.ZodOptional<z.ZodString>;
    slug: z.ZodString;
    parentId: z.ZodOptional<z.ZodString>;
    seoTitle: z.ZodOptional<z.ZodString>;
    seoDescription: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    nameAr: string;
    slug: string;
    nameEn?: string | undefined;
    seoTitle?: string | undefined;
    seoDescription?: string | undefined;
    parentId?: string | undefined;
}, {
    nameAr: string;
    slug: string;
    nameEn?: string | undefined;
    seoTitle?: string | undefined;
    seoDescription?: string | undefined;
    parentId?: string | undefined;
}>;
export declare const StockAdjustmentReasons: readonly ["received", "damaged", "correction", "returned", "other"];
export declare const StockAdjustmentSchema: z.ZodObject<{
    variantId: z.ZodString;
    delta: z.ZodEffects<z.ZodNumber, number, number>;
    reason: z.ZodEnum<["received", "damaged", "correction", "returned", "other"]>;
    notes: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    reason: "received" | "other" | "damaged" | "correction" | "returned";
    variantId: string;
    delta: number;
    notes?: string | undefined;
}, {
    reason: "received" | "other" | "damaged" | "correction" | "returned";
    variantId: string;
    delta: number;
    notes?: string | undefined;
}>;
export declare const StorePageSchema: z.ZodObject<{
    slug: z.ZodString;
    titleAr: z.ZodString;
    titleEn: z.ZodOptional<z.ZodString>;
    contentAr: z.ZodString;
    contentEn: z.ZodOptional<z.ZodString>;
    published: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    titleAr: string;
    slug: string;
    contentAr: string;
    published: boolean;
    titleEn?: string | undefined;
    contentEn?: string | undefined;
}, {
    titleAr: string;
    slug: string;
    contentAr: string;
    titleEn?: string | undefined;
    contentEn?: string | undefined;
    published?: boolean | undefined;
}>;
export declare const NavMenuItemSchema: z.ZodType<{
    labelAr: string;
    labelEn?: string;
    url: string;
    children?: Array<{
        labelAr: string;
        labelEn?: string;
        url: string;
    }>;
}>;
export declare const ConnectCustomDomainSchema: z.ZodObject<{
    hostname: z.ZodString;
}, "strip", z.ZodTypeAny, {
    hostname: string;
}, {
    hostname: string;
}>;
export declare const OrderStatuses: readonly ["pending_payment", "pending_confirmation", "new", "confirmed", "processing", "ready_to_ship", "shipped", "out_for_delivery", "delivered", "failed_attempt", "returned_to_sender", "return_requested", "returned", "refunded", "completed", "cancelled"];
export type OrderStatus = (typeof OrderStatuses)[number];
export declare const PaymentStatuses: readonly ["pending", "awaiting_manual_verification", "paid", "partially_paid", "failed", "refunded", "partially_refunded", "cod_pending", "cod_collected"];
export type PaymentStatus = (typeof PaymentStatuses)[number];
export declare const FulfilmentStatuses: readonly ["unfulfilled", "partially_fulfilled", "fulfilled", "returned"];
export type FulfilmentStatus = (typeof FulfilmentStatuses)[number];
/**
 * Valid Order Lifecycle State Machine Transitions per SRS Section 7.3 (ADR-006).
 */
export declare const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]>;
export declare function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean;
export declare const CheckoutAddressSchema: z.ZodObject<{
    fullName: z.ZodString;
    phone: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
    email: z.ZodOptional<z.ZodString>;
    governorateId: z.ZodString;
    cityId: z.ZodString;
    streetAddress: z.ZodString;
    building: z.ZodOptional<z.ZodString>;
    floor: z.ZodOptional<z.ZodString>;
    apartment: z.ZodOptional<z.ZodString>;
    landmark: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    phone: string;
    fullName: string;
    governorateId: string;
    cityId: string;
    streetAddress: string;
    email?: string | undefined;
    building?: string | undefined;
    floor?: string | undefined;
    apartment?: string | undefined;
    landmark?: string | undefined;
}, {
    phone: string;
    fullName: string;
    governorateId: string;
    cityId: string;
    streetAddress: string;
    email?: string | undefined;
    building?: string | undefined;
    floor?: string | undefined;
    apartment?: string | undefined;
    landmark?: string | undefined;
}>;
export declare const CreateOrderCheckoutSchema: z.ZodObject<{
    address: z.ZodObject<{
        fullName: z.ZodString;
        phone: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
        email: z.ZodOptional<z.ZodString>;
        governorateId: z.ZodString;
        cityId: z.ZodString;
        streetAddress: z.ZodString;
        building: z.ZodOptional<z.ZodString>;
        floor: z.ZodOptional<z.ZodString>;
        apartment: z.ZodOptional<z.ZodString>;
        landmark: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        phone: string;
        fullName: string;
        governorateId: string;
        cityId: string;
        streetAddress: string;
        email?: string | undefined;
        building?: string | undefined;
        floor?: string | undefined;
        apartment?: string | undefined;
        landmark?: string | undefined;
    }, {
        phone: string;
        fullName: string;
        governorateId: string;
        cityId: string;
        streetAddress: string;
        email?: string | undefined;
        building?: string | undefined;
        floor?: string | undefined;
        apartment?: string | undefined;
        landmark?: string | undefined;
    }>;
    paymentMethod: z.ZodEnum<["cod", "card", "wallet", "fawry", "instapay_manual"]>;
    shippingMethod: z.ZodDefault<z.ZodEnum<["courier", "self_delivery", "pickup"]>>;
    discountCode: z.ZodOptional<z.ZodString>;
    instapayReceiptUrl: z.ZodOptional<z.ZodString>;
    notes: z.ZodOptional<z.ZodString>;
    language: z.ZodDefault<z.ZodEnum<["ar", "en"]>>;
    whatsappConsent: z.ZodDefault<z.ZodBoolean>;
    captchaToken: z.ZodOptional<z.ZodString>;
    items: z.ZodArray<z.ZodObject<{
        variantId: z.ZodString;
        quantity: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        variantId: string;
        quantity: number;
    }, {
        variantId: string;
        quantity: number;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    address: {
        phone: string;
        fullName: string;
        governorateId: string;
        cityId: string;
        streetAddress: string;
        email?: string | undefined;
        building?: string | undefined;
        floor?: string | undefined;
        apartment?: string | undefined;
        landmark?: string | undefined;
    };
    paymentMethod: "cod" | "card" | "wallet" | "fawry" | "instapay_manual";
    shippingMethod: "courier" | "self_delivery" | "pickup";
    language: "ar" | "en";
    whatsappConsent: boolean;
    items: {
        variantId: string;
        quantity: number;
    }[];
    notes?: string | undefined;
    discountCode?: string | undefined;
    instapayReceiptUrl?: string | undefined;
    captchaToken?: string | undefined;
}, {
    address: {
        phone: string;
        fullName: string;
        governorateId: string;
        cityId: string;
        streetAddress: string;
        email?: string | undefined;
        building?: string | undefined;
        floor?: string | undefined;
        apartment?: string | undefined;
        landmark?: string | undefined;
    };
    paymentMethod: "cod" | "card" | "wallet" | "fawry" | "instapay_manual";
    items: {
        variantId: string;
        quantity: number;
    }[];
    notes?: string | undefined;
    shippingMethod?: "courier" | "self_delivery" | "pickup" | undefined;
    discountCode?: string | undefined;
    instapayReceiptUrl?: string | undefined;
    language?: "ar" | "en" | undefined;
    whatsappConsent?: boolean | undefined;
    captchaToken?: string | undefined;
}>;
export declare const CreateManualOrderSchema: z.ZodObject<{
    address: z.ZodObject<{
        fullName: z.ZodString;
        phone: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
        email: z.ZodOptional<z.ZodString>;
        governorateId: z.ZodString;
        cityId: z.ZodString;
        streetAddress: z.ZodString;
        building: z.ZodOptional<z.ZodString>;
        floor: z.ZodOptional<z.ZodString>;
        apartment: z.ZodOptional<z.ZodString>;
        landmark: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        phone: string;
        fullName: string;
        governorateId: string;
        cityId: string;
        streetAddress: string;
        email?: string | undefined;
        building?: string | undefined;
        floor?: string | undefined;
        apartment?: string | undefined;
        landmark?: string | undefined;
    }, {
        phone: string;
        fullName: string;
        governorateId: string;
        cityId: string;
        streetAddress: string;
        email?: string | undefined;
        building?: string | undefined;
        floor?: string | undefined;
        apartment?: string | undefined;
        landmark?: string | undefined;
    }>;
    paymentMethod: z.ZodEnum<["cod", "card", "wallet", "fawry", "instapay_manual"]>;
    shippingMethod: z.ZodDefault<z.ZodEnum<["courier", "self_delivery", "pickup"]>>;
    discountCode: z.ZodOptional<z.ZodString>;
    instapayReceiptUrl: z.ZodOptional<z.ZodString>;
    notes: z.ZodOptional<z.ZodString>;
    language: z.ZodDefault<z.ZodEnum<["ar", "en"]>>;
    whatsappConsent: z.ZodDefault<z.ZodBoolean>;
    captchaToken: z.ZodOptional<z.ZodString>;
    items: z.ZodArray<z.ZodObject<{
        variantId: z.ZodString;
        quantity: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        variantId: string;
        quantity: number;
    }, {
        variantId: string;
        quantity: number;
    }>, "many">;
} & {
    source: z.ZodDefault<z.ZodEnum<["whatsapp", "instagram", "facebook", "phone", "manual"]>>;
}, "strip", z.ZodTypeAny, {
    address: {
        phone: string;
        fullName: string;
        governorateId: string;
        cityId: string;
        streetAddress: string;
        email?: string | undefined;
        building?: string | undefined;
        floor?: string | undefined;
        apartment?: string | undefined;
        landmark?: string | undefined;
    };
    paymentMethod: "cod" | "card" | "wallet" | "fawry" | "instapay_manual";
    shippingMethod: "courier" | "self_delivery" | "pickup";
    language: "ar" | "en";
    whatsappConsent: boolean;
    items: {
        variantId: string;
        quantity: number;
    }[];
    source: "phone" | "whatsapp" | "instagram" | "facebook" | "manual";
    notes?: string | undefined;
    discountCode?: string | undefined;
    instapayReceiptUrl?: string | undefined;
    captchaToken?: string | undefined;
}, {
    address: {
        phone: string;
        fullName: string;
        governorateId: string;
        cityId: string;
        streetAddress: string;
        email?: string | undefined;
        building?: string | undefined;
        floor?: string | undefined;
        apartment?: string | undefined;
        landmark?: string | undefined;
    };
    paymentMethod: "cod" | "card" | "wallet" | "fawry" | "instapay_manual";
    items: {
        variantId: string;
        quantity: number;
    }[];
    notes?: string | undefined;
    shippingMethod?: "courier" | "self_delivery" | "pickup" | undefined;
    discountCode?: string | undefined;
    instapayReceiptUrl?: string | undefined;
    language?: "ar" | "en" | undefined;
    whatsappConsent?: boolean | undefined;
    captchaToken?: string | undefined;
    source?: "phone" | "whatsapp" | "instagram" | "facebook" | "manual" | undefined;
}>;
export declare const EditOrderPreShipmentSchema: z.ZodObject<{
    items: z.ZodOptional<z.ZodArray<z.ZodObject<{
        variantId: z.ZodString;
        quantity: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        variantId: string;
        quantity: number;
    }, {
        variantId: string;
        quantity: number;
    }>, "many">>;
    shippingPiasters: z.ZodOptional<z.ZodNumber>;
    discountPiasters: z.ZodOptional<z.ZodNumber>;
    address: z.ZodOptional<z.ZodObject<{
        fullName: z.ZodString;
        phone: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
        email: z.ZodOptional<z.ZodString>;
        governorateId: z.ZodString;
        cityId: z.ZodString;
        streetAddress: z.ZodString;
        building: z.ZodOptional<z.ZodString>;
        floor: z.ZodOptional<z.ZodString>;
        apartment: z.ZodOptional<z.ZodString>;
        landmark: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        phone: string;
        fullName: string;
        governorateId: string;
        cityId: string;
        streetAddress: string;
        email?: string | undefined;
        building?: string | undefined;
        floor?: string | undefined;
        apartment?: string | undefined;
        landmark?: string | undefined;
    }, {
        phone: string;
        fullName: string;
        governorateId: string;
        cityId: string;
        streetAddress: string;
        email?: string | undefined;
        building?: string | undefined;
        floor?: string | undefined;
        apartment?: string | undefined;
        landmark?: string | undefined;
    }>>;
    notes: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    notes?: string | undefined;
    address?: {
        phone: string;
        fullName: string;
        governorateId: string;
        cityId: string;
        streetAddress: string;
        email?: string | undefined;
        building?: string | undefined;
        floor?: string | undefined;
        apartment?: string | undefined;
        landmark?: string | undefined;
    } | undefined;
    items?: {
        variantId: string;
        quantity: number;
    }[] | undefined;
    shippingPiasters?: number | undefined;
    discountPiasters?: number | undefined;
}, {
    notes?: string | undefined;
    address?: {
        phone: string;
        fullName: string;
        governorateId: string;
        cityId: string;
        streetAddress: string;
        email?: string | undefined;
        building?: string | undefined;
        floor?: string | undefined;
        apartment?: string | undefined;
        landmark?: string | undefined;
    } | undefined;
    items?: {
        variantId: string;
        quantity: number;
    }[] | undefined;
    shippingPiasters?: number | undefined;
    discountPiasters?: number | undefined;
}>;
export declare const ShippingZoneSchema: z.ZodObject<{
    nameAr: z.ZodString;
    nameEn: z.ZodOptional<z.ZodString>;
    governorateIds: z.ZodArray<z.ZodString, "many">;
    flatRatePiasters: z.ZodNumber;
    freeShippingAbovePiasters: z.ZodOptional<z.ZodNumber>;
    extraKgRatePiasters: z.ZodDefault<z.ZodNumber>;
    perItemSurchargePiasters: z.ZodDefault<z.ZodNumber>;
    estimatedDeliveryAr: z.ZodDefault<z.ZodString>;
    estimatedDeliveryEn: z.ZodDefault<z.ZodString>;
    codAvailable: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    nameAr: string;
    governorateIds: string[];
    flatRatePiasters: number;
    extraKgRatePiasters: number;
    perItemSurchargePiasters: number;
    estimatedDeliveryAr: string;
    estimatedDeliveryEn: string;
    codAvailable: boolean;
    nameEn?: string | undefined;
    freeShippingAbovePiasters?: number | undefined;
}, {
    nameAr: string;
    governorateIds: string[];
    flatRatePiasters: number;
    nameEn?: string | undefined;
    freeShippingAbovePiasters?: number | undefined;
    extraKgRatePiasters?: number | undefined;
    perItemSurchargePiasters?: number | undefined;
    estimatedDeliveryAr?: string | undefined;
    estimatedDeliveryEn?: string | undefined;
    codAvailable?: boolean | undefined;
}>;
export declare const DiscountCodeSchema: z.ZodObject<{
    code: z.ZodString;
    type: z.ZodEnum<["percentage", "fixed_amount", "free_shipping"]>;
    value: z.ZodNumber;
    minOrderPiasters: z.ZodDefault<z.ZodNumber>;
    applicableProductIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    applicableCategoryIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    maxTotalUses: z.ZodOptional<z.ZodNumber>;
    maxUsesPerCustomer: z.ZodDefault<z.ZodNumber>;
    startsAt: z.ZodOptional<z.ZodString>;
    expiresAt: z.ZodOptional<z.ZodString>;
    active: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    code: string;
    value: number;
    type: "percentage" | "fixed_amount" | "free_shipping";
    active: boolean;
    minOrderPiasters: number;
    applicableProductIds: string[];
    applicableCategoryIds: string[];
    maxUsesPerCustomer: number;
    maxTotalUses?: number | undefined;
    startsAt?: string | undefined;
    expiresAt?: string | undefined;
}, {
    code: string;
    value: number;
    type: "percentage" | "fixed_amount" | "free_shipping";
    active?: boolean | undefined;
    minOrderPiasters?: number | undefined;
    applicableProductIds?: string[] | undefined;
    applicableCategoryIds?: string[] | undefined;
    maxTotalUses?: number | undefined;
    maxUsesPerCustomer?: number | undefined;
    startsAt?: string | undefined;
    expiresAt?: string | undefined;
}>;
export declare const TrackingPixelsConfigSchema: z.ZodObject<{
    metaPixelId: z.ZodOptional<z.ZodString>;
    metaCapiAccessToken: z.ZodOptional<z.ZodString>;
    ga4MeasurementId: z.ZodOptional<z.ZodString>;
    googleAdsId: z.ZodOptional<z.ZodString>;
    tiktokPixelId: z.ZodOptional<z.ZodString>;
    snapchatPixelId: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    metaPixelId?: string | undefined;
    metaCapiAccessToken?: string | undefined;
    ga4MeasurementId?: string | undefined;
    googleAdsId?: string | undefined;
    tiktokPixelId?: string | undefined;
    snapchatPixelId?: string | undefined;
}, {
    metaPixelId?: string | undefined;
    metaCapiAccessToken?: string | undefined;
    ga4MeasurementId?: string | undefined;
    googleAdsId?: string | undefined;
    tiktokPixelId?: string | undefined;
    snapchatPixelId?: string | undefined;
}>;
export declare const StoreTaxSettingsSchema: z.ZodObject<{
    taxEnabled: z.ZodDefault<z.ZodBoolean>;
    vatRatePercent: z.ZodDefault<z.ZodNumber>;
    pricesIncludeVat: z.ZodDefault<z.ZodBoolean>;
    taxRegistrationNumber: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    taxEnabled: boolean;
    vatRatePercent: number;
    pricesIncludeVat: boolean;
    taxRegistrationNumber?: string | undefined;
}, {
    taxEnabled?: boolean | undefined;
    vatRatePercent?: number | undefined;
    pricesIncludeVat?: boolean | undefined;
    taxRegistrationNumber?: string | undefined;
}>;
export interface PlanDefinition {
    code: 'free_trial' | 'starter' | 'growth' | 'pro';
    nameAr: string;
    nameEn: string;
    monthlyPricePiasters: number;
    annualPricePiasters: number;
    limits: {
        maxProducts: number;
        maxStaff: number;
        maxOrdersPerMonth: number;
        whatsappIncludedQuota: number;
    };
    features: {
        customDomain: boolean;
        onlinePayments: boolean;
        courierIntegrations: number;
        whatsappAutomation: boolean;
        advancedAnalytics: boolean;
        removeBranding: boolean;
    };
}
/**
 * Finalized Phase 1 Subscription Plans (closes SRS OI-4 & OI-6: bundled quota + pass-through metering).
 */
export declare const DEFAULT_PLANS: PlanDefinition[];
export type SignUpInput = z.infer<typeof SignUpSchema>;
export type CreateStoreWizardInput = z.infer<typeof CreateStoreWizardSchema>;
export type CreateProductInput = z.infer<typeof CreateProductSchema>;
export type CreateOrderCheckoutInput = z.infer<typeof CreateOrderCheckoutSchema>;
export declare const BetaFeedbackSchema: z.ZodObject<{
    category: z.ZodEnum<["bug", "feature_request", "ux_issue", "payment_shipping", "general"]>;
    rating: z.ZodNumber;
    message: z.ZodString;
    screen: z.ZodOptional<z.ZodString>;
    viewport: z.ZodOptional<z.ZodString>;
    userAgent: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    message: string;
    category: "bug" | "feature_request" | "ux_issue" | "payment_shipping" | "general";
    rating: number;
    screen?: string | undefined;
    viewport?: string | undefined;
    userAgent?: string | undefined;
}, {
    message: string;
    category: "bug" | "feature_request" | "ux_issue" | "payment_shipping" | "general";
    rating: number;
    screen?: string | undefined;
    viewport?: string | undefined;
    userAgent?: string | undefined;
}>;
export declare const BetaParticipantSchema: z.ZodObject<{
    storeName: z.ZodString;
    subdomain: z.ZodString;
    ownerName: z.ZodString;
    ownerPhone: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
    governorate: z.ZodString;
    category: z.ZodString;
    wave: z.ZodDefault<z.ZodUnion<[z.ZodLiteral<1>, z.ZodLiteral<2>, z.ZodLiteral<3>]>>;
    signedBetaTerms: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    subdomain: string;
    category: string;
    storeName: string;
    ownerName: string;
    ownerPhone: string;
    governorate: string;
    wave: 2 | 1 | 3;
    signedBetaTerms: boolean;
}, {
    subdomain: string;
    category: string;
    storeName: string;
    ownerName: string;
    ownerPhone: string;
    governorate: string;
    wave?: 2 | 1 | 3 | undefined;
    signedBetaTerms?: boolean | undefined;
}>;
export declare const TelemetryEventSchema: z.ZodObject<{
    event: z.ZodString;
    category: z.ZodEnum<["funnel", "activation", "retention", "system"]>;
    properties: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    timestamp: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    category: "funnel" | "activation" | "retention" | "system";
    event: string;
    properties: Record<string, unknown>;
    timestamp?: string | undefined;
}, {
    category: "funnel" | "activation" | "retention" | "system";
    event: string;
    properties?: Record<string, unknown> | undefined;
    timestamp?: string | undefined;
}>;
export type BetaFeedbackInput = z.infer<typeof BetaFeedbackSchema>;
export type BetaParticipantInput = z.infer<typeof BetaParticipantSchema>;
export type TelemetryEventInput = z.infer<typeof TelemetryEventSchema>;
//# sourceMappingURL=index.d.ts.map