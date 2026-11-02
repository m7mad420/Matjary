export type ThemeSectionType =
  | 'hero_banner'
  | 'slider'
  | 'featured_products'
  | 'collections'
  | 'category_grid'
  | 'testimonials'
  | 'image_with_text'
  | 'video'
  | 'faq'
  | 'newsletter'
  | 'whatsapp_cta'
  | 'trust_badges';

export interface ThemeSection {
  id: string;
  type: ThemeSectionType;
  visible?: boolean;
  settings: Record<string, unknown>;
}

export interface StoreBrandingConfig {
  logoUrl?: string;
  faviconUrl?: string;
  primaryColor: string;
  accentColor: string;
  arabicFont: 'Cairo' | 'Tajawal' | 'Readex Pro' | 'Alexandria';
  latinFont: 'Inter' | 'Plus Jakarta Sans';
  buttonStyle: 'rounded' | 'pill' | 'sharp';
}

export interface ThemeConfig {
  id: string;
  name: string;
  nameAr: string;
  descriptionAr: string;
  descriptionEn: string;
  industry: 'fashion' | 'grocery' | 'electronics' | 'handmade' | 'beauty' | 'general';
  defaultPrimaryColor: string;
  defaultAccentColor: string;
  defaultButtonStyle: 'rounded' | 'pill' | 'sharp';
  sections: ThemeSection[];
}

export const CORE_THEMES: ThemeConfig[] = [
  {
    id: 'theme-rawnaq',
    name: 'Rawnaq',
    nameAr: 'رونق',
    descriptionAr: 'قالب عصري راقٍ مصمم خصيصاً لمتاجر الملابس والأزياء والأحذية والحقائب',
    descriptionEn: 'Modern editorial theme tailored for fashion, apparel, footwear, and accessories',
    industry: 'fashion',
    defaultPrimaryColor: '#0F172A',
    defaultAccentColor: '#10B981',
    defaultButtonStyle: 'rounded',
    sections: [
      {
        id: 's1',
        type: 'hero_banner',
        visible: true,
        settings: {
          titleAr: 'أحدث صيحات الموضة العصرية بجودة القطن المصري',
          titleEn: 'Modern Fashion Crafted with 100% Egyptian Cotton',
          subtitleAr: 'توصيل سريع لجميع المحافظات مع المعاينة والدفع عند الاستلام',
          subtitleEn: 'Fast delivery across all 27 governorates with Cash on Delivery',
          ctaTextAr: 'تسوق التشكيلة الجديدة',
          ctaTextEn: 'Shop New Arrivals',
        },
      },
      {
        id: 's2',
        type: 'trust_badges',
        visible: true,
        settings: {
          codAvailable: true,
          returnWindowDays: 14,
          deliveryEstimateAr: 'توصيل خلال ١-٣ أيام عمل',
        },
      },
      {
        id: 's3',
        type: 'category_grid',
        visible: true,
        settings: { columns: 4, titleAr: 'تسوق حسب القسم', titleEn: 'Shop by Category' },
      },
      {
        id: 's4',
        type: 'featured_products',
        visible: true,
        settings: { limit: 8, collection: 'new-arrivals', titleAr: 'الأكثر مبيعاً', titleEn: 'Best Sellers' },
      },
      {
        id: 's5',
        type: 'testimonials',
        visible: true,
        settings: { titleAr: 'آراء عملائنا', titleEn: 'Customer Reviews' },
      },
      {
        id: 's6',
        type: 'whatsapp_cta',
        visible: true,
        settings: {
          textAr: 'هل تحتاج مساعدة في اختيار المقاس المناسب؟ تواصل معنا فوراً عبر واتساب',
          textEn: 'Need sizing help? Chat directly with our team on WhatsApp',
        },
      },
    ],
  },
  {
    id: 'theme-baqala',
    name: 'Baqala',
    nameAr: 'بقالة',
    descriptionAr: 'قالب سريع وعالي الكثافة للسوبر ماركت والمنتجات الغذائية والبن والعطارة',
    descriptionEn: 'High-density quick-add theme for grocery, specialty foods, coffee, and spices',
    industry: 'grocery',
    defaultPrimaryColor: '#16A34A',
    defaultAccentColor: '#F59E0B',
    defaultButtonStyle: 'pill',
    sections: [
      {
        id: 's1',
        type: 'hero_banner',
        visible: true,
        settings: {
          titleAr: 'منتجات غذائية طازجة يومياً حتى باب بيتك',
          titleEn: 'Fresh Groceries & Specialty Foods Delivered Daily',
          ctaTextAr: 'اطلب عروض اليوم',
          ctaTextEn: 'Order Daily Deals',
        },
      },
      { id: 's2', type: 'category_grid', visible: true, settings: { columns: 4 } },
      { id: 's3', type: 'featured_products', visible: true, settings: { limit: 12, collection: 'daily-deals' } },
      { id: 's4', type: 'whatsapp_cta', visible: true, settings: { textAr: 'اطلب قائمة مشترياتك عبر واتساب' } },
    ],
  },
  {
    id: 'theme-tekno',
    name: 'Tekno',
    nameAr: 'تكنو',
    descriptionAr: 'قالب احترافي للإلكترونيات وإكسسوارات الموبايل والأجهزة الذكية',
    descriptionEn: 'Sleek technical showcase for electronics, mobile accessories, and smart gadgets',
    industry: 'electronics',
    defaultPrimaryColor: '#2563EB',
    defaultAccentColor: '#0EA5E9',
    defaultButtonStyle: 'sharp',
    sections: [
      {
        id: 's1',
        type: 'hero_banner',
        visible: true,
        settings: {
          titleAr: 'أقوى إكسسوارات الموبايل والأجهزة الذكية بضمان حقيقي',
          titleEn: 'Original Gadgets & Accessories with Official Warranty',
        },
      },
      { id: 's2', type: 'trust_badges', visible: true, settings: { warrantyNotice: 'ضمان استبدال لمدة عام' } },
      { id: 's3', type: 'featured_products', visible: true, settings: { limit: 8 } },
      { id: 's4', type: 'faq', visible: true, settings: { titleAr: 'الأسئلة الشائعة والضمان' } },
    ],
  },
  {
    id: 'theme-sanaa',
    name: 'San’a',
    nameAr: 'صنعة',
    descriptionAr: 'قالب دافئ يبرز الهوية القصصية للمشغولات اليدوية والجلود والعطور والهدايا',
    descriptionEn: 'Artisanal storytelling theme for handmade crafts, leather, perfumes, and gifts',
    industry: 'handmade',
    defaultPrimaryColor: '#92400E',
    defaultAccentColor: '#D97706',
    defaultButtonStyle: 'rounded',
    sections: [
      {
        id: 's1',
        type: 'hero_banner',
        visible: true,
        settings: {
          titleAr: 'إبداعات يدوية مصرية صُنعت بشغف خصيصاً لك',
          titleEn: 'Handcrafted Egyptian Creations Made with Passion',
        },
      },
      { id: 's2', type: 'image_with_text', visible: true, settings: { titleAr: 'قصة حرفتنا' } },
      { id: 's3', type: 'featured_products', visible: true, settings: { limit: 6 } },
      { id: 's4', type: 'testimonials', visible: true, settings: {} },
    ],
  },
  {
    id: 'theme-nawaem',
    name: 'Nawaem',
    nameAr: 'نواعم',
    descriptionAr: 'قالب أنيق بألوان هادئة لمنتجات العناية بالبشرة والشعر ومستحضرات التجميل',
    descriptionEn: 'Soft pastel aesthetic for skincare, haircare, and beauty brands',
    industry: 'beauty',
    defaultPrimaryColor: '#DB2777',
    defaultAccentColor: '#EC4899',
    defaultButtonStyle: 'pill',
    sections: [
      {
        id: 's1',
        type: 'hero_banner',
        visible: true,
        settings: {
          titleAr: 'منتجات طبيعية ١٠٠٪ لعناية متكاملة ببشرتكِ',
          titleEn: '100% Natural Skincare & Beauty Essentials',
        },
      },
      { id: 's2', type: 'collections', visible: true, settings: { titleAr: 'مجموعات الروتين اليومي' } },
      { id: 's3', type: 'featured_products', visible: true, settings: { limit: 8 } },
      { id: 's4', type: 'whatsapp_cta', visible: true, settings: { textAr: 'استشيري خبيرة العناية عبر واتساب' } },
    ],
  },
];

export interface LegalPageTemplate {
  slug: 'privacy-policy' | 'terms-of-service' | 'return-policy' | 'shipping-policy';
  titleAr: string;
  titleEn: string;
  contentAr: string;
  contentEn: string;
}

/**
 * Bilingual Legal Templates aligned with Egyptian Consumer Protection Law 181/2018 & PDPL 151/2020 (FR-STB-005, NFR-LEG-002).
 */
export const LEGAL_PAGE_TEMPLATES: LegalPageTemplate[] = [
  {
    slug: 'return-policy',
    titleAr: 'سياسة الاستبدال والاسترجاع',
    titleEn: 'Return & Exchange Policy',
    contentAr:
      'وفقاً لقانون حماية المستهلك المصري رقم 181 لسنة 2018، يحق للعميل استبدال أو استرجاع المنتج خلال 14 يوماً من تاريخ الاستلام بشرط أن يكون في حالته الأصلية وبغلافه الأصلي، أو خلال 30 يوماً في حالة وجود عيب صناعة مع استرداد كامل القيمة دون رسوم إضافية.',
    contentEn:
      'In accordance with Egyptian Consumer Protection Law No. 181 of 2018, customers may return or exchange products within 14 days of delivery in their original condition and packaging, or within 30 days in case of a manufacturing defect for a full refund.',
  },
  {
    slug: 'privacy-policy',
    titleAr: 'سياسة الخصوصية وحماية البيانات',
    titleEn: 'Privacy Policy',
    contentAr:
      'نلتزم بحماية بياناتك الشخصية وفقاً لقانون حماية البيانات الشخصية المصري رقم 151 لسنة 2020. تُستخدم بيانات الاسم ورقم الهاتف والعنوان حصرياً لتجهيز وتوصيل طلباتك، ولا يتم إرسال رسائل تسويقية عبر واتساب إلا بعد موافقتك الصريحة مع إمكانية الإلغاء في أي وقت بإرسال كلمة "إيقاف".',
    contentEn:
      'We protect your personal data in compliance with Egypt Personal Data Protection Law No. 151 of 2020. Your name, phone number, and address are processed solely to fulfill and deliver your orders. Marketing messages on WhatsApp require explicit opt-in and can be stopped anytime by replying STOP.',
  },
  {
    slug: 'shipping-policy',
    titleAr: 'سياسة الشحن والتوصيل',
    titleEn: 'Shipping & Delivery Policy',
    contentAr:
      'نوفر الشحن السريع إلى جميع محافظات جمهورية مصر العربية (27 محافظة). يستغرق التوصيل من 1 إلى 2 يوم عمل داخل القاهرة والجيزة، ومن 2 إلى 5 أيام عمل لباقي المحافظات، مع إرسال رابط تتبع الشحنة تلقائياً عبر واتساب.',
    contentEn:
      'We ship across all 27 Egyptian governorates. Delivery takes 1–2 business days in Cairo & Giza and 2–5 business days across other governorates, with real-time tracking links sent via WhatsApp.',
  },
  {
    slug: 'terms-of-service',
    titleAr: 'الشروط والأحكام',
    titleEn: 'Terms of Service',
    contentAr:
      'جميع الأسعار المعروضة بالجنيه المصري شاملة الضرائب المقررة وتُعرض رسوم الشحن بوضوح قبل إتمام الطلب. بإتمام الطلب يقر العميل بصحة بيانات التوصيل ورقم الهاتف المسجل.',
    contentEn:
      'All prices are listed in Egyptian Pounds (EGP) inclusive of applicable taxes, and shipping fees are itemized prior to order confirmation. By placing an order, you confirm the accuracy of your delivery details.',
  },
];

export function getThemeById(id: string): ThemeConfig | undefined {
  return CORE_THEMES.find((t) => t.id === id);
}
