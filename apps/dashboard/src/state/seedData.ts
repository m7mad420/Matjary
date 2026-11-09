import { CORE_THEMES, LEGAL_PAGE_TEMPLATES } from '@matjary/themes';
import type {
  AppNotification,
  AuditLogEntry,
  CustomRoleItem,
  DashboardCategory,
  DashboardCustomer,
  DashboardOrder,
  DashboardProduct,
  DiscountCodeItem,
  NavMenuItem,
  ShippingZoneRule,
  StaffMember,
  StockMovementRecord,
  StoreSettingsState,
  StoreStaticPage,
  SubscriptionInvoice,
  WhatsAppOptOutEntry,
  WhatsAppTemplateItem,
} from './types';

// Zero-State: 0 mock categories
export const INITIAL_CATEGORIES: DashboardCategory[] = [];

// Zero-State: 0 mock products
export const INITIAL_PRODUCTS: DashboardProduct[] = [];

// Zero-State: 0 stock movements
export const INITIAL_STOCK_MOVEMENTS: StockMovementRecord[] = [];

// Zero-State: 0 mock customers
export const INITIAL_CUSTOMERS: DashboardCustomer[] = [];

// Zero-State: 0 mock orders
export const INITIAL_ORDERS: DashboardOrder[] = [];

// Zero-State: 0 shipping zones (merchants configure their courier rates)
export const INITIAL_SHIPPING_ZONES: ShippingZoneRule[] = [];

// Zero-State: Standard Egyptian WhatsApp notification templates (system templates)
export const INITIAL_WHATSAPP_TEMPLATES: WhatsAppTemplateItem[] = [
  {
    key: 'cod_confirmation',
    nameAr: 'تأكيد طلب الدفع عند الاستلام',
    nameEn: 'COD Order Confirmation',
    bodyAr: 'أهلاً بك! تم استلام طلبك بنجاح. يرجى تأكيد الطلب للبدء في التجهيز.',
    bodyEn: 'Hello! Your order has been placed. Please confirm to proceed with preparation.',
    metaStatus: 'APPROVED',
    enabled: true,
  },
  {
    key: 'order_shipped',
    nameAr: 'إشعار شحن الطلب وتتبع الشحنة',
    nameEn: 'Order Shipped & Tracking',
    bodyAr: 'مرحباً! تم شحن طلبك وهو في طريقه إليك.',
    bodyEn: 'Hi! Your order has been shipped and is on its way.',
    metaStatus: 'APPROVED',
    enabled: true,
  },
  {
    key: 'order_delivered',
    nameAr: 'تم التوصيل والتقييم',
    nameEn: 'Order Delivered & Review',
    bodyAr: 'يسعدنا استلامك لطلبك! شاركنا رأيك في تجربتك.',
    bodyEn: 'We are thrilled your order arrived! Please share your feedback.',
    metaStatus: 'APPROVED',
    enabled: true,
  },
];

export const INITIAL_WHATSAPP_OPTOUTS: WhatsAppOptOutEntry[] = [];

// Zero-State: 0 discount codes
export const INITIAL_DISCOUNTS: DiscountCodeItem[] = [];

// Preserved: Bilingual Egyptian Legal Templates aligned with Consumer Protection Law 181/2018 & PDPL 151/2020
export const INITIAL_STATIC_PAGES: StoreStaticPage[] = [
  ...LEGAL_PAGE_TEMPLATES.map((tpl, idx) => ({
    id: `page-legal-${idx + 1}`,
    slug: tpl.slug,
    titleAr: tpl.titleAr,
    titleEn: tpl.titleEn,
    contentAr: tpl.contentAr,
    contentEn: tpl.contentEn,
    published: true,
    isLegalTemplate: true,
  })),
  {
    id: 'page-about',
    slug: 'about-us',
    titleAr: 'من نحن',
    titleEn: 'About Us',
    contentAr: 'أهلاً بكم في متجرنا الرسمي. نسعى دائماً لتقديم أفضل المنتجات وأعلى معايير الجودة لعملائنا في مصر.',
    contentEn: 'Welcome to our official store. We are committed to providing quality products and fast delivery across Egypt.',
    published: true,
  },
];

export const INITIAL_HEADER_MENU: NavMenuItem[] = [
  { id: 'nav-1', labelAr: 'الرئيسية', labelEn: 'Home', url: '/', children: [] },
  { id: 'nav-2', labelAr: 'كل المنتجات', labelEn: 'All Products', url: '/products', children: [] },
  { id: 'nav-3', labelAr: 'تتبع طلبك', labelEn: 'Track Order', url: '/track', children: [] },
  { id: 'nav-4', labelAr: 'من نحن', labelEn: 'About Us', url: '/pages/about-us', children: [] },
];

export const INITIAL_FOOTER_MENU: NavMenuItem[] = [
  {
    id: 'fnav-1',
    labelAr: 'سياسات المتجر وحماية المستهلك',
    labelEn: 'Store Policies',
    url: '/pages/terms-of-service',
    children: [
      { id: 'fnav-1-1', labelAr: 'سياسة الاستبدال والاسترجاع (١٤ يوماً)', labelEn: '14-Day Return Policy', url: '/pages/return-policy' },
      { id: 'fnav-1-2', labelAr: 'سياسة الخصوصية (PDPL)', labelEn: 'Privacy Policy', url: '/pages/privacy-policy' },
      { id: 'fnav-1-3', labelAr: 'سياسة الشحن والتوصيل', labelEn: 'Shipping Policy', url: '/pages/shipping-policy' },
    ],
  },
];

export const INITIAL_STAFF: StaffMember[] = [
  {
    id: 'stf-1',
    name: 'المالك (Owner)',
    email: '',
    phone: '',
    role: 'owner',
    active: true,
    lastActiveAt: new Date().toISOString(),
    permissions: ['*'],
  },
];

export const INITIAL_CUSTOM_ROLES: CustomRoleItem[] = [
  {
    id: 'role-social',
    name: 'مسؤول مبيعات السوشيال ميديا',
    permissions: ['orders:view', 'orders:create', 'customers:view', 'customers:create', 'marketing:view'],
  },
];

export const INITIAL_AUDIT_LOG: AuditLogEntry[] = [
  {
    id: 'aud-init',
    timestamp: new Date().toISOString(),
    actor: 'نظام متجري (System)',
    role: 'owner',
    actionAr: 'تهيئة مساحة عمل المتجر بنجاح وبدء فترة الاستخدام',
    actionEn: 'Store workspace successfully initialized',
    module: 'settings',
    ip: '127.0.0.1',
  },
];

export const INITIAL_SUBSCRIPTION_INVOICES: SubscriptionInvoice[] = [];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'ntf-welcome',
    titleAr: 'مرحباً بك في منصة متجري!',
    titleEn: 'Welcome to Matjary!',
    bodyAr: 'ابدأ الآن بإضافة أول منتج، وضبط الشحن والدفع لنشر متجرك بنجاح.',
    bodyEn: 'Start by adding your first product, configuring shipping and payment to launch your store.',
    createdAt: new Date().toISOString(),
    read: false,
    targetSection: 'storefront',
  },
];

export const INITIAL_STORE_SETTINGS: StoreSettingsState = {
  storeNameAr: '',
  storeNameEn: '',
  subdomain: '',
  customDomain: '',
  customDomainDnsVerified: false,
  customDomainSslActive: false,
  category: 'fashion',
  primaryLanguage: 'ar',
  enabledLanguages: ['ar', 'en'],
  supportPhone: '',
  supportEmail: '',
  maintenanceEnabled: false,
  maintenancePassword: '1234',
  maintenanceMessageAr: 'نعمل على إضافة أحدث التشكيلات والمنتجات — ترقبوا الافتتاح قريباً!',
  maintenanceMessageEn: 'We are currently adding our latest products — opening soon!',
  taxEnabled: false,
  vatRatePercent: 14,
  pricesIncludeVat: true,
  taxRegistrationNumber: '',
  paymobConnected: false,
  paymobApiKey: '',
  paymobCardIntegrationId: '',
  paymobWalletIntegrationId: '',
  paymobFawryIntegrationId: '',
  codEnabled: true,
  codFeePiasters: 0,
  instapayEnabled: true,
  instapayAddress: '',
  instapayPhone: '',
  instapayName: '',
  instapayInstructionsAr: 'يرجى تحويل إجمالي قيمة الطلب إلى عنوان أو رقم إنستاباي، وكتابة رقم الطلب في خانة الملاحظات، ثم إرفاق صورة التحويل.',
  instapayInstructionsEn: 'Please transfer the total order amount to the InstaPay address or phone number, write the order number in the notes, and upload the transfer receipt.',
  instapayRequireReceipt: true,
  walletTransferEnabled: true,
  walletProvider: 'vodafone_cash',
  walletPhoneNumber: '',
  walletHolderName: '',
  walletInstructionsAr: 'يرجى تحويل قيمة الطلب عبر المحفظة الإلكترونية (فودافون كاش / اتصالات / أورنج / وي) إلى الرقم الموضح، مع إرفاق صورة رسالة التأكيد أو كتابة رقم المحول منه.',
  walletInstructionsEn: 'Please transfer the order total via your mobile wallet (Vodafone / Etisalat / Orange / WE) to the displayed number, and upload the confirmation screenshot.',
  walletRequireReceipt: true,
  bankTransferEnabled: false,
  bankName: 'البنك التجاري الدولي (CIB)',
  bankAccountHolder: '',
  bankAccountNumber: '',
  bankIban: '',
  bankSwiftCode: '',
  bankInstructionsAr: 'يرجى إرسال حوالة بنكية بقيمة الطلب لحسابنا الموضح أدناه، وتزويدنا برقم الإشعار أو صورة الحوالة.',
  bankInstructionsEn: 'Please make a wire transfer for the order total to our bank account below and upload the transfer slip.',
  payoutMethod: 'bank_account',
  payoutFrequency: 'weekly',
  payoutBankName: 'البنك الأهلي المصري (NBE)',
  payoutBankAccountHolder: '',
  payoutBankAccountNumber: '',
  payoutBankIban: '',
  payoutBankSwiftCode: '',
  payoutInstapayAddress: '',
  payoutInstapayPhone: '',
  payoutInstapayName: '',
  payoutWalletProvider: 'vodafone_cash',
  payoutWalletPhone: '',
  payoutWalletHolderName: '',
  selfDeliveryEnabled: false,
  storePickupEnabled: false,
  pickupAddressAr: '',
  pickupAddressEn: '',
  bostaConnected: false,
  bostaApiKey: '',
  bostaBusinessId: '',
  whatsappClickToChatPhone: '',
  whatsappFloatingWidget: true,
  wabaConnected: false,
  wabaDisplayName: '',
  wabaDisplayNameStatus: 'PENDING_REVIEW',
  codTimeoutHours: 24,
  codTimeoutAction: 'keep_pending',
  whatsappSentThisMonth: 0,
  whatsappOverageWalletPiasters: 0,
  activeThemeId: CORE_THEMES[0].id,
  branding: {
    primaryColor: CORE_THEMES[0].defaultPrimaryColor,
    accentColor: CORE_THEMES[0].defaultAccentColor,
    arabicFont: 'Cairo',
    latinFont: 'Inter',
    buttonStyle: CORE_THEMES[0].defaultButtonStyle,
  },
  themeSections: CORE_THEMES[0].sections.map((s) => ({ ...s, settings: { ...s.settings } })),
  currentPlanCode: 'free_trial',
  billingCycle: 'monthly',
  daysRemainingInCycle: 14,
  inGracePeriod: false,
};
