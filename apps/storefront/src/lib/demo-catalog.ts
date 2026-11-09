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
  specs?: Array<{ labelAr: string; labelEn: string; valueAr: string; valueEn: string }>;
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
  instapayPhone?: string;
  instapayName?: string;
  instapayEnabled?: boolean;
  instapayRequireReceipt?: boolean;
  instapayInstructionsAr?: string;
  instapayInstructionsEn?: string;
  walletNumber?: string;
  walletHolderName?: string;
  walletProvider?: string;
  walletTransferEnabled?: boolean;
  walletRequireReceipt?: boolean;
  walletInstructionsAr?: string;
  walletInstructionsEn?: string;
  bankDetailsAr: string;
  bankDetailsEn: string;
  bankTransferEnabled?: boolean;
  bankName?: string;
  bankAccountHolder?: string;
  bankAccountNumber?: string;
  bankIban?: string;
  bankInstructionsAr?: string;
  bankInstructionsEn?: string;
  codEnabled?: boolean;
  onlineCardEnabled?: boolean;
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

export type CheckoutPaymentMethod = 'cod' | 'card' | 'wallet' | 'instapay_manual' | 'bank_transfer';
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

export const THEME_STORE_PROFILES: Record<string, StoreProfile> = {
  'theme-rawnaq': {
    id: 'store-anaka-eg',
    subdomain: 'anaka',
    nameAr: 'متجر الأناقة المصرية',
    nameEn: 'Anaka Egyptian Apparel',
    taglineAr: 'أزياء عصرية من أجود أقطان وكتان مصر — توصيل لجميع المحافظات',
    taglineEn: 'Modern apparel crafted from finest Egyptian Cotton & Linen',
    logoLetterAr: 'أ',
    logoLetterEn: 'A',
    logoUrl: '/anaka-logo.svg',
    whatsappNumber: '201012345678',
    whatsappDisplay: '0101 234 5678',
    supportEmail: 'hello@anaka.matjary.com',
    supportPhone: '01012345678',
    addressAr: '١٨ شارع عباس العقاد، مدينة نصر، القاهرة',
    addressEn: '18 Abbas El-Akkad St, Nasr City, Cairo, Egypt',
    workingHoursAr: 'يومياً من ١٠ صباحاً حتى ١١ مساءً (بتوقيت القاهرة)',
    workingHoursEn: 'Daily 10:00 AM – 11:00 PM (Cairo Time)',
    instapayAddress: 'anaka@instapay',
    bankDetailsAr: 'البنك التجاري الدولي (CIB) — حساب شركة الأناقة للملابس ش.ذ.م.م',
    bankDetailsEn: 'CIB Egypt — Anaka Apparel LLC (Instant verification)',
    freeShippingThresholdPiasters: 100000, // 1,000 EGP
    codFeePiasters: 1500, // 15 EGP
    vatRatePercent: 14,
    pricesIncludeVat: true,
    taxRegistrationNumber: '714-892-301',
    whatsappGreetingAr: 'مرحباً فريق متجر الأناقة، أود الاستفسار عن المنتجات والمقاسات المتاحة.',
    whatsappGreetingEn: 'Hello Anaka team, I would like to inquire about your products and available sizes.',
    maintenancePassword: '1234',
    maintenanceMessageAr: 'نستعد لإطلاق تشكيلة الموسم الجديد خلال ساعات! أدخل كلمة مرور المعاينة للدخول المبكر.',
    maintenanceMessageEn: 'We are preparing our new season drop! Enter the preview password for early access.',
    pixels: {
      metaPixelId: 'META-884120934',
      ga4MeasurementId: 'G-EG94MATJARY',
      tiktokPixelId: 'TT-7731902',
      snapchatPixelId: 'SNAP-551092',
    },
  },
  'theme-baqala': {
    id: 'store-kitchensoso',
    subdomain: 'kitchensoso',
    nameAr: 'Kitchen Soso',
    nameEn: 'Kitchen Soso',
    taglineAr: 'أكل بيتي نظيف وطازج يومياً — توصيل سريع والدفع عند الاستلام متاح',
    taglineEn: 'Clean fresh homemade meals daily with fast delivery and Cash on Delivery',
    logoLetterAr: 'K',
    logoLetterEn: 'K',
    logoUrl: '/kitchen-soso-logo.svg',
    whatsappNumber: '201099887766',
    whatsappDisplay: '0109 988 7766',
    whatsappChatUrl: 'https://wa.me/201099887766',
    supportEmail: 'orders@kitchensoso.matjary.com',
    supportPhone: '01099887766',
    addressAr: 'القاهرة، مصر',
    addressEn: 'Cairo, Egypt',
    workingHoursAr: 'يومياً من ٩ صباحاً حتى ١١ مساءً',
    workingHoursEn: 'Daily 9:00 AM – 11:00 PM',
    instapayAddress: 'kitchensoso@instapay',
    bankDetailsAr: 'البنك الأهلي المصري — حساب كيتشن سوسو للمأكولات',
    bankDetailsEn: 'National Bank of Egypt — Kitchen Soso Foods',
    freeShippingThresholdPiasters: 60000, // 600 EGP
    codFeePiasters: 1000, // 10 EGP
    vatRatePercent: 14,
    pricesIncludeVat: true,
    taxRegistrationNumber: '619-440-118',
    whatsappGreetingAr: 'مرحباً Kitchen Soso، أرغب في طلب مأكولات وحلويات منزلية طازجة.',
    whatsappGreetingEn: 'Hello Kitchen Soso, I would like to place an order for fresh homemade food.',
    maintenancePassword: '1234',
    maintenanceMessageAr: 'جاري تجهيز قائمة الأكلات والحلويات الطازجة لليوم.',
    maintenanceMessageEn: 'Preparing today’s fresh kitchen menu.',
    pixels: {
      metaPixelId: '',
      ga4MeasurementId: '',
      tiktokPixelId: '',
      snapchatPixelId: '',
    },
  },
  'theme-tekno': {
    id: 'store-teknomasr-eg',
    subdomain: 'teknomasr',
    nameAr: 'تكنو مصر للإلكترونيات',
    nameEn: 'TeknoMasr Smart Gadgets',
    taglineAr: 'إكسسوارات أصلية ١٠٠٪ وأجهزة ذكية بضمان رسمي معتمد في مصر',
    taglineEn: '100% Original smart gadgets & accessories with official Egypt warranty',
    logoLetterAr: 'ت',
    logoLetterEn: 'T',
    whatsappNumber: '201012345678',
    whatsappDisplay: '0101 234 5678',
    supportEmail: 'support@teknomasr.matjary.com',
    supportPhone: '01012345678',
    addressAr: 'مول البستان التجاري، وسط البلد، القاهرة',
    addressEn: 'El-Bostan Tech Mall, Downtown Cairo, Egypt',
    workingHoursAr: 'يومياً من ١١ صباحاً حتى ١٠ مساءً',
    workingHoursEn: 'Daily 11:00 AM – 10:00 PM',
    instapayAddress: 'anaka@instapay',
    bankDetailsAr: 'البنك الأهلي المصري — حساب تكنو مصر للتجارة',
    bankDetailsEn: 'National Bank of Egypt — TeknoMasr Trading',
    freeShippingThresholdPiasters: 120000, // 1,200 EGP
    codFeePiasters: 1500,
    vatRatePercent: 14,
    pricesIncludeVat: true,
    taxRegistrationNumber: '802-511-904',
    whatsappGreetingAr: 'مرحباً تكنو مصر، أود الاستفسار عن المواصفات وتفاصيل الضمان.',
    whatsappGreetingEn: 'Hello TeknoMasr, I would like to check gadget specs and warranty coverage.',
    maintenancePassword: '1234',
    maintenanceMessageAr: 'نجهز عروض الجمعة البيضاء التقنية! أدخل كلمة المرور للمعاينة.',
    maintenanceMessageEn: 'Preparing White Friday Tech Deals! Enter password to preview.',
    pixels: {
      metaPixelId: 'META-884120934',
      ga4MeasurementId: 'G-EG94MATJARY',
      tiktokPixelId: 'TT-7731902',
      snapchatPixelId: 'SNAP-551092',
    },
  },
  'theme-sanaa': {
    id: 'store-sanaa-eg',
    subdomain: 'sanaa',
    nameAr: 'دار صنعة للحرف اليدوية',
    nameEn: 'Dar San’a Artisanal Crafts',
    taglineAr: 'جلود طبيعية ومشغولات يدوية وعطور شرقية بأيدي أمهر الحرفيين المصريين',
    taglineEn: 'Hand-stitched leather, brass & oud fragrances by Egyptian master artisans',
    logoLetterAr: 'ص',
    logoLetterEn: 'S',
    whatsappNumber: '201012345678',
    whatsappDisplay: '0101 234 5678',
    supportEmail: 'craft@sanaa.matjary.com',
    supportPhone: '01012345678',
    addressAr: 'شارع المعز لدين الله الفاطمي، خان الخليلي، القاهرة',
    addressEn: 'Al-Muizz Street, Khan El-Khalili, Historic Cairo, Egypt',
    workingHoursAr: 'يومياً من ١٠ صباحاً حتى ١٠ مساءً',
    workingHoursEn: 'Daily 10:00 AM – 10:00 PM',
    instapayAddress: 'anaka@instapay',
    bankDetailsAr: 'بنك QNB مصر — حساب دار صنعة للحرف التراثية',
    bankDetailsEn: 'QNB Egypt — Dar San’a Heritage Crafts',
    freeShippingThresholdPiasters: 90000,
    codFeePiasters: 1500,
    vatRatePercent: 14,
    pricesIncludeVat: true,
    taxRegistrationNumber: '512-309-771',
    whatsappGreetingAr: 'مرحباً دار صنعة، أود الاستفسار عن المشغولات اليدوية وتغليف الهدايا.',
    whatsappGreetingEn: 'Hello Dar San’a, I would like to inquire about custom leather engraving and gift wrapping.',
    maintenancePassword: '1234',
    maintenanceMessageAr: 'نصنع قطعاً فنية جديدة في ورشتنا. أدخل كلمة المرور للمعاينة.',
    maintenanceMessageEn: 'Crafting new limited-edition pieces in our workshop. Enter password to preview.',
    pixels: {
      metaPixelId: 'META-884120934',
      ga4MeasurementId: 'G-EG94MATJARY',
      tiktokPixelId: 'TT-7731902',
      snapchatPixelId: 'SNAP-551092',
    },
  },
  'theme-nawaem': {
    id: 'store-nawaem-eg',
    subdomain: 'nawaem',
    nameAr: 'نواعم للعناية الطبيعية',
    nameEn: 'Nawaem Botanical Beauty',
    taglineAr: 'تركيبات طبيعية آمنة مرخصة للعناية الفائقة بالبشرة والشعر',
    taglineEn: 'Dermatologist-tested natural skincare & haircare made in Egypt',
    logoLetterAr: 'ن',
    logoLetterEn: 'N',
    whatsappNumber: '201012345678',
    whatsappDisplay: '0101 234 5678',
    supportEmail: 'care@nawaem.matjary.com',
    supportPhone: '01012345678',
    addressAr: 'التجمع الخامس، كايرو فيستيفال، القاهرة الجديدة',
    addressEn: '5th Settlement, New Cairo, Egypt',
    workingHoursAr: 'يومياً من ١٠ صباحاً حتى ١١ مساءً',
    workingHoursEn: 'Daily 10:00 AM – 11:00 PM',
    instapayAddress: 'anaka@instapay',
    bankDetailsAr: 'البنك التجاري الدولي (CIB) — نواعم لمستحضرات التجميل',
    bankDetailsEn: 'CIB Egypt — Nawaem Natural Cosmetics',
    freeShippingThresholdPiasters: 85000,
    codFeePiasters: 1500,
    vatRatePercent: 14,
    pricesIncludeVat: true,
    taxRegistrationNumber: '904-118-265',
    whatsappGreetingAr: 'مرحباً نواعم، أرغب في استشارة مجانية لاختيار روتين العناية ببشرتي.',
    whatsappGreetingEn: 'Hello Nawaem, I would love a free skincare routine recommendation.',
    maintenancePassword: '1234',
    maintenanceMessageAr: 'نطلق مجموعة السيروم الطبيعية الجديدة قريباً! أدخلي كلمة المرور للمعاينة.',
    maintenanceMessageEn: 'Launching our new botanical serum line soon! Enter password to preview.',
    pixels: {
      metaPixelId: 'META-884120934',
      ga4MeasurementId: 'G-EG94MATJARY',
      tiktokPixelId: 'TT-7731902',
      snapchatPixelId: 'SNAP-551092',
    },
  },
};

export const DEFAULT_STORE_PROFILE: StoreProfile = THEME_STORE_PROFILES['theme-rawnaq'];

export const DEMO_CATEGORIES: StoreCategory[] = [
  {
    id: 'cat-fashion',
    slug: 'fashion',
    nameAr: 'الأزياء والقطن المصري',
    nameEn: 'Fashion & Egyptian Cotton',
    descriptionAr: 'قمصان وتيشيرتات وبناطيل مصنعة من أجود أقطان جيزة والكتان الطبيعي',
    descriptionEn: 'Shirts, tees, and trousers tailored from Giza cotton and natural linen',
    icon: '👔',
    industry: 'fashion',
    accentHex: '#0F172A',
  },
  {
    id: 'cat-accessories',
    slug: 'handmade',
    nameAr: 'الجلود والمشغولات اليدوية',
    nameEn: 'Leather & Handmade Crafts',
    descriptionAr: 'حقائب ومحافظ جلد طبيعي وشموع عطرية مشغولة يدوياً في خان الخليلي',
    descriptionEn: 'Genuine leather bags, hand-stitched wallets, and artisanal oud candles',
    icon: '👜',
    industry: 'handmade',
    accentHex: '#92400E',
  },
  {
    id: 'cat-beauty',
    slug: 'beauty',
    nameAr: 'العناية بالبشرة والجمال',
    nameEn: 'Skincare & Natural Beauty',
    descriptionAr: 'سيروم فيتامين سي وزبدة الشيا وزيوت طبيعية ١٠٠٪ لنضارة يومية',
    descriptionEn: 'Vitamin C serums, whipped shea butter, and botanical hair elixirs',
    icon: '✨',
    industry: 'beauty',
    accentHex: '#DB2777',
  },
  {
    id: 'cat-electronics',
    slug: 'electronics',
    nameAr: 'الإلكترونيات والأجهزة الذكية',
    nameEn: 'Electronics & Smart Tech',
    descriptionAr: 'سماعات لاسلكية وشواحن GaN سريعة وساعات ذكية بضمان معتمد',
    descriptionEn: 'ANC wireless earbuds, 65W GaN chargers, and smartwatches with warranty',
    icon: '🎧',
    industry: 'electronics',
    accentHex: '#2563EB',
  },
  {
    id: 'cat-grocery',
    slug: 'grocery',
    nameAr: 'البن الفاخر والمنتجات الغذائية',
    nameEn: 'Specialty Coffee & Gourmet',
    descriptionAr: 'بن محمص بالحبهان وعسل سدر جبلي وتمور سيوة الفاخرة',
    descriptionEn: 'Cardamom roasted Turkish coffee, mountain Sidr honey, and Siwa dates',
    icon: '☕',
    industry: 'grocery',
    accentHex: '#16A34A',
  },
];

export const DEMO_COLLECTIONS: StoreCollection[] = [
  {
    slug: 'new-arrivals',
    titleAr: 'وصل حديثاً — تشكيلة ٢٠٢٦',
    titleEn: 'New Arrivals — 2026 Collection',
    subtitleAr: 'أحدث المنتجات المختارة بعناية بجودة فائقة وتوصيل سريع لجميع المحافظات',
    subtitleEn: 'Freshly curated pieces with fast nationwide delivery across Egypt',
    badgeAr: 'تشكيلة جديدة',
    badgeEn: 'New Drop',
  },
  {
    slug: 'daily-deals',
    titleAr: 'عروض التوفير اليومية',
    titleEn: 'Daily Value Deals',
    subtitleAr: 'خصومات حقيقية حتى ٢٥٪ مع إمكانية الدفع عند الاستلام',
    subtitleEn: 'Up to 25% off best-selling essentials with Cash on Delivery',
    badgeAr: 'خصم حصري',
    badgeEn: 'Hot Offers',
  },
  {
    slug: 'best-sellers',
    titleAr: 'الأكثر مبيعاً في مصر',
    titleEn: 'Egypt Best Sellers',
    subtitleAr: 'المنتجات الأعلى تقييماً والأكثر طلباً من عملائنا في القاهرة والمحافظات',
    subtitleEn: 'Top-rated customer favorites across Cairo, Alexandria, and all 27 governorates',
    badgeAr: 'الأكثر طلباً',
    badgeEn: 'Top Rated',
  },
  {
    slug: 'egyptian-cotton',
    titleAr: 'تشكيلة القطن والكتان المصري',
    titleEn: '100% Egyptian Cotton & Linen',
    subtitleAr: 'نعومة فائقة وتهوية مثالية لأجواء مصر طوال العام',
    subtitleEn: 'Breathable luxury woven from authentic long-staple Egyptian fibers',
    badgeAr: 'صُنع في مصر',
    badgeEn: 'Made in Egypt',
  },
];

export const DEMO_NAV_MENU: StoreNavItem[] = [
  {
    labelAr: 'الرئيسية',
    labelEn: 'Home',
    url: '/',
  },
  {
    labelAr: 'تسوق الأقسام',
    labelEn: 'Categories',
    url: '/products',
    children: [
      { labelAr: 'الأزياء والقطن المصري', labelEn: 'Fashion & Egyptian Cotton', url: '/collections/fashion' },
      { labelAr: 'الجلود والمشغولات اليدوية', labelEn: 'Leather & Handmade', url: '/collections/handmade' },
      { labelAr: 'العناية بالبشرة والجمال', labelEn: 'Skincare & Beauty', url: '/collections/beauty' },
      { labelAr: 'الإلكترونيات والأجهزة الذكية', labelEn: 'Electronics & Gadgets', url: '/collections/electronics' },
      { labelAr: 'البن والمنتجات الغذائية', labelEn: 'Coffee & Gourmet Grocery', url: '/collections/grocery' },
    ],
  },
  {
    labelAr: 'المجموعات والعروض',
    labelEn: 'Collections & Deals',
    url: '/collections/new-arrivals',
    children: [
      { labelAr: 'وصل حديثاً ٢٠٢٦', labelEn: 'New Arrivals 2026', url: '/collections/new-arrivals' },
      { labelAr: 'عروض التوفير اليومية', labelEn: 'Daily Value Deals', url: '/collections/daily-deals' },
      { labelAr: 'الأكثر مبيعاً', labelEn: 'Best Sellers', url: '/collections/best-sellers' },
      { labelAr: 'القطن المصري ١٠٠٪', labelEn: '100% Egyptian Cotton', url: '/collections/egyptian-cotton' },
    ],
  },
  {
    labelAr: 'جميع المنتجات',
    labelEn: 'All Products',
    url: '/products',
  },
  {
    labelAr: 'عن المتجر',
    labelEn: 'About & Help',
    url: '/pages/about',
    children: [
      { labelAr: 'قصتنا', labelEn: 'About Us', url: '/pages/about' },
      { labelAr: 'الأسئلة الشائعة', labelEn: 'FAQ', url: '/pages/faq' },
      { labelAr: 'تواصل معنا', labelEn: 'Contact Us', url: '/pages/contact' },
      { labelAr: 'سياسة الاستبدال والاسترجاع', labelEn: 'Return Policy (14 Days)', url: '/pages/return-policy' },
    ],
  },
];

export const DISCOUNT_RULES: DiscountCodeRule[] = [
  {
    code: 'WELCOME10',
    type: 'percentage',
    value: 10,
    minOrderPiasters: 20000, // 200 EGP
    titleAr: 'خصم ترحيبي ١٠٪ على إجمالي المنتجات',
    titleEn: '10% Welcome Discount on items subtotal',
  },
  {
    code: 'FREESHIP',
    type: 'free_shipping',
    value: 0,
    minOrderPiasters: 0,
    titleAr: 'شحن مجاني لجميع محافظات مصر',
    titleEn: 'Free Shipping across all 27 Egyptian governorates',
  },
  {
    code: 'EGP50',
    type: 'fixed_amount',
    value: 5000, // 50 EGP in piasters
    minOrderPiasters: 30000, // 300 EGP
    titleAr: 'خصم فوري ٥٠ ج.م للطلبات فوق ٣٠٠ ج.م',
    titleEn: 'Instant EGP 50 off orders above EGP 300',
  },
];

export const DEMO_PRODUCTS: StoreProduct[] = [
  {
    id: 'prod-1',
    slug: 'egyptian-cotton-oxford-shirt',
    titleAr: 'قميص أكسفورد من القطن المصري الفاخر',
    titleEn: 'Premium Egyptian Cotton Oxford Shirt',
    descriptionAr:
      'قميص كلاسيكي عصري منسوج من القطن المصري طويل التيلة ١٠٠٪، يتميز بنعومة فائقة وتهوية ممتازة تناسب أجواء العمل والخروجات اليومية في مصر. متوفر بألوان أبيض ناصع وأزرق سماوي وكحلي مع خياطة مزدوجة متينة.',
    descriptionEn:
      'Tailored Oxford shirt woven from 100% long-staple Egyptian cotton. Breathable, crisp, and durable for year-round Cairo comfort. Available in Crisp White, Sky Blue, and Classic Navy.',
    categoryId: 'cat-fashion',
    collectionSlugs: ['new-arrivals', 'best-sellers', 'egyptian-cotton', 'daily-deals'],
    tags: ['قميص', 'القطن', 'قطن مصري', 'أبيض', 'ملابس رجالي', 'shirt', 'cotton', 'white'],
    industry: 'fashion',
    status: 'active',
    isFeatured: true,
    soldCount: 342,
    createdAt: '2026-10-28T10:00:00Z',
    optionDefinitions: [
      {
        key: 'Color',
        nameAr: 'اللون',
        nameEn: 'Color',
        values: [
          { valueEn: 'White', valueAr: 'أبيض', colorHex: '#F8FAFC' },
          { valueEn: 'Sky Blue', valueAr: 'أزرق سماوي', colorHex: '#93C5FD' },
          { valueEn: 'Navy', valueAr: 'كحلي', colorHex: '#1E3A8A' },
        ],
      },
      {
        key: 'Size',
        nameAr: 'المقاس',
        nameEn: 'Size',
        values: [
          { valueEn: 'M', valueAr: 'M' },
          { valueEn: 'L', valueAr: 'L' },
          { valueEn: 'XL', valueAr: 'XL' },
        ],
      },
    ],
    images: [
      {
        id: 'img-p1-1',
        url: createProductArtwork({
          bgFrom: '#EFF6FF',
          bgTo: '#DBEAFE',
          accent: '#0F172A',
          icon: '👔',
          labelAr: 'قميص قطن مصري أبيض',
          labelEn: '100% Egyptian Cotton Shirt',
          badge: 'GIZA COTTON 100%',
        }),
        altAr: 'قميص أكسفورد قطن مصري أبيض - عرض أمامي',
        altEn: 'Premium Egyptian Cotton Oxford Shirt in White - Front View',
      },
      {
        id: 'img-p1-2',
        url: createProductArtwork({
          bgFrom: '#E0F2FE',
          bgTo: '#BAE6FD',
          accent: '#0284C7',
          icon: '👕',
          labelAr: 'تفاصيل نسيج القطن الطويل التيلة',
          labelEn: 'Sky Blue Weave & Collar Detail',
          badge: 'BREATHABLE WEAVE',
        }),
        altAr: 'قميص أكسفورد قطن مصري أزرق سماوي - تفاصيل القماش',
        altEn: 'Egyptian Cotton Oxford Shirt in Sky Blue - Fabric Detail',
      },
      {
        id: 'img-p1-3',
        url: createProductArtwork({
          bgFrom: '#E2E8F0',
          bgTo: '#CBD5E1',
          accent: '#1E3A8A',
          icon: '🧥',
          labelAr: 'إصدار اللون الكحلي الكلاسيكي',
          labelEn: 'Classic Navy Tailored Fit',
          badge: 'TAILORED IN EGYPT',
        }),
        altAr: 'قميص أكسفورد قطن مصري كحلي',
        altEn: 'Egyptian Cotton Oxford Shirt in Classic Navy',
      },
    ],
    variants: [
      {
        id: 'var-p1-white-m',
        sku: 'ANK-SHIRT-WHT-M',
        pricePiasters: 64900,
        compareAtPricePiasters: 85000,
        stockQty: 18,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 350,
        options: { Color: 'White', Size: 'M' },
        optionsAr: { Color: 'أبيض', Size: 'M' },
      },
      {
        id: 'var-p1-white-l',
        sku: 'ANK-SHIRT-WHT-L',
        pricePiasters: 64900,
        compareAtPricePiasters: 85000,
        stockQty: 24,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 370,
        options: { Color: 'White', Size: 'L' },
        optionsAr: { Color: 'أبيض', Size: 'L' },
      },
      {
        id: 'var-p1-white-xl',
        sku: 'ANK-SHIRT-WHT-XL',
        pricePiasters: 67900,
        compareAtPricePiasters: 85000,
        stockQty: 0, // Out of stock variant to demonstrate disabled out-of-stock state
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 390,
        options: { Color: 'White', Size: 'XL' },
        optionsAr: { Color: 'أبيض', Size: 'XL' },
      },
      {
        id: 'var-p1-sky-m',
        sku: 'ANK-SHIRT-SKY-M',
        pricePiasters: 64900,
        compareAtPricePiasters: 85000,
        stockQty: 14,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 350,
        options: { Color: 'Sky Blue', Size: 'M' },
        optionsAr: { Color: 'أزرق سماوي', Size: 'M' },
      },
      {
        id: 'var-p1-sky-l',
        sku: 'ANK-SHIRT-SKY-L',
        pricePiasters: 64900,
        compareAtPricePiasters: 85000,
        stockQty: 3, // Low stock variant
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 370,
        options: { Color: 'Sky Blue', Size: 'L' },
        optionsAr: { Color: 'أزرق سماوي', Size: 'L' },
      },
      {
        id: 'var-p1-sky-xl',
        sku: 'ANK-SHIRT-SKY-XL',
        pricePiasters: 67900,
        compareAtPricePiasters: 85000,
        stockQty: 9,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 390,
        options: { Color: 'Sky Blue', Size: 'XL' },
        optionsAr: { Color: 'أزرق سماوي', Size: 'XL' },
      },
      {
        id: 'var-p1-navy-m',
        sku: 'ANK-SHIRT-NVY-M',
        pricePiasters: 64900,
        compareAtPricePiasters: 85000,
        stockQty: 11,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 350,
        options: { Color: 'Navy', Size: 'M' },
        optionsAr: { Color: 'كحلي', Size: 'M' },
      },
      {
        id: 'var-p1-navy-l',
        sku: 'ANK-SHIRT-NVY-L',
        pricePiasters: 64900,
        compareAtPricePiasters: 85000,
        stockQty: 16,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 370,
        options: { Color: 'Navy', Size: 'L' },
        optionsAr: { Color: 'كحلي', Size: 'L' },
      },
      {
        id: 'var-p1-navy-xl',
        sku: 'ANK-SHIRT-NVY-XL',
        pricePiasters: 67900,
        compareAtPricePiasters: 85000,
        stockQty: 7,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 390,
        options: { Color: 'Navy', Size: 'XL' },
        optionsAr: { Color: 'كحلي', Size: 'XL' },
      },
    ],
    specs: [
      { labelAr: 'الخامة', labelEn: 'Material', valueAr: '١٠٠٪ قطن مصري طويل التيلة (جيزة)', valueEn: '100% Long-Staple Giza Egyptian Cotton' },
      { labelAr: 'القصة', labelEn: 'Fit', valueAr: 'قصة مريحة عصرية (Regular Tailored)', valueEn: 'Regular Tailored Fit' },
      { labelAr: 'بلد الصنع', labelEn: 'Origin', valueAr: 'المحلة الكبرى، مصر', valueEn: 'El Mahalla El Kubra, Egypt' },
      { labelAr: 'تعليمات الغسيل', labelEn: 'Care', valueAr: 'غسيل بارد ٣٠ درجة — سهل الكي', valueEn: 'Machine wash cold 30°C — Easy iron' },
    ],
  },
  {
    id: 'prod-2',
    slug: 'giza-cotton-oversized-tshirt',
    titleAr: 'تيشيرت أوفرسايز قطن جيزة ٨٦ الثقيل',
    titleEn: 'Giza 86 Heavyweight Oversized Tee',
    descriptionAr:
      'تيشيرت عصري مصنوع من قطن جيزة ٨٦ المصري بوزن ٢٤٠ جرام/متر مربع لا ينكمش ولا يوبر بعد الغسيل. متوفر باللون الأسود والأبيض والبيج الرملي.',
    descriptionEn:
      '240 GSM heavyweight oversized t-shirt spun from authentic Giza 86 Egyptian cotton. Pre-shrunk, ultra-soft collar rib, built for everyday streetwear.',
    categoryId: 'cat-fashion',
    collectionSlugs: ['new-arrivals', 'best-sellers', 'egyptian-cotton'],
    tags: ['تيشيرت', 'القطن', 'قطن جيزة', 'أبيض', 'أسود', 'tshirt', 'tee', 'oversized'],
    industry: 'fashion',
    status: 'active',
    isFeatured: true,
    soldCount: 518,
    createdAt: '2026-10-25T14:00:00Z',
    optionDefinitions: [
      {
        key: 'Color',
        nameAr: 'اللون',
        nameEn: 'Color',
        values: [
          { valueEn: 'Black', valueAr: 'أسود', colorHex: '#0F172A' },
          { valueEn: 'White', valueAr: 'أبيض', colorHex: '#FFFFFF' },
          { valueEn: 'Sand', valueAr: 'بيج رملي', colorHex: '#D6C7B2' },
        ],
      },
      {
        key: 'Size',
        nameAr: 'المقاس',
        nameEn: 'Size',
        values: [
          { valueEn: 'S', valueAr: 'S' },
          { valueEn: 'M', valueAr: 'M' },
          { valueEn: 'L', valueAr: 'L' },
          { valueEn: 'XL', valueAr: 'XL' },
        ],
      },
    ],
    images: [
      {
        id: 'img-p2-1',
        url: createProductArtwork({
          bgFrom: '#F1F5F9',
          bgTo: '#E2E8F0',
          accent: '#10B981',
          icon: '👕',
          labelAr: 'تيشيرت قطن جيزة ٨٦',
          labelEn: '240 GSM Giza 86 Tee',
          badge: 'BEST SELLER',
        }),
        altAr: 'تيشيرت أوفرسايز قطن جيزة ٨٦',
        altEn: 'Giza 86 Heavyweight Oversized Tee',
      },
    ],
    variants: [
      {
        id: 'var-p2-blk-s',
        sku: 'ANK-TEE-BLK-S',
        pricePiasters: 39900,
        compareAtPricePiasters: 49900,
        stockQty: 20,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 280,
        options: { Color: 'Black', Size: 'S' },
        optionsAr: { Color: 'أسود', Size: 'S' },
      },
      {
        id: 'var-p2-blk-m',
        sku: 'ANK-TEE-BLK-M',
        pricePiasters: 39900,
        compareAtPricePiasters: 49900,
        stockQty: 35,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 290,
        options: { Color: 'Black', Size: 'M' },
        optionsAr: { Color: 'أسود', Size: 'M' },
      },
      {
        id: 'var-p2-blk-l',
        sku: 'ANK-TEE-BLK-L',
        pricePiasters: 39900,
        compareAtPricePiasters: 49900,
        stockQty: 28,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 300,
        options: { Color: 'Black', Size: 'L' },
        optionsAr: { Color: 'أسود', Size: 'L' },
      },
      {
        id: 'var-p2-blk-xl',
        sku: 'ANK-TEE-BLK-XL',
        pricePiasters: 39900,
        compareAtPricePiasters: 49900,
        stockQty: 12,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 310,
        options: { Color: 'Black', Size: 'XL' },
        optionsAr: { Color: 'أسود', Size: 'XL' },
      },
      {
        id: 'var-p2-wht-m',
        sku: 'ANK-TEE-WHT-M',
        pricePiasters: 39900,
        compareAtPricePiasters: 49900,
        stockQty: 22,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 290,
        options: { Color: 'White', Size: 'M' },
        optionsAr: { Color: 'أبيض', Size: 'M' },
      },
      {
        id: 'var-p2-wht-l',
        sku: 'ANK-TEE-WHT-L',
        pricePiasters: 39900,
        compareAtPricePiasters: 49900,
        stockQty: 19,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 300,
        options: { Color: 'White', Size: 'L' },
        optionsAr: { Color: 'أبيض', Size: 'L' },
      },
      {
        id: 'var-p2-snd-m',
        sku: 'ANK-TEE-SND-M',
        pricePiasters: 39900,
        compareAtPricePiasters: 49900,
        stockQty: 15,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 290,
        options: { Color: 'Sand', Size: 'M' },
        optionsAr: { Color: 'بيج رملي', Size: 'M' },
      },
      {
        id: 'var-p2-snd-l',
        sku: 'ANK-TEE-SND-L',
        pricePiasters: 39900,
        compareAtPricePiasters: 49900,
        stockQty: 10,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 300,
        options: { Color: 'Sand', Size: 'L' },
        optionsAr: { Color: 'بيج رملي', Size: 'L' },
      },
    ],
    specs: [
      { labelAr: 'الوزن النسيجي', labelEn: 'Fabric Weight', valueAr: '٢٤٠ جرام قطن جيزة ٨٦ معالج ضد الانكماش', valueEn: '240 GSM Pre-shrunk Giza 86 Cotton' },
      { labelAr: 'التصميم', labelEn: 'Cut', valueAr: 'أوفرسايز مريح للجنسين', valueEn: 'Unisex Relaxed Oversized Fit' },
    ],
  },
  {
    id: 'prod-3',
    slug: 'natural-linen-summer-shirt',
    titleAr: 'قميص كتان طبيعي خفيف للصيف والساحل',
    titleEn: 'Breezy Natural Linen Coastal Shirt',
    descriptionAr:
      'قميص كتان طبيعي ممزوج بالقطن المصري البارد، مثالي لأيام الصيف والساحل الشمالي. ملمس ناعم ومظهر أنيق مع ياقة عصرية.',
    descriptionEn:
      'Lightweight natural linen blended with Egyptian cotton for effortless North Coast & Cairo summer days.',
    categoryId: 'cat-fashion',
    collectionSlugs: ['new-arrivals', 'egyptian-cotton'],
    tags: ['قميص', 'كتان', 'صيفي', 'أبيض', 'بيج', 'linen', 'shirt'],
    industry: 'fashion',
    status: 'active',
    isFeatured: true,
    soldCount: 210,
    createdAt: '2026-10-22T09:00:00Z',
    optionDefinitions: [
      {
        key: 'Color',
        nameAr: 'اللون',
        nameEn: 'Color',
        values: [
          { valueEn: 'White', valueAr: 'أبيض', colorHex: '#FFFFFF' },
          { valueEn: 'Olive', valueAr: 'زيتي', colorHex: '#4D7C0F' },
        ],
      },
      {
        key: 'Size',
        nameAr: 'المقاس',
        nameEn: 'Size',
        values: [
          { valueEn: 'M', valueAr: 'M' },
          { valueEn: 'L', valueAr: 'L' },
          { valueEn: 'XL', valueAr: 'XL' },
        ],
      },
    ],
    images: [
      {
        id: 'img-p3-1',
        url: createProductArtwork({
          bgFrom: '#ECFCCB',
          bgTo: '#FEF9C3',
          accent: '#4D7C0F',
          icon: '🌿',
          labelAr: 'قميص كتان طبيعي بارد',
          labelEn: 'Natural Linen Coastal Shirt',
          badge: 'LINEN & COTTON',
        }),
        altAr: 'قميص كتان طبيعي خفيف',
        altEn: 'Breezy Natural Linen Coastal Shirt',
      },
    ],
    variants: [
      {
        id: 'var-p3-wht-m',
        sku: 'ANK-LIN-WHT-M',
        pricePiasters: 74900,
        compareAtPricePiasters: 92000,
        stockQty: 14,
        lowStockThreshold: 4,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 310,
        options: { Color: 'White', Size: 'M' },
        optionsAr: { Color: 'أبيض', Size: 'M' },
      },
      {
        id: 'var-p3-wht-l',
        sku: 'ANK-LIN-WHT-L',
        pricePiasters: 74900,
        compareAtPricePiasters: 92000,
        stockQty: 19,
        lowStockThreshold: 4,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 320,
        options: { Color: 'White', Size: 'L' },
        optionsAr: { Color: 'أبيض', Size: 'L' },
      },
      {
        id: 'var-p3-olv-l',
        sku: 'ANK-LIN-OLV-L',
        pricePiasters: 74900,
        compareAtPricePiasters: 92000,
        stockQty: 11,
        lowStockThreshold: 4,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 320,
        options: { Color: 'Olive', Size: 'L' },
        optionsAr: { Color: 'زيتي', Size: 'L' },
      },
      {
        id: 'var-p3-olv-xl',
        sku: 'ANK-LIN-OLV-XL',
        pricePiasters: 74900,
        compareAtPricePiasters: 92000,
        stockQty: 8,
        lowStockThreshold: 4,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 340,
        options: { Color: 'Olive', Size: 'XL' },
        optionsAr: { Color: 'زيتي', Size: 'XL' },
      },
    ],
    specs: [
      { labelAr: 'النسيج', labelEn: 'Blend', valueAr: '٦٥٪ كتان طبيعي + ٣٥٪ قطن مصري', valueEn: '65% Natural Linen, 35% Egyptian Cotton' },
    ],
  },
  {
    id: 'prod-4',
    slug: 'stretch-cotton-chino-trousers',
    titleAr: 'بنطلون تشينو قطن مصري مرن',
    titleEn: 'Stretch Egyptian Cotton Chino Trousers',
    descriptionAr:
      'بنطلون تشينو أنيق بخامة قطن مصري مع نسبة ليكرا ٢٪ لمرونة وحرية حركة طوال اليوم، مناسب للعمل والمناسبات.',
    descriptionEn:
      'Smart-casual tailored chinos woven from Egyptian cotton twill with 2% elastane for all-day comfort.',
    categoryId: 'cat-fashion',
    collectionSlugs: ['best-sellers', 'egyptian-cotton', 'daily-deals'],
    tags: ['بنطلون', 'تشينو', 'القطن', 'ملابس', 'chino', 'pants', 'trousers'],
    industry: 'fashion',
    status: 'active',
    isFeatured: true,
    soldCount: 276,
    createdAt: '2026-10-19T12:00:00Z',
    optionDefinitions: [
      {
        key: 'Color',
        nameAr: 'اللون',
        nameEn: 'Color',
        values: [
          { valueEn: 'Khaki', valueAr: 'كاكي', colorHex: '#C2B280' },
          { valueEn: 'Navy', valueAr: 'كحلي', colorHex: '#1E3A8A' },
        ],
      },
      {
        key: 'Size',
        nameAr: 'المقاس',
        nameEn: 'Size',
        values: [
          { valueEn: 'M', valueAr: '32 (M)' },
          { valueEn: 'L', valueAr: '34 (L)' },
          { valueEn: 'XL', valueAr: '36 (XL)' },
        ],
      },
    ],
    images: [
      {
        id: 'img-p4-1',
        url: createProductArtwork({
          bgFrom: '#FEF3C7',
          bgTo: '#FDE68A',
          accent: '#92400E',
          icon: '👖',
          labelAr: 'بنطلون تشينو قطن مرن',
          labelEn: 'Stretch Cotton Chinos',
          badge: 'FLEX COMFORT',
        }),
        altAr: 'بنطلون تشينو قطن مصري مرن',
        altEn: 'Stretch Egyptian Cotton Chino Trousers',
      },
    ],
    variants: [
      {
        id: 'var-p4-khk-m',
        sku: 'ANK-CHN-KHK-32',
        pricePiasters: 79900,
        compareAtPricePiasters: 99000,
        stockQty: 16,
        lowStockThreshold: 4,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 480,
        options: { Color: 'Khaki', Size: 'M' },
        optionsAr: { Color: 'كاكي', Size: '32 (M)' },
      },
      {
        id: 'var-p4-khk-l',
        sku: 'ANK-CHN-KHK-34',
        pricePiasters: 79900,
        compareAtPricePiasters: 99000,
        stockQty: 22,
        lowStockThreshold: 4,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 500,
        options: { Color: 'Khaki', Size: 'L' },
        optionsAr: { Color: 'كاكي', Size: '34 (L)' },
      },
      {
        id: 'var-p4-nvy-l',
        sku: 'ANK-CHN-NVY-34',
        pricePiasters: 79900,
        compareAtPricePiasters: 99000,
        stockQty: 14,
        lowStockThreshold: 4,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 500,
        options: { Color: 'Navy', Size: 'L' },
        optionsAr: { Color: 'كحلي', Size: '34 (L)' },
      },
      {
        id: 'var-p4-nvy-xl',
        sku: 'ANK-CHN-NVY-36',
        pricePiasters: 79900,
        compareAtPricePiasters: 99000,
        stockQty: 9,
        lowStockThreshold: 4,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 520,
        options: { Color: 'Navy', Size: 'XL' },
        optionsAr: { Color: 'كحلي', Size: '36 (XL)' },
      },
    ],
    specs: [
      { labelAr: 'الخامة', labelEn: 'Fabric', valueAr: '٩٨٪ قطن تويل مصري + ٢٪ ليكرا', valueEn: '98% Egyptian Cotton Twill, 2% Elastane' },
    ],
  },
  {
    id: 'prod-5',
    slug: 'khan-khalili-leather-wallet',
    titleAr: 'محفظة جلد طبيعي مشغولة يدوياً — خان الخليلي',
    titleEn: 'Hand-Stitched Khan El-Khalili Leather Wallet',
    descriptionAr:
      'محفظة رجالية أنيقة مصنوعة يدوياً من الجلد البقري الطبيعي ١٠٠٪ المدبوغ نباتياً في مصر، تتسع لـ ٨ بطاقات بنكية ونقود ورقية مع علبة هدايا فاخرة.',
    descriptionEn:
      'Full-grain vegetable-tanned Egyptian leather bifold wallet hand-stitched by Khan El-Khalili artisans. Holds 8 cards + bills, packed in a gift box.',
    categoryId: 'cat-accessories',
    collectionSlugs: ['new-arrivals', 'best-sellers'],
    tags: ['محفظة', 'جلد طبيعي', 'يدوي', 'خان الخليلي', 'هدية', 'wallet', 'leather', 'handmade'],
    industry: 'handmade',
    status: 'active',
    isFeatured: true,
    soldCount: 412,
    createdAt: '2026-10-26T16:00:00Z',
    optionDefinitions: [
      {
        key: 'Color',
        nameAr: 'اللون',
        nameEn: 'Color',
        values: [
          { valueEn: 'Tan Brown', valueAr: 'هافان جملي', colorHex: '#B45309' },
          { valueEn: 'Espresso', valueAr: 'بني داكن', colorHex: '#451A03' },
        ],
      },
    ],
    images: [
      {
        id: 'img-p5-1',
        url: createProductArtwork({
          bgFrom: '#FEF3C7',
          bgTo: '#FDE68A',
          accent: '#92400E',
          icon: '👜',
          labelAr: 'محفظة جلد طبيعي يدوية',
          labelEn: 'Full-Grain Leather Wallet',
          badge: 'HANDCRAFTED',
        }),
        altAr: 'محفظة جلد طبيعي مشغولة يدوياً',
        altEn: 'Hand-Stitched Khan El-Khalili Leather Wallet',
      },
    ],
    variants: [
      {
        id: 'var-p5-tan',
        sku: 'SNA-WLT-TAN',
        pricePiasters: 45000,
        compareAtPricePiasters: 58000,
        stockQty: 30,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 180,
        options: { Color: 'Tan Brown' },
        optionsAr: { Color: 'هافان جملي' },
      },
      {
        id: 'var-p5-esp',
        sku: 'SNA-WLT-ESP',
        pricePiasters: 45000,
        compareAtPricePiasters: 58000,
        stockQty: 21,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 180,
        options: { Color: 'Espresso' },
        optionsAr: { Color: 'بني داكن' },
      },
    ],
    specs: [
      { labelAr: 'الجلد', labelEn: 'Leather', valueAr: 'جلد بقري طبيعي ١٠٠٪ بضمان ٣ سنوات', valueEn: '100% Full-Grain Leather — 3-Year Warranty' },
      { labelAr: 'التغليف', labelEn: 'Packaging', valueAr: 'علبة هدايا خشبية فاخرة', valueEn: 'Artisanal Gift Box Included' },
    ],
  },
  {
    id: 'prod-6',
    slug: 'oud-amber-artisanal-candle',
    titleAr: 'شمعة صويا طبيعية برائحة العود الملكي والعنبر',
    titleEn: 'Royal Oud & Amber Natural Soy Candle',
    descriptionAr:
      'شمعة معطرة مصبوبة يدوياً من شمع الصويا الطبيعي ١٠٠٪ وفتيل قطن مصري برائحة العود الشرقية الدافئة والعنبر، تدوم لأكثر من ٤٥ ساعة.',
    descriptionEn:
      'Hand-poured 100% natural soy wax candle with an Egyptian cotton wick, infused with warm Royal Oud & Amber essential oils (45+ hours burn time).',
    categoryId: 'cat-accessories',
    collectionSlugs: ['new-arrivals', 'daily-deals'],
    tags: ['شمعة', 'عود', 'عنبر', 'عطري', 'ديكور', 'candle', 'oud', 'handmade'],
    industry: 'handmade',
    status: 'active',
    isFeatured: true,
    soldCount: 189,
    createdAt: '2026-10-20T15:00:00Z',
    optionDefinitions: [
      {
        key: 'Size',
        nameAr: 'الحجم',
        nameEn: 'Size',
        values: [
          { valueEn: '250g', valueAr: '٢٥٠ جرام (٤٥ ساعة)' },
          { valueEn: '450g', valueAr: '٤٥٠ جرام (٨٠ ساعة - فتيل مزدوج)' },
        ],
      },
    ],
    images: [
      {
        id: 'img-p6-1',
        url: createProductArtwork({
          bgFrom: '#FFEDD5',
          bgTo: '#FED7AA',
          accent: '#C2410C',
          icon: '🕯️',
          labelAr: 'شمعة العود الملكي والعنبر',
          labelEn: 'Royal Oud & Amber Soy Candle',
          badge: 'NATURAL SOY WAX',
        }),
        altAr: 'شمعة صويا طبيعية برائحة العود الملكي والعنبر',
        altEn: 'Royal Oud & Amber Natural Soy Candle',
      },
    ],
    variants: [
      {
        id: 'var-p6-250',
        sku: 'SNA-CND-250',
        pricePiasters: 32000,
        compareAtPricePiasters: 39000,
        stockQty: 26,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 420,
        options: { Size: '250g' },
        optionsAr: { Size: '٢٥٠ جرام (٤٥ ساعة)' },
      },
      {
        id: 'var-p6-450',
        sku: 'SNA-CND-450',
        pricePiasters: 52000,
        compareAtPricePiasters: 64000,
        stockQty: 14,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 720,
        options: { Size: '450g' },
        optionsAr: { Size: '٤٥٠ جرام (٨٠ ساعة - فتيل مزدوج)' },
      },
    ],
    specs: [
      { labelAr: 'المكونات', labelEn: 'Ingredients', valueAr: 'شمع صويا طبيعي + زيوت عطرية خالية من البارابين', valueEn: '100% Soy Wax + Paraben-free Oils' },
    ],
  },
  {
    id: 'prod-7',
    slug: 'vitamin-c-hyaluronic-glow-serum',
    titleAr: 'سيروم فيتامين سي ١٥٪ وحمض الهيالورونيك للنضارة',
    titleEn: '15% Vitamin C + Hyaluronic Acid Glow Serum',
    descriptionAr:
      'سيروم طبيعي خفيف سريع الامتصاص لتوحيد لون البشرة ومنحها إشراقة فورية وترطيباً عميقاً. مرخص من هيئة الدواء المصرية ومناسب لجميع أنواع البشرة.',
    descriptionEn:
      'EDA-registered brightening facial serum combining stabilized 15% Vitamin C, Hyaluronic Acid, and Vitamin E for radiant, hydrated skin.',
    categoryId: 'cat-beauty',
    collectionSlugs: ['new-arrivals', 'best-sellers', 'daily-deals'],
    tags: ['سيروم', 'فيتامين سي', 'بشرة', 'ترطيب', 'نضارة', 'serum', 'vitamin c', 'skincare'],
    industry: 'beauty',
    status: 'active',
    isFeatured: true,
    soldCount: 645,
    createdAt: '2026-10-29T11:30:00Z',
    optionDefinitions: [
      {
        key: 'Size',
        nameAr: 'الحجم',
        nameEn: 'Size',
        values: [
          { valueEn: '30ml', valueAr: '٣٠ مل' },
          { valueEn: '60ml', valueAr: '٦٠ مل (عبوة التوفير)' },
        ],
      },
    ],
    images: [
      {
        id: 'img-p7-1',
        url: createProductArtwork({
          bgFrom: '#FCE7F3',
          bgTo: '#FBCFE8',
          accent: '#DB2777',
          icon: '✨',
          labelAr: 'سيروم فيتامين سي ١٥٪',
          labelEn: 'Vitamin C + Hyaluronic Serum',
          badge: 'DERMATOLOGIST TESTED',
        }),
        altAr: 'سيروم فيتامين سي ١٥٪ وحمض الهيالورونيك',
        altEn: '15% Vitamin C + Hyaluronic Acid Glow Serum',
      },
    ],
    variants: [
      {
        id: 'var-p7-30',
        sku: 'NWM-SRM-30ML',
        pricePiasters: 34500,
        compareAtPricePiasters: 42000,
        stockQty: 42,
        lowStockThreshold: 8,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 140,
        options: { Size: '30ml' },
        optionsAr: { Size: '٣٠ مل' },
      },
      {
        id: 'var-p7-60',
        sku: 'NWM-SRM-60ML',
        pricePiasters: 58000,
        compareAtPricePiasters: 74000,
        stockQty: 19,
        lowStockThreshold: 6,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 240,
        options: { Size: '60ml' },
        optionsAr: { Size: '٦٠ مل (عبوة التوفير)' },
      },
    ],
    specs: [
      { labelAr: 'الترخيص', labelEn: 'Approval', valueAr: 'مسجل بهيئة الدواء المصرية — خالٍ من الكحول والعطور', valueEn: 'EDA Registered — Fragrance & Alcohol Free' },
    ],
  },
  {
    id: 'prod-8',
    slug: 'whipped-shea-argan-body-butter',
    titleAr: 'زبدة الشيا الطبيعية المخفوقة بزيت الأرجان',
    titleEn: 'Whipped Raw Shea & Argan Body Butter',
    descriptionAr:
      'ترطيب مكثف يدوم ٢٤ ساعة للبشرة الجافة بتركيبة زبدة الشيا الأفريقية الخام وزيت الأرجان المغربي ولمسة فانيليا هادئة.',
    descriptionEn:
      '24-hour deep moisture care whipped from unrefined raw Shea Butter, organic Argan oil, and warm vanilla bean.',
    categoryId: 'cat-beauty',
    collectionSlugs: ['new-arrivals'],
    tags: ['زبدة الشيا', 'ترطيب', 'عناية', 'طبيعي', 'shea', 'beauty', 'skincare'],
    industry: 'beauty',
    status: 'active',
    isFeatured: true,
    soldCount: 295,
    createdAt: '2026-10-18T10:00:00Z',
    optionDefinitions: [
      {
        key: 'Size',
        nameAr: 'الحجم',
        nameEn: 'Size',
        values: [{ valueEn: '200g', valueAr: '٢٠٠ جرام' }],
      },
    ],
    images: [
      {
        id: 'img-p8-1',
        url: createProductArtwork({
          bgFrom: '#FDF2F8',
          bgTo: '#FCE7F3',
          accent: '#EC4899',
          icon: '🌸',
          labelAr: 'زبدة الشيا والأرجان الطبيعية',
          labelEn: 'Whipped Shea & Argan Butter',
          badge: '100% BOTANICAL',
        }),
        altAr: 'زبدة الشيا الطبيعية المخفوقة بزيت الأرجان',
        altEn: 'Whipped Raw Shea & Argan Body Butter',
      },
    ],
    variants: [
      {
        id: 'var-p8-200',
        sku: 'NWM-SHEA-200',
        pricePiasters: 28500,
        compareAtPricePiasters: 35000,
        stockQty: 31,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 260,
        options: { Size: '200g' },
        optionsAr: { Size: '٢٠٠ جرام' },
      },
    ],
    specs: [
      { labelAr: 'المكونات', labelEn: 'Actives', valueAr: 'زبدة شيا خام + زيت أرجان نقي + فيتامين E', valueEn: 'Raw Shea Butter, Pure Argan Oil & Vitamin E' },
    ],
  },
  {
    id: 'prod-9',
    slug: 'anc-wireless-earbuds-pro',
    titleAr: 'سماعة لاسلكية برو عازلة للضوضاء ANC بلوتوث 5.4',
    titleEn: 'ANC Pro Wireless Earbuds — Bluetooth 5.4',
    descriptionAr:
      'سماعة لاسلكية احترافية بعزل نشط للضوضاء حتى ٤٢ ديسيبل، ٤ ميكروفونات لمكالمات فائقة الوضوح، وبطارية تدوم ٣٦ ساعة مع علبة الشحن السريع USB-C وضمان استبدال لمدة عام.',
    descriptionEn:
      '42dB Active Noise Cancelling wireless earbuds featuring quad-mic ENC crystal calls, 36-hour total battery life, IPX5 water resistance, and 1-year official Egypt warranty.',
    categoryId: 'cat-electronics',
    collectionSlugs: ['new-arrivals', 'best-sellers', 'daily-deals'],
    tags: ['سماعة', 'سماعات', 'بلوتوث', 'لاسلكية', 'أبيض', 'أسود', 'earbuds', 'headphones', 'anc'],
    industry: 'electronics',
    status: 'active',
    isFeatured: true,
    soldCount: 480,
    createdAt: '2026-10-27T17:00:00Z',
    optionDefinitions: [
      {
        key: 'Color',
        nameAr: 'اللون',
        nameEn: 'Color',
        values: [
          { valueEn: 'White', valueAr: 'أبيض لؤلؤي', colorHex: '#F8FAFC' },
          { valueEn: 'Black', valueAr: 'أسود مطفي', colorHex: '#1E293B' },
        ],
      },
    ],
    images: [
      {
        id: 'img-p9-1',
        url: createProductArtwork({
          bgFrom: '#DBEAFE',
          bgTo: '#BFDBFE',
          accent: '#2563EB',
          icon: '🎧',
          labelAr: 'سماعة لاسلكية ANC برو',
          labelEn: 'ANC Pro Wireless Earbuds',
          badge: '1-YEAR WARRANTY',
        }),
        altAr: 'سماعة لاسلكية برو عازلة للضوضاء ANC',
        altEn: 'ANC Pro Wireless Earbuds Bluetooth 5.4',
      },
    ],
    variants: [
      {
        id: 'var-p9-wht',
        sku: 'TKN-ANC-WHT',
        pricePiasters: 119900,
        compareAtPricePiasters: 149900,
        stockQty: 27,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 190,
        options: { Color: 'White' },
        optionsAr: { Color: 'أبيض لؤلؤي' },
      },
      {
        id: 'var-p9-blk',
        sku: 'TKN-ANC-BLK',
        pricePiasters: 119900,
        compareAtPricePiasters: 149900,
        stockQty: 19,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 190,
        options: { Color: 'Black' },
        optionsAr: { Color: 'أسود مطفي' },
      },
    ],
    specs: [
      { labelAr: 'الضمان', labelEn: 'Warranty', valueAr: 'ضمان استبدال فوري لمدة ١٢ شهراً في مصر', valueEn: '12-Month Official Replacement Warranty' },
      { labelAr: 'البطارية', labelEn: 'Battery', valueAr: '٣٦ ساعة تشغيل + شحن سريع ١٠ دقائق = ٣ ساعات', valueEn: '36h Total Playback + USB-C Fast Charge' },
    ],
  },
  {
    id: 'prod-10',
    slug: 'gan-65w-fast-charger-3port',
    titleAr: 'شاحن جداري فائق السرعة GaN بقدرة ٦٥ واط (٣ منافذ)',
    titleEn: '65W GaN Triple-Port Fast Charger (USB-C PD)',
    descriptionAr:
      'يشحن اللابتوب والموبايل والتابلت معاً بأمان تام وتقنية GaN الباردة، مزود بمنفذين USB-C PD ومنفذ USB-A مع فيشة ثنائية متوافقة مع مقابس الكهرباء في مصر.',
    descriptionEn:
      'Compact 65W Gallium Nitride fast wall charger with 2x USB-C PD + 1x USB-A QC3.0 and EU/Egypt plug pins for laptops, iPhones, and Android flagships.',
    categoryId: 'cat-electronics',
    collectionSlugs: ['best-sellers', 'daily-deals'],
    tags: ['شاحن', 'شاحن سريع', 'موبايل', 'إلكترونيات', 'charger', 'gan', 'usb-c'],
    industry: 'electronics',
    status: 'active',
    isFeatured: true,
    soldCount: 390,
    createdAt: '2026-10-21T13:00:00Z',
    optionDefinitions: [
      {
        key: 'Color',
        nameAr: 'اللون',
        nameEn: 'Color',
        values: [
          { valueEn: 'Black', valueAr: 'أسود', colorHex: '#0F172A' },
          { valueEn: 'White', valueAr: 'أبيض', colorHex: '#FFFFFF' },
        ],
      },
    ],
    images: [
      {
        id: 'img-p10-1',
        url: createProductArtwork({
          bgFrom: '#E0F2FE',
          bgTo: '#BAE6FD',
          accent: '#0284C7',
          icon: '⚡',
          labelAr: 'شاحن سريع GaN 65W',
          labelEn: '65W GaN 3-Port Fast Charger',
          badge: '65W USB-C PD',
        }),
        altAr: 'شاحن جداري فائق السرعة GaN بقدرة ٦٥ واط',
        altEn: '65W GaN Triple-Port Fast Charger',
      },
    ],
    variants: [
      {
        id: 'var-p10-blk',
        sku: 'TKN-GAN65-BLK',
        pricePiasters: 69900,
        compareAtPricePiasters: 89900,
        stockQty: 33,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 210,
        options: { Color: 'Black' },
        optionsAr: { Color: 'أسود' },
      },
      {
        id: 'var-p10-wht',
        sku: 'TKN-GAN65-WHT',
        pricePiasters: 69900,
        compareAtPricePiasters: 89900,
        stockQty: 17,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 210,
        options: { Color: 'White' },
        optionsAr: { Color: 'أبيض' },
      },
    ],
    specs: [
      { labelAr: 'المنافذ', labelEn: 'Ports', valueAr: '٢ منفذ USB-C بقدرة ٦٥ واط + منفذ USB-A', valueEn: '2x USB-C PD 65W + 1x USB-A QC 3.0' },
    ],
  },
  {
    id: 'prod-11',
    slug: 'egyptian-cardamom-roasted-coffee',
    titleAr: 'بن محمص طازج على الطريقة المصرية بالحبهان الفاخر',
    titleEn: 'Freshly Roasted Egyptian Turkish Coffee with Cardamom',
    descriptionAr:
      'توليفة خاصة من حبوب أرابيكا المختارة المحمصة يومياً والمطحونة ناعماً مع حبهان أخضر فاخر لوش كثيف ومذاق قهوة مصرية أصيلة.',
    descriptionEn:
      'Small-batch daily roasted 100% Arabica beans finely ground with premium green cardamom pods for authentic rich crema.',
    categoryId: 'cat-grocery',
    collectionSlugs: ['daily-deals', 'best-sellers', 'new-arrivals'],
    tags: ['بن', 'قهوة', 'قهوه', 'حبهان', 'بقالة', 'coffee', 'turkish coffee', 'cardamom'],
    industry: 'grocery',
    status: 'active',
    isFeatured: true,
    soldCount: 890,
    createdAt: '2026-10-30T08:00:00Z',
    optionDefinitions: [
      {
        key: 'Roast',
        nameAr: 'درجة التحميص',
        nameEn: 'Roast',
        values: [
          { valueEn: 'Light (Fateh)', valueAr: 'فاتح محوج' },
          { valueEn: 'Medium (Wasat)', valueAr: 'وسط محوج' },
        ],
      },
      {
        key: 'Size',
        nameAr: 'الوزن',
        nameEn: 'Weight',
        values: [
          { valueEn: '250g', valueAr: '٢٥٠ جرام' },
          { valueEn: '500g', valueAr: '٥٠٠ جرام' },
        ],
      },
    ],
    images: [
      {
        id: 'img-p11-1',
        url: createProductArtwork({
          bgFrom: '#DCFCE7',
          bgTo: '#BBF7D0',
          accent: '#16A34A',
          icon: '☕',
          labelAr: 'بن مصري محوج طازج',
          labelEn: 'Fresh Cardamom Turkish Coffee',
          badge: 'ROASTED DAILY',
        }),
        altAr: 'بن محمص طازج على الطريقة المصرية بالحبهان',
        altEn: 'Freshly Roasted Egyptian Turkish Coffee with Cardamom',
      },
    ],
    variants: [
      {
        id: 'var-p11-light-250',
        sku: 'KHR-COF-L250',
        pricePiasters: 16500,
        compareAtPricePiasters: 19500,
        stockQty: 60,
        lowStockThreshold: 10,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 270,
        options: { Roast: 'Light (Fateh)', Size: '250g' },
        optionsAr: { Roast: 'فاتح محوج', Size: '٢٥٠ جرام' },
      },
      {
        id: 'var-p11-med-250',
        sku: 'KHR-COF-M250',
        pricePiasters: 16500,
        compareAtPricePiasters: 19500,
        stockQty: 75,
        lowStockThreshold: 10,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 270,
        options: { Roast: 'Medium (Wasat)', Size: '250g' },
        optionsAr: { Roast: 'وسط محوج', Size: '٢٥٠ جرام' },
      },
      {
        id: 'var-p11-med-500',
        sku: 'KHR-COF-M500',
        pricePiasters: 31000,
        compareAtPricePiasters: 37500,
        stockQty: 44,
        lowStockThreshold: 10,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 530,
        options: { Roast: 'Medium (Wasat)', Size: '500g' },
        optionsAr: { Roast: 'وسط محوج', Size: '٥٠٠ جرام' },
      },
    ],
    specs: [
      { labelAr: 'تاريخ التحميص', labelEn: 'Roast Date', valueAr: 'تحميص أسبوعي طازج وتعبئة محكمة بصمام', valueEn: 'Fresh Weekly Roast in Valve Pouch' },
    ],
  },
  {
    id: 'prod-12',
    slug: 'pure-mountain-sidr-honey',
    titleAr: 'عسل نحل سدر جبلي طبيعي نقي ١٠٠٪',
    titleEn: '100% Pure Raw Mountain Sidr Honey',
    descriptionAr:
      'عسل سدر جبلي خام غير مبستر مفحوص معملياً، غني بالمعادن والإنزيمات الطبيعية لدعم المناعة والحيوية اليومية.',
    descriptionEn:
      'Lab-certified raw unpasteurized Sidr honey rich in natural enzymes and antioxidants, packed in a sealed glass jar.',
    categoryId: 'cat-grocery',
    collectionSlugs: ['daily-deals', 'best-sellers'],
    tags: ['عسل', 'عسل سدر', 'طبيعي', 'غذاء', 'honey', 'sidr', 'grocery'],
    industry: 'grocery',
    status: 'active',
    isFeatured: true,
    soldCount: 315,
    createdAt: '2026-10-16T09:30:00Z',
    optionDefinitions: [
      {
        key: 'Size',
        nameAr: 'الوزن',
        nameEn: 'Weight',
        values: [
          { valueEn: '500g', valueAr: '٥٠٠ جرام (برطمان زجاجي)' },
          { valueEn: '1kg', valueAr: '١ كجم (عبوة العائلة)' },
        ],
      },
    ],
    images: [
      {
        id: 'img-p12-1',
        url: createProductArtwork({
          bgFrom: '#FEF9C3',
          bgTo: '#FDE047',
          accent: '#CA8A04',
          icon: '🍯',
          labelAr: 'عسل سدر جبلي نقي',
          labelEn: 'Pure Raw Mountain Sidr Honey',
          badge: 'LAB CERTIFIED',
        }),
        altAr: 'عسل نحل سدر جبلي طبيعي نقي',
        altEn: '100% Pure Raw Mountain Sidr Honey',
      },
    ],
    variants: [
      {
        id: 'var-p12-500',
        sku: 'KHR-HNY-500',
        pricePiasters: 38000,
        compareAtPricePiasters: 45000,
        stockQty: 32,
        lowStockThreshold: 6,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 720,
        options: { Size: '500g' },
        optionsAr: { Size: '٥٠٠ جرام (برطمان زجاجي)' },
      },
      {
        id: 'var-p12-1kg',
        sku: 'KHR-HNY-1KG',
        pricePiasters: 71000,
        compareAtPricePiasters: 86000,
        stockQty: 18,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 1350,
        options: { Size: '1kg' },
        optionsAr: { Size: '١ كجم (عبوة العائلة)' },
      },
    ],
    specs: [
      { labelAr: 'الجودة', labelEn: 'Purity', valueAr: 'عسل خام ١٠٠٪ بدون أي إضافات سكرية', valueEn: '100% Raw Unfiltered — Zero Added Sugar' },
    ],
  },
  {
    id: 'prod-soso-1',
    slug: 'traditional-basbousa-ghee',
    titleAr: 'صينية بسبوسة بالسمن البلدي والمكسرات',
    titleEn: 'Traditional Basbousa with Ghee and Mixed Nuts',
    descriptionAr: 'بسبوسة دايبة ومرملة بالسمن البلدي الفاخر ومغطاة باللوز والبندق المقرمش.',
    descriptionEn: 'Melt-in-mouth traditional basbousa with pure ghee and roasted almonds.',
    categoryId: 'cat-grocery',
    collectionSlugs: ['new-arrivals', 'best-sellers', 'daily-deals'],
    tags: ['حلويات', 'بسبوسة', 'أكل بيتي', 'مخبوزات'],
    industry: 'grocery',
    status: 'active',
    isFeatured: true,
    soldCount: 88,
    createdAt: '2026-11-01T10:00:00Z',
    optionDefinitions: [],
    images: [
      {
        id: 'img-basbousa',
        url: 'https://images.unsplash.com/photo-1579372786545-d24232daf58c?w=800',
        altAr: 'صينية بسبوسة بالسمن البلدي',
        altEn: 'Traditional Basbousa with Ghee',
      },
    ],
    variants: [
      {
        id: 'var-basbousa-1',
        sku: 'KITCHEN-BASBOUSA-01',
        pricePiasters: 18000,
        compareAtPricePiasters: 21000,
        stockQty: 30,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 1000,
        options: {},
        optionsAr: {},
      },
    ],
    specs: [
      { labelAr: 'الوزن التقريبي', labelEn: 'Approx. Weight', valueAr: '١ كيلو جرام', valueEn: '1 kg' },
      { labelAr: 'المكونات', labelEn: 'Ingredients', valueAr: 'سمن بلدي، سميد فاخر، مكسرات طازجة، قطر سكر خفيف', valueEn: 'Pure ghee, semolina, fresh nuts, syrup' },
    ],
  },
  {
    id: 'prod-soso-2',
    slug: 'homemade-bechamel-pasta',
    titleAr: 'طاجن مكرونة بشاميل باللحمة المفرومة البلدي',
    titleEn: 'Homemade Béchamel Pasta with Fresh Minced Beef',
    descriptionAr: 'طاجن مكرونة بشاميل غني بالجبنة الموزاريلا واللحمة البلدي الطازجة تكفي 4 إلى 5 أفراد.',
    descriptionEn: 'Rich homemade béchamel pasta with fresh local beef and mozzarella cheese.',
    categoryId: 'cat-grocery',
    collectionSlugs: ['new-arrivals', 'best-sellers'],
    tags: ['مكرونة', 'بشاميل', 'أكل بيتي', 'طواجن'],
    industry: 'grocery',
    status: 'active',
    isFeatured: true,
    soldCount: 112,
    createdAt: '2026-11-01T10:00:00Z',
    optionDefinitions: [],
    images: [
      {
        id: 'img-bechamel',
        url: 'https://images.unsplash.com/photo-1621996346565-e3d5d628169e?w=800',
        altAr: 'طاجن مكرونة بشاميل',
        altEn: 'Homemade Béchamel Pasta',
      },
    ],
    variants: [
      {
        id: 'var-bechamel-1',
        sku: 'KITCHEN-PASTA-01',
        pricePiasters: 22000,
        compareAtPricePiasters: 26000,
        stockQty: 25,
        lowStockThreshold: 5,
        trackInventory: true,
        allowBackorder: false,
        weightGrams: 1200,
        options: {},
        optionsAr: {},
      },
    ],
    specs: [
      { labelAr: 'الحجم', labelEn: 'Portion Size', valueAr: 'يكفي ٤ إلى ٥ أفراد', valueEn: 'Serves 4 to 5' },
      { labelAr: 'المكونات', labelEn: 'Ingredients', valueAr: 'مكرونة قلم، لحمة بلدي مفرومة، صوص بشاميل غني، موزاريلا', valueEn: 'Penne pasta, fresh minced beef, rich béchamel, mozzarella' },
    ],
  },
];

/**
 * Scoped demo catalogs ensuring that stores only display their relevant industry products:
 * - 'anaka' (default): Pure Egyptian Cotton Apparel & Handcrafted Leather (no food, electronics, or cosmetics)
 * - 'kitchensoso': Homemade meals, oriental sweets, coffee, and honey
 */
export function getScopedDemoCatalog(subdomain?: string): {
  products: StoreProduct[];
  categories: StoreCategory[];
} {
  const clean = (subdomain || 'anaka').trim().toLowerCase();
  if (clean === 'kitchensoso') {
    return {
      products: DEMO_PRODUCTS.filter((p) => p.industry === 'grocery'),
      categories: DEMO_CATEGORIES.filter((c) => c.industry === 'grocery'),
    };
  }
  if (clean === 'techno') {
    return {
      products: DEMO_PRODUCTS.filter((p) => p.industry === 'electronics'),
      categories: DEMO_CATEGORIES.filter((c) => c.industry === 'electronics'),
    };
  }
  if (clean === 'nawaem') {
    return {
      products: DEMO_PRODUCTS.filter((p) => p.industry === 'beauty'),
      categories: DEMO_CATEGORIES.filter((c) => c.industry === 'beauty'),
    };
  }
  // Default: Anaka Egyptian Apparel (Fashion & Handcrafted Leather only)
  return {
    products: DEMO_PRODUCTS.filter(
      (p) => p.industry === 'fashion' || p.industry === 'handmade'
    ),
    categories: DEMO_CATEGORIES.filter(
      (c) => c.industry === 'fashion' || c.industry === 'handmade'
    ),
  };
}

export const ANAKA_DEMO_PRODUCTS = getScopedDemoCatalog('anaka').products;
export const ANAKA_DEMO_CATEGORIES = getScopedDemoCatalog('anaka').categories;
export const KITCHEN_SOSO_PRODUCTS = getScopedDemoCatalog('kitchensoso').products;
export const KITCHEN_SOSO_CATEGORIES = getScopedDemoCatalog('kitchensoso').categories;

export const DEMO_TESTIMONIALS = [
  {
    id: 'rev-1',
    nameAr: 'أحمد عبد الرحمن',
    nameEn: 'Ahmed Abdelrahman',
    cityAr: 'مدينة نصر، القاهرة',
    cityEn: 'Nasr City, Cairo',
    rating: 5,
    quoteAr: 'خامة القميص القطن المصري ممتازة جداً فوق التوقع، والمندوب وصل في أقل من ٢٤ ساعة مع إمكانية المعاينة قبل الدفع.',
    quoteEn: 'The Egyptian cotton shirt quality exceeded expectations! Bosta courier delivered within 24 hours in Cairo.',
  },
  {
    id: 'rev-2',
    nameAr: 'سارة محمود',
    nameEn: 'Sara Mahmoud',
    cityAr: 'سموحة، الإسكندرية',
    cityEn: 'Smouha, Alexandria',
    rating: 5,
    quoteAr: 'تجربة طلب سهلة جداً من الموبايل، ووصلتني رسائل تأكيد الطلب ورابط التتبع تلقائياً على واتساب.',
    quoteEn: 'Super smooth mobile checkout and instant WhatsApp tracking updates all the way to Alexandria!',
  },
  {
    id: 'rev-3',
    nameAr: 'كريم الشافعي',
    nameEn: 'Karim El-Shafei',
    cityAr: 'الشيخ زايد، الجيزة',
    cityEn: 'Sheikh Zayed, Giza',
    rating: 5,
    quoteAr: 'دفعت بسهولة عن طريق إنستاباي وتم تأكيد الطلب فوراً. التغليف راقٍ جداً والمنتجات أصلية ١٠٠٪.',
    quoteEn: 'Paid effortlessly via InstaPay and got immediate confirmation. Premium packaging and authentic quality.',
  },
];

export const DEMO_FAQS = [
  {
    qAr: 'هل يتوفر الدفع نقداً عند الاستلام (COD) والمعاينة؟',
    qEn: 'Is Cash on Delivery (COD) available across Egypt?',
    aAr: 'نعم، الدفع عند الاستلام متاح في جميع محافظات مصر الـ ٢٧، كما يمكنك الدفع ببطاقات الفيزا والماستركارد وميزة أو المحافظ الإلكترونية أو إنستاباي.',
    aEn: 'Yes! Cash on Delivery is available across all 27 Egyptian governorates, alongside Visa, Mastercard, Meeza, Mobile Wallets, and InstaPay.',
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

export const PRE_SEEDED_ORDERS: TrackedOrder[] = [
  {
    id: 'ord-demo-1042',
    orderNumber: '#1042',
    orderDigits: '1042',
    customerName: 'أحمد عبد الرحمن',
    phone: '01012345678',
    normalizedPhone: '+201012345678',
    email: 'ahmed@example.com',
    status: 'out_for_delivery',
    paymentMethod: 'cod',
    paymentStatus: 'cod_pending',
    shippingMethod: 'courier',
    governorateId: 'eg-cai',
    cityId: 'cai-nasr-city',
    streetAddress: '٢٤ شارع مكرم عبيد',
    building: '١٢',
    floor: '٤',
    apartment: '٨',
    landmark: 'بجوار سيتي ستارز',
    whatsappConsent: true,
    marketingConsent: true,
    discountCode: 'WELCOME10',
    subtotalPiasters: 104800,
    discountPiasters: 10480,
    shippingPiasters: 4500,
    codFeePiasters: 1500,
    vatPiasters: 11583,
    totalPiasters: 100320,
    awbNumber: 'BST-88492011',
    courierNameAr: 'بوسطة للشحن السريع (Bosta)',
    courierNameEn: 'Bosta Express Courier',
    courierTrackingUrl: 'https://bosta.co/tracking-shipments?track_num=BST-88492011',
    estimatedDeliveryAr: 'اليوم قبل ٦ مساءً',
    estimatedDeliveryEn: 'Today before 6:00 PM',
    createdAt: '2026-11-01T10:15:00Z',
    items: [
      {
        productId: 'prod-1',
        productSlug: 'egyptian-cotton-oxford-shirt',
        variantId: 'var-p1-white-l',
        sku: 'ANK-SHIRT-WHT-L',
        titleAr: 'قميص أكسفورد من القطن المصري الفاخر',
        titleEn: 'Premium Egyptian Cotton Oxford Shirt',
        variantLabelAr: 'أبيض / L',
        variantLabelEn: 'White / L',
        quantity: 1,
        unitPricePiasters: 64900,
        lineTotalPiasters: 64900,
        imageUrl: DEMO_PRODUCTS[0].images[0].url,
      },
      {
        productId: 'prod-2',
        productSlug: 'giza-cotton-oversized-tshirt',
        variantId: 'var-p2-blk-l',
        sku: 'ANK-TEE-BLK-L',
        titleAr: 'تيشيرت أوفرسايز قطن جيزة ٨٦ الثقيل',
        titleEn: 'Giza 86 Heavyweight Oversized Tee',
        variantLabelAr: 'أسود / L',
        variantLabelEn: 'Black / L',
        quantity: 1,
        unitPricePiasters: 39900,
        lineTotalPiasters: 39900,
        imageUrl: DEMO_PRODUCTS[1].images[0].url,
      },
    ],
    timeline: buildFulfilmentTimeline('out_for_delivery', '2026-11-01T10:15:00Z'),
  },
  {
    id: 'ord-demo-1043',
    orderNumber: '#1043',
    orderDigits: '1043',
    customerName: 'سارة محمود',
    phone: '01123456789',
    normalizedPhone: '+201123456789',
    status: 'delivered',
    paymentMethod: 'card',
    paymentStatus: 'paid',
    shippingMethod: 'courier',
    governorateId: 'eg-alx',
    cityId: 'alx-smouha',
    streetAddress: '١٥ شارع فوزي معاذ، سموحة',
    building: '٧',
    floor: '٣',
    apartment: '٥',
    landmark: 'أمام نادي سموحة',
    whatsappConsent: true,
    marketingConsent: false,
    subtotalPiasters: 69000,
    discountPiasters: 0,
    shippingPiasters: 5500,
    codFeePiasters: 0,
    vatPiasters: 8474,
    totalPiasters: 74500,
    awbNumber: 'BST-88491740',
    courierNameAr: 'بوسطة للشحن السريع (Bosta)',
    courierNameEn: 'Bosta Express Courier',
    courierTrackingUrl: 'https://bosta.co/tracking-shipments?track_num=BST-88491740',
    estimatedDeliveryAr: 'تم التوصيل',
    estimatedDeliveryEn: 'Delivered',
    createdAt: '2026-10-29T13:40:00Z',
    items: [
      {
        productId: 'prod-7',
        productSlug: 'vitamin-c-hyaluronic-glow-serum',
        variantId: 'var-p7-30',
        sku: 'NWM-SRM-30ML',
        titleAr: 'سيروم فيتامين سي ١٥٪ وحمض الهيالورونيك للنضارة',
        titleEn: '15% Vitamin C + Hyaluronic Acid Glow Serum',
        variantLabelAr: '٣٠ مل',
        variantLabelEn: '30ml',
        quantity: 2,
        unitPricePiasters: 34500,
        lineTotalPiasters: 69000,
        imageUrl: DEMO_PRODUCTS[6].images[0].url,
      },
    ],
    timeline: buildFulfilmentTimeline('delivered', '2026-10-29T13:40:00Z'),
  },
];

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
