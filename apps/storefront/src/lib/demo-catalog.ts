import {
  EGYPTIAN_GOVERNORATES,
  fuzzyArabicMatch,
  getGovernorateById,
  normalizeEgyptianPhone,
} from '@matjary/eg-geo';
import type { OrderStatus, PaymentStatus } from '@matjary/schemas';

export type ThemeIndustry = 'fashion' | 'grocery' | 'electronics' | 'handmade' | 'beauty';

export interface StoreProductImage {
  id: string;
  url: string;
  altAr: string;
  altEn: string;
}

export interface StoreOptionValue {
  valueEn: string;
  valueAr: string;
  colorHex?: string;
}

export interface StoreOptionDefinition {
  key: string;
  nameAr: string;
  nameEn: string;
  values: StoreOptionValue[];
}

export interface StoreProductVariant {
  id: string;
  sku: string;
  pricePiasters: number;
  compareAtPricePiasters?: number;
  stockQty: number;
  lowStockThreshold: number;
  trackInventory: boolean;
  allowBackorder: boolean;
  weightGrams: number;
  imageUrl?: string;
  options: Record<string, string>; // key -> valueEn
  optionsAr: Record<string, string>; // key -> valueAr
}

export interface StoreProduct {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  categoryId: string;
  collectionSlugs: string[];
  tags: string[];
  industry: ThemeIndustry;
  status: 'active' | 'draft';
  isFeatured: boolean;
  soldCount: number;
  createdAt: string;
  optionDefinitions: StoreOptionDefinition[];
  images: StoreProductImage[];
  variants: StoreProductVariant[];
  specs: Array<{ labelAr: string; labelEn: string; valueAr: string; valueEn: string }>;
}

export interface StoreCategory {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  icon: string;
  industry: ThemeIndustry;
  accentHex: string;
}

export interface StoreCollection {
  slug: string;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  badgeAr: string;
  badgeEn: string;
}

export interface StoreNavChildItem {
  labelAr: string;
  labelEn: string;
  url: string;
}

export interface StoreNavItem {
  labelAr: string;
  labelEn: string;
  url: string;
  children?: StoreNavChildItem[];
}

export interface StoreProfile {
  id: string;
  subdomain: string;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  taglineEn: string;
  logoLetterAr: string;
  logoLetterEn: string;
  logoUrl?: string;
  primaryColor?: string;
  accentColor?: string;
  whatsappNumber: string; // E.164 digits without + for wa.me, e.g. 201012345678
  whatsappDisplay: string;
  whatsappChatUrl?: string;
  supportEmail: string;
  supportPhone: string;
  addressAr: string;
  addressEn: string;
  workingHoursAr: string;
  workingHoursEn: string;
  instapayAddress: string;
  bankDetailsAr: string;
  bankDetailsEn: string;
  freeShippingThresholdPiasters: number;
  codFeePiasters: number;
  vatRatePercent: number;
  pricesIncludeVat: boolean;
  taxRegistrationNumber: string;
  whatsappGreetingAr: string;
  whatsappGreetingEn: string;
  maintenancePassword: string;
  maintenanceMessageAr: string;
  maintenanceMessageEn: string;
  pixels: {
    metaPixelId: string;
    ga4MeasurementId: string;
    tiktokPixelId: string;
    snapchatPixelId: string;
  };
}

export interface DiscountCodeRule {
  code: string;
  type: 'percentage' | 'fixed_amount' | 'free_shipping';
  value: number; // percentage (0-100) or piasters
  minOrderPiasters: number;
  titleAr: string;
  titleEn: string;
}

export type CheckoutPaymentMethod = 'cod' | 'card' | 'wallet' | 'instapay_manual';
export type CheckoutShippingMethod = 'courier' | 'self_delivery' | 'pickup';
export type MobileWalletProvider = 'vodafone_cash' | 'orange_cash' | 'eand_cash' | 'we_pay';

export interface OrderTimelineStep {
  key: 'placed' | 'confirmed_whatsapp' | 'picked_up_bosta' | 'out_for_delivery' | 'delivered';
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  timestamp?: string;
  completed: boolean;
  current: boolean;
}

export interface TrackedOrderLineItem {
  productId: string;
  productSlug: string;
  variantId: string;
  sku: string;
  titleAr: string;
  titleEn: string;
  variantLabelAr: string;
  variantLabelEn: string;
  quantity: number;
  unitPricePiasters: number;
  lineTotalPiasters: number;
  imageUrl: string;
}

export interface TrackedOrder {
  id: string;
  orderNumber: string; // e.g. "#1045"
  orderDigits: string; // e.g. "1045"
  customerName: string;
  phone: string;
  normalizedPhone: string;
  email?: string;
  status: OrderStatus;
  paymentMethod: CheckoutPaymentMethod;
  paymentStatus: PaymentStatus;
  walletProvider?: MobileWalletProvider;
  walletNumber?: string;
  instapayReference?: string;
  instapayReceiptName?: string;
  shippingMethod: CheckoutShippingMethod;
  governorateId: string;
  cityId: string;
  streetAddress: string;
  building?: string;
  floor?: string;
  apartment?: string;
  landmark?: string;
  notes?: string;
  whatsappConsent: boolean;
  marketingConsent: boolean;
  discountCode?: string;
  subtotalPiasters: number;
  discountPiasters: number;
  shippingPiasters: number;
  codFeePiasters: number;
  vatPiasters: number;
  totalPiasters: number;
  awbNumber: string;
  courierNameAr: string;
  courierNameEn: string;
  courierTrackingUrl: string;
  estimatedDeliveryAr: string;
  estimatedDeliveryEn: string;
  createdAt: string;
  items: TrackedOrderLineItem[];
  timeline: OrderTimelineStep[];
}

/**
 * Generates crisp, self-contained SVG product artwork data URLs so images render offline & online with zero broken URLs.
 */
function createProductArtwork(params: {
  bgFrom: string;
  bgTo: string;
  accent: string;
  icon: string;
  labelAr: string;
  labelEn: string;
  badge?: string;
}): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width="640" height="640">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${params.bgFrom}"/>
        <stop offset="100%" stop-color="${params.bgTo}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="640" rx="28" fill="url(#g)"/>
    <circle cx="520" cy="120" r="140" fill="${params.accent}" opacity="0.10"/>
    <circle cx="110" cy="530" r="170" fill="${params.accent}" opacity="0.08"/>
    <rect x="110" y="105" width="420" height="330" rx="32" fill="#ffffff" opacity="0.88"/>
    <text x="320" y="295" font-size="136" text-anchor="middle" dominant-baseline="middle">${params.icon}</text>
    ${
      params.badge
        ? `<rect x="215" y="66" width="210" height="38" rx="19" fill="${params.accent}"/>
           <text x="320" y="91" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#ffffff" text-anchor="middle">${params.badge}</text>`
        : ''
    }
    <text x="320" y="492" font-family="Cairo, Arial, sans-serif" font-size="27" font-weight="700" fill="#0f172a" text-anchor="middle">${params.labelAr}</text>
    <text x="320" y="534" font-family="Inter, Arial, sans-serif" font-size="19" font-weight="500" fill="#475569" text-anchor="middle">${params.labelEn}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_STORE_PROFILE: StoreProfile = {
  id: '',
  subdomain: '',
  nameAr: '',
  nameEn: '',
  taglineAr: '',
  taglineEn: '',
  logoLetterAr: 'م',
  logoLetterEn: 'M',
  whatsappNumber: '',
  whatsappDisplay: '',
  supportEmail: '',
  supportPhone: '',
  addressAr: '',
  addressEn: '',
  workingHoursAr: '',
  workingHoursEn: '',
  instapayAddress: '',
  bankDetailsAr: '',
  bankDetailsEn: '',
  freeShippingThresholdPiasters: 0,
  codFeePiasters: 0,
  vatRatePercent: 14,
  pricesIncludeVat: true,
  taxRegistrationNumber: '',
  whatsappGreetingAr: 'مرحباً، أود الاستفسار عن المنتجات والطلبات.',
  whatsappGreetingEn: 'Hello, I would like to inquire about products and orders.',
  maintenancePassword: '1234',
  maintenanceMessageAr: 'نعمل على إضافة تشكيلاتنا الجديدة — ترقبوا الافتتاح قريباً!',
  maintenanceMessageEn: 'We are currently adding our latest products — opening soon!',
  pixels: {
    metaPixelId: '',
    ga4MeasurementId: '',
    tiktokPixelId: '',
    snapchatPixelId: '',
  },
};

export const THEME_STORE_PROFILES: Record<string, StoreProfile> = {
  'theme-rawnaq': { ...DEFAULT_STORE_PROFILE },
  'theme-baqala': { ...DEFAULT_STORE_PROFILE },
  'theme-tekno': { ...DEFAULT_STORE_PROFILE },
  'theme-sanaa': { ...DEFAULT_STORE_PROFILE },
  'theme-nawaem': { ...DEFAULT_STORE_PROFILE },
};

export const DEMO_CATEGORIES: StoreCategory[] = [];

export const DEMO_COLLECTIONS: StoreCollection[] = [];

export const DEMO_NAV_MENU: StoreNavItem[] = [
  {
    labelAr: 'الرئيسية',
    labelEn: 'Home',
    url: '/',
  },
  {
    labelAr: 'جميع المنتجات',
    labelEn: 'All Products',
    url: '/products',
  },
  {
    labelAr: 'تتبع طلبك',
    labelEn: 'Track Order',
    url: '/track',
  },
  {
    labelAr: 'عن المتجر',
    labelEn: 'About & Help',
    url: '/pages/about',
    children: [
      { labelAr: 'الأسئلة الشائعة', labelEn: 'FAQ', url: '/pages/faq' },
      { labelAr: 'تواصل معنا', labelEn: 'Contact Us', url: '/pages/contact' },
      { labelAr: 'سياسة الاستبدال والاسترجاع', labelEn: 'Return Policy (14 Days)', url: '/pages/return-policy' },
      { labelAr: 'سياسة الخصوصية', labelEn: 'Privacy Policy (PDPL)', url: '/pages/privacy-policy' },
    ],
  },
];

export const DISCOUNT_RULES: DiscountCodeRule[] = [];

export const DEMO_PRODUCTS: StoreProduct[] = [];

export const DEMO_TESTIMONIALS: Array<{
  id: string;
  nameAr: string;
  nameEn: string;
  cityAr: string;
  cityEn: string;
  rating: number;
  quoteAr: string;
  quoteEn: string;
}> = [];

export const DEMO_FAQS = [
  {
    qAr: 'هل يتوفر الدفع نقداً عند الاستلام (COD) والمعاينة؟',
    qEn: 'Is Cash on Delivery (COD) available across Egypt?',
    aAr: 'نعم، الدفع عند الاستلام متاح في جميع محافظات مصر الـ ٢٧، كما يمكنك الدفع ببطاقات الفيزا والماستركارد وميزة عبر Paymob أو المحافظ الإلكترونية أو إنستاباي.',
    aEn: 'Yes! Cash on Delivery is available across all 27 Egyptian governorates, alongside Visa, Mastercard, Meeza (via Paymob), Mobile Wallets, and InstaPay.',
  },
  {
    qAr: 'كم يستغرق توصيل الطلب للمحافظات؟',
    qEn: 'How long does shipping take to my governorate?',
    aAr: 'يستغرق التوصيل من ١ إلى ٢ يوم عمل داخل القاهرة والجيزة، ومن ٢ إلى ٣ أيام عمل للإسكندرية والدلتا والقناة، ومن ٣ إلى ٥ أيام عمل لصعيد مصر والمحافظات الحدودية عبر شركة بوسطة.',
    aEn: 'Delivery takes 1–2 business days in Cairo & Giza, 2–3 business days in Alexandria, Delta & Canal cities, and 3–5 business days in Upper Egypt via Bosta.',
  },
  {
    qAr: 'ما هي سياسة الاستبدال والاسترجاع؟',
    qEn: 'What is your return & exchange policy?',
    aAr: 'وفقاً لقانون حماية المستهلك المصري رقم ١٨١ لسنة ٢٠١٨، يمكنك استبدال أو استرجاع أي منتج خلال ١٤ يوماً من الاستلام بحالته الأصلية، أو خلال ٣٠ يوماً في حالة وجود عيب صناعة.',
    aEn: 'In compliance with Egyptian Consumer Protection Law 181/2018, you may return or exchange items within 14 days of delivery in original condition (30 days for manufacturing defects).',
  },
  {
    qAr: 'كيف يمكنني تتبع شحنتي بعد إتمام الطلب؟',
    qEn: 'How do I track my shipment after ordering?',
    aAr: 'ستصلك رسالة تلقائية على واتساب برقم الطلب ورقم بوليصة الشحن (AWB)، كما يمكنك تتبع طلبك في أي وقت من صفحة "تتبع طلبك" بإدخال رقم الطلب ورقم الموبايل فقط بدون تسجيل دخول.',
    aEn: 'You receive an instant WhatsApp notification with your Order # and Bosta AWB, and you can check live status anytime on our Track Order page without logging in.',
  },
];

export function buildFulfilmentTimeline(
  stage: 'placed' | 'confirmed_whatsapp' | 'picked_up_bosta' | 'out_for_delivery' | 'delivered',
  baseDateIso: string,
): OrderTimelineStep[] {
  const stagesOrder: Array<OrderTimelineStep['key']> = [
    'placed',
    'confirmed_whatsapp',
    'picked_up_bosta',
    'out_for_delivery',
    'delivered',
  ];
  const activeIdx = stagesOrder.indexOf(stage);
  const baseMs = new Date(baseDateIso).getTime();

  const definitions: Array<{
    key: OrderTimelineStep['key'];
    titleAr: string;
    titleEn: string;
    descriptionAr: string;
    descriptionEn: string;
    offsetHours: number;
  }> = [
    {
      key: 'placed',
      titleAr: 'تم استلام الطلب',
      titleEn: 'Order Placed',
      descriptionAr: 'تم تسجيل طلبك وحجز المنتجات من المخزون بنجاح',
      descriptionEn: 'Your order has been received and inventory reserved',
      offsetHours: 0,
    },
    {
      key: 'confirmed_whatsapp',
      titleAr: 'تم التأكيد عبر واتساب',
      titleEn: 'Confirmed via WhatsApp',
      descriptionAr: 'تم تأكيد بيانات التوصيل مع العميل عبر رسالة واتساب التفاعلية',
      descriptionEn: 'Order & delivery details confirmed via WhatsApp Cloud API',
      offsetHours: 1,
    },
    {
      key: 'picked_up_bosta',
      titleAr: 'تم الاستلام بواسطة بوسطة',
      titleEn: 'Picked up by Bosta',
      descriptionAr: 'استلم مندوب شركة بوسطة الشحنة وتم إصدار بوليصة الشحن AWB',
      descriptionEn: 'Package picked up by Bosta courier hub with AWB assigned',
      offsetHours: 14,
    },
    {
      key: 'out_for_delivery',
      titleAr: 'خرج للتوصيل',
      titleEn: 'Out for Delivery',
      descriptionAr: 'المندوب في طريقه إليك اليوم، يرجى إبقاء هاتفك متاحاً',
      descriptionEn: 'Bosta courier is on the way to your address today',
      offsetHours: 26,
    },
    {
      key: 'delivered',
      titleAr: 'تم التوصيل بنجاح',
      titleEn: 'Delivered',
      descriptionAr: 'تم تسليم الطلب للعميل بنجاح — شكراً لتسوقك معنا!',
      descriptionEn: 'Package delivered successfully — thank you for shopping with us!',
      offsetHours: 31,
    },
  ];

  return definitions.map((def, idx) => {
    const completed = idx <= activeIdx;
    const current = idx === activeIdx;
    const ts = completed ? new Date(baseMs + def.offsetHours * 3600 * 1000).toISOString() : undefined;
    return {
      key: def.key,
      titleAr: def.titleAr,
      titleEn: def.titleEn,
      descriptionAr: def.descriptionAr,
      descriptionEn: def.descriptionEn,
      timestamp: ts,
      completed,
      current,
    };
  });
}

export const PRE_SEEDED_ORDERS: TrackedOrder[] = [];

/**
 * Calculates shipping rate in piasters & localized delivery estimate based on Governorate zone & shipping method.
 */
export function calculateShippingQuote(params: {
  governorateId: string;
  shippingMethod: CheckoutShippingMethod;
  subtotalPiasters: number;
  freeShippingThresholdPiasters: number;
}): {
  feePiasters: number;
  baseFeePiasters: number;
  isFreeByThreshold: boolean;
  estimateAr: string;
  estimateEn: string;
} {
  if (params.shippingMethod === 'pickup') {
    return {
      feePiasters: 0,
      baseFeePiasters: 0,
      isFreeByThreshold: false,
      estimateAr: 'جاهز للاستلام من الفرع خلال ساعتين',
      estimateEn: 'Ready for branch pickup within 2 hours',
    };
  }

  const gov = getGovernorateById(params.governorateId) ?? EGYPTIAN_GOVERNORATES[0];

  if (params.shippingMethod === 'self_delivery') {
    const base = gov.zone === 'cairo_giza' ? 3500 : 6000;
    const isFree = params.subtotalPiasters >= params.freeShippingThresholdPiasters;
    return {
      feePiasters: isFree ? 0 : base,
      baseFeePiasters: base,
      isFreeByThreshold: isFree,
      estimateAr: gov.zone === 'cairo_giza' ? 'توصيل سريع في نفس اليوم أو خلال ٢٤ ساعة' : '٢-٣ أيام عمل',
      estimateEn: gov.zone === 'cairo_giza' ? 'Same-day / Next-day merchant express' : '2–3 business days',
    };
  }

  // Standard Courier (Bosta zone rates)
  const zoneRates: Record<string, { piasters: number; en: string }> = {
    cairo_giza: { piasters: 4500, en: '1–2 business days' },
    alexandria: { piasters: 5500, en: '2–3 business days' },
    delta: { piasters: 6500, en: '2–3 business days' },
    canal: { piasters: 6500, en: '2–3 business days' },
    upper_egypt: { piasters: 8000, en: '3–5 business days' },
    frontier: { piasters: 9500, en: '4–6 business days' },
  };

  const zoneInfo = zoneRates[gov.zone] ?? { piasters: 6500, en: '2–4 business days' };
  const isFree = params.subtotalPiasters >= params.freeShippingThresholdPiasters;

  return {
    feePiasters: isFree ? 0 : zoneInfo.piasters,
    baseFeePiasters: zoneInfo.piasters,
    isFreeByThreshold: isFree,
    estimateAr: gov.defaultDeliveryDays,
    estimateEn: zoneInfo.en,
  };
}

/**
 * Arabic-aware & typo-tolerant product search powered by `@matjary/eg-geo`'s `fuzzyArabicMatch` (FR-STF-003).
 * Matches titles, descriptions, tags, SKUs, category names, and variant option labels (e.g., قميص / قميس, القطن, أبيض / ابيض).
 */
export function productMatchesQuery(
  product: StoreProduct,
  query: string,
  categories: StoreCategory[] = DEMO_CATEGORIES,
): boolean {
  const trimmed = query.trim();
  if (!trimmed) return true;

  const category = categories.find((c) => c.id === product.categoryId);
  const variantText = product.variants
    .map(
      (v) =>
        `${v.sku} ${Object.values(v.options).join(' ')} ${Object.values(v.optionsAr).join(' ')}`,
    )
    .join(' ');

  const searchableCorpus = [
    product.titleAr,
    product.titleEn,
    product.descriptionAr,
    product.descriptionEn,
    product.tags.join(' '),
    category?.nameAr ?? '',
    category?.nameEn ?? '',
    variantText,
  ].join(' ');

  return fuzzyArabicMatch(searchableCorpus, trimmed, 1);
}

/**
 * Normalizes order lookup comparison so `#1042` or `1042` and `01012345678` or `+201012345678` or `٠١٠١٢٣٤٥٦٧٨` match.
 */
export function matchesTrackedOrder(
  order: TrackedOrder,
  orderInput: string,
  phoneInput: string,
): boolean {
  const cleanOrderDigits = orderInput
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[^0-9]/g, '');
  const normalizedQueryPhone = normalizeEgyptianPhone(phoneInput);
  if (!cleanOrderDigits || !normalizedQueryPhone) return false;

  return (
    order.orderDigits === cleanOrderDigits &&
    order.normalizedPhone === normalizedQueryPhone
  );
}
