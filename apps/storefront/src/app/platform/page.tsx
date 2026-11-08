'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store-context';

const DASHBOARD_URL =
  process.env.NEXT_PUBLIC_DASHBOARD_URL || 'https://matjary-dashboard.vercel.app';
const SALES_WHATSAPP =
  process.env.NEXT_PUBLIC_SALES_WHATSAPP || '201000000000';

// Conservative EGP/USD bank rate including 10% international card FX markup
const EFFECTIVE_USD_TO_EGP = 55;

interface PricingTier {
  id: 'starter' | 'growth' | 'pro';
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  taglineEn: string;
  monthlyEgp: number;
  annualMonthlyEgp: number;
  annualTotalEgp: number;
  popular?: boolean;
  featuresAr: string[];
  featuresEn: string[];
}

interface DfyPackage {
  id: string;
  badgeAr: string;
  badgeEn: string;
  titleAr: string;
  titleEn: string;
  priceAr: string;
  priceEn: string;
  turnaroundAr: string;
  turnaroundEn: string;
  includesAnnualPlan?: boolean;
  deliverablesAr: string[];
  deliverablesEn: string[];
  whatsappMessageAr: string;
  whatsappMessageEn: string;
}

const PRICING_TIERS: PricingTier[] = [
  {
    id: 'starter',
    nameAr: 'باقة البداية (Starter)',
    nameEn: 'Starter',
    taglineAr: 'مثالية للمتاجر الناشئة وتجار إنستجرام وفيسبوك',
    taglineEn: 'Ideal for emerging brands & social commerce sellers',
    monthlyEgp: 299,
    annualMonthlyEgp: 239,
    annualTotalEgp: 2870,
    featuresAr: [
      '٠٪ عمولة مبيعات على جميع الطلبات',
      'حتى ١٠٠ منتج متعدد المقاسات والألوان',
      'الدفع عند الاستلام (COD) + إنستاباي + بطاقات ميزة والمحافظ',
      'ربط مباشر مع شحن بوسطة (٢٧ محافظة)',
      'نطاق فرعي مجاني محمي بشهادة SSL',
      'دعم الدفع بالبطاقات أو كود فوري (Fawry Pay)',
    ],
    featuresEn: [
      '0% sales commission on all orders',
      'Up to 100 multi-variant products',
      'COD + InstaPay + Meeza Cards & Mobile Wallets',
      'Direct Bosta shipping across all 27 governorates',
      'Free SSL-secured Matjary subdomain',
      'Pay subscription via Card or 10-digit Fawry code',
    ],
  },
  {
    id: 'growth',
    nameAr: 'باقة النمو (Growth)',
    nameEn: 'Growth',
    taglineAr: 'الأكثر طلباً للعلامات التجارية السريعة النمو في مصر',
    taglineEn: 'Best for scaling Egyptian D2C brands cutting COD returns',
    monthlyEgp: 699,
    annualMonthlyEgp: 559,
    annualTotalEgp: 6710,
    popular: true,
    featuresAr: [
      'كل مميزات البداية + عدد منتجات غير محدود',
      'ربط دومين خاص باسم علامتك (.com / .eg)',
      'بوت واتساب التفاعلي لتأكيد طلبات COD وتقليل المرتجعات',
      'ربط Meta & TikTok Pixel + Conversions API (CAPI)',
      'استرداد السلات المتروكة تلقائياً عبر واتساب',
      '٣ حسابات موظفين بصلاحيات مستقلة + كوبونات خصم ذكية',
    ],
    featuresEn: [
      'Everything in Starter + Unlimited products',
      'Custom brand domain (.com / .eg) with auto-SSL',
      '2-Way WhatsApp COD Confirmation Bot (<8% returns)',
      'Meta & TikTok Pixel + Server-Side CAPI',
      'Automated WhatsApp abandoned cart recovery',
      '3 staff accounts with RBAC + smart promo codes',
    ],
  },
  {
    id: 'pro',
    nameAr: 'باقة الاحتراف (Pro)',
    nameEn: 'Pro',
    taglineAr: 'للشركات والمصانع ذات الفروع والمخازن المتعددة',
    taglineEn: 'For high-volume enterprises & multi-branch retailers',
    monthlyEgp: 1499,
    annualMonthlyEgp: 1199,
    annualTotalEgp: 14390,
    featuresAr: [
      'كل مميزات النمو + إدارة مخازن وفروع متعددة',
      'إصدار فواتير ضريبية إلكترونية ١٤٪ (مصلحة الضرائب ETA)',
      'تسوية تحصيلات شركات الشحن (COD Reconciliation)',
      '١٠ حسابات موظفين مع سجل مراجعة كامل (Audit Log)',
      'مدير حساب مخصص ودعم فني ذو أولوية عبر واتساب',
      'واجهات برمجية (Webhooks & ERP API) مخصصة',
    ],
    featuresEn: [
      'Everything in Growth + Multi-warehouse inventory',
      'Automated ETA 14% VAT E-Invoicing integration',
      'Automated courier COD cash remittance ledger',
      '10 staff seats with full security audit logs',
      'Dedicated account manager & priority SLA support',
      'Custom ERP webhooks & high-throughput API access',
    ],
  },
];

const DFY_PACKAGES: DfyPackage[] = [
  {
    id: 'turnkey-launch',
    badgeAr: 'الأكثر مبيعاً — يشمل اشتراك سنة كاملة مجاناً',
    badgeEn: 'Best Value — Includes 1-Year SaaS Plan',
    titleAr: 'باقة التأسيس المتكامل وتسليم المفتاح خلال ٤٨ ساعة',
    titleEn: 'Turnkey Store Launch in 48 Hours',
    priceAr: '٣,٥٠٠ – ٥,٠٠٠ ج.م',
    priceEn: 'EGP 3,500 – 5,000',
    turnaroundAr: 'تسليم خلال ٤٨ ساعة عمل',
    turnaroundEn: 'Delivered in 48 business hours',
    includesAnnualPlan: true,
    deliverablesAr: [
      'شامل اشتراك متجري لمدة سنة كاملة (توفير حتى ٦,٧١٠ ج.م)',
      'ضبط الهوية البصرية والقالب وربط الدومين الخاص بك',
      'تفعيل بوابات الدفع الإلكتروني وميزة وفودافون كاش وإنستاباي',
      'ضبط تسعير الشحن لجميع المحافظات الـ ٢٧ وربط بوليصة بوسطة',
      'مكالمة تدريب عملية لمدة ساعة لفريق المبيعات وخدمة العملاء',
    ],
    deliverablesEn: [
      'Includes 1 Full Year Matjary SaaS Subscription',
      'Brand theme customization & custom domain DNS setup',
      'Live Card, Meeza, Mobile Wallets & InstaPay setup',
      '27-governorate shipping rules & Bosta AWB integration',
      '1-hour live onboarding & operations training call',
    ],
    whatsappMessageAr:
      'مرحباً فريق متجري، أرغب في حجز (باقة التأسيس المتكامل وتسليم المفتاح خلال ٤٨ ساعة) لمتجري.',
    whatsappMessageEn:
      'Hello Matjary team, I would like to book Package 1: Turnkey Store Launch in 48 Hours.',
  },
  {
    id: 'catalog-migration',
    badgeAr: 'نقل الكتالوج وكتابة المحتوى البيعي',
    badgeEn: 'Done-For-You Catalog & SEO',
    titleAr: 'نقل المنتجات وكتابة الوصف البيعي بالعربية والإنجليزية',
    titleEn: 'Catalog Migration & Arabic Copywriting',
    priceAr: '٢,٥٠٠ – ٦,٠٠٠ ج.م (٢٥ ج.م / منتج)',
    priceEn: 'EGP 2,500 – 6,000 (EGP 25 / item)',
    turnaroundAr: '١٠٠ إلى ٢٤٠ منتج خلال ٧٢ ساعة',
    turnaroundEn: '100–240 SKUs in 72 hours',
    deliverablesAr: [
      'سحب وتنظيم المنتجات من إنستجرام أو شيت إكسل أو شوبيفاي',
      'كتابة وصف تسويقي مقنع باللهجة المصرية/العربية الفصحى ومحفز للشراء',
      'ضغط وتحسين صور المنتجات بصيغة WebP لسرعة فتح فائقة على باقات الموبايل',
      'تقسيم المقاسات والألوان ورموز المخزون (SKU) بدقة كاملة',
    ],
    deliverablesEn: [
      'Import products from Instagram, Excel, Shopify, or WooCommerce',
      'High-converting bilingual Arabic & English product descriptions',
      'Mobile WebP image compression for instant 4G loading',
      'Complete size/color variant matrix & SKU stock mapping',
    ],
    whatsappMessageAr:
      'مرحباً فريق متجري، أرغب في الاستفسار عن (باقة نقل المنتجات وكتابة الوصف البيعي).',
    whatsappMessageEn:
      'Hello Matjary team, I would like to book Package 2: Catalog Migration & Copywriting.',
  },
  {
    id: 'whatsapp-cod-bot',
    badgeAr: 'تقليل مرتجعات الشحن تحت ٨٪',
    badgeEn: 'Slash COD Returns Below 8%',
    titleAr: 'إعداد بوت واتساب الرسمي لتأكيد طلبات الدفع عند الاستلام',
    titleEn: 'WhatsApp Sales & 2-Way COD Bot Setup',
    priceAr: '٢,٥٠٠ ج.م (دفعة واحدة)',
    priceEn: 'EGP 2,500 (One-time)',
    turnaroundAr: 'تفعيل خلال ٤٨ ساعة',
    turnaroundEn: 'Live in 48 hours',
    deliverablesAr: [
      'توثيق مدير أعمال ميتا (Meta Business) وربط رقم واتساب الرسمي',
      'اعتماد قوالب الرسائل التفاعلية (✅ تأكيد الطلب / ❌ إلغاء الطلب)',
      'إيقاف طباعة بوليصة الشحن للطلبات الوهمية أو غير المؤكدة تلقائياً',
      'إرسال إشعارات تتبع الشحنة لحظة بلحظة للعميل عبر واتساب',
    ],
    deliverablesEn: [
      'Meta Business verification & official Cloud API number binding',
      'Pre-approved Arabic interactive [Confirm / Cancel] COD templates',
      'Auto-hold unconfirmed COD orders before courier dispatch',
      'Automated real-time Bosta tracking updates on WhatsApp',
    ],
    whatsappMessageAr:
      'مرحباً فريق متجري، أرغب في حجز (باقة إعداد بوت واتساب الرسمي لتأكيد طلبات COD).',
    whatsappMessageEn:
      'Hello Matjary team, I would like to book Package 3: WhatsApp Sales & 2-Way COD Bot Setup.',
  },
  {
    id: 'pixel-capi',
    badgeAr: 'مضاعفة عائد الإعلانات الممولة ROAS',
    badgeEn: 'Maximize Paid Ads ROAS',
    titleAr: 'ربط بيكسل ميتا وتيك توك السيرفري (Conversions API)',
    titleEn: 'Meta & TikTok CAPI Pixel Integration',
    priceAr: '٢,٠٠٠ ج.م (دفعة واحدة)',
    priceEn: 'EGP 2,000 (One-time)',
    turnaroundAr: 'تفعيل خلال ٢٤ ساعة',
    turnaroundEn: 'Live in 24 hours',
    deliverablesAr: [
      'ربط Meta Pixel + Server-Side CAPI لمنع ضياع بيانات iOS وحظر الإعلانات',
      'ربط TikTok Events API لتتبع عمليات الإضافة للسلة والشراء بدقة ١٠٠٪',
      'توليد رابط كتالوج المنتجات التلقائي لإعلانات Dynamic Product Ads',
      'اختبار أحداث الشراء الفعلية (Event Match Quality) قبل إطلاق الحملات',
    ],
    deliverablesEn: [
      'Server-side Meta Pixel + CAPI with event deduplication',
      'TikTok Events API purchase & checkout funnel tracking',
      'Automated live product feed sync for Dynamic Catalog Ads',
      'End-to-end Event Match Quality verification',
    ],
    whatsappMessageAr:
      'مرحباً فريق متجري، أرغب في حجز (باقة ربط Meta & TikTok CAPI Pixel).',
    whatsappMessageEn:
      'Hello Matjary team, I would like to book Package 4: Meta & TikTok CAPI Pixel Integration.',
  },
];

export default function MatjaryPlatformLandingPage() {
  const { locale, toggleLocale } = useStore();
  const isAr = locale === 'ar';

  const [billingCycle, setBillingCycle] = useState<'annual' | 'monthly'>('annual');
  const [monthlyGmvEgp, setMonthlyGmvEgp] = useState<number>(150000);
  const [storeNameDraft, setStoreNameDraft] = useState('');
  const [phoneDraft, setPhoneDraft] = useState('');

  // Savings Calculator: Shopify Basic ($39/mo + 2% 3rd-party gateway fee on GMV, billed in USD + 10% bank FX fee)
  const savingsMetrics = useMemo(() => {
    const shopifyMonthlySubEgp = 39 * EFFECTIVE_USD_TO_EGP; // ~2,145 EGP/mo
    const shopifyCommissionMonthlyEgp = Math.round(monthlyGmvEgp * 0.02); // 2% third-party payment gateway fee
    const competitorAnnualEgp = (shopifyMonthlySubEgp + shopifyCommissionMonthlyEgp) * 12;

    const matjaryGrowthAnnualEgp =
      billingCycle === 'annual' ? 6710 : 699 * 12;

    const annualSavingsEgp = Math.max(0, competitorAnnualEgp - matjaryGrowthAnnualEgp);
    return {
      shopifyMonthlySubEgp,
      shopifyCommissionMonthlyEgp,
      competitorAnnualEgp,
      matjaryGrowthAnnualEgp,
      annualSavingsEgp,
    };
  }, [monthlyGmvEgp, billingCycle]);

  const formatNumber = (val: number) =>
    new Intl.NumberFormat(isAr ? 'ar-EG' : 'en-EG').format(Math.round(val));

  const handleTrialLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({ signup: '1', trial: '14d' });
    if (storeNameDraft.trim()) params.set('storeName', storeNameDraft.trim());
    if (phoneDraft.trim()) params.set('phone', phoneDraft.trim());
    window.location.href = `${DASHBOARD_URL}?${params.toString()}`;
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 selection:bg-emerald-500 selection:text-slate-950">
      {/* Top SaaS Announcement Strip */}
      <div className="bg-emerald-500 text-slate-950 text-xs sm:text-sm font-bold py-2 px-4 text-center">
        {isAr
          ? '🚀 عرض الإطلاق التجاري في مصر: ١٤ يوماً تجربة مجانية بدون بطاقة بنكية + خصم ٢٠٪ على الباقات السنوية!'
          : '🚀 Egypt Commercial Launch: 14-Day Free Trial (No Credit Card Required) + Save 20% on Annual Plans!'}
      </div>

      {/* Platform Sticky Header */}
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
              {isAr ? 'م' : 'M'}
            </div>
            <div>
              <span className="font-extrabold text-lg text-white tracking-tight block leading-none">
                {isAr ? 'منصة متجري' : 'Matjary Cloud'}
              </span>
              <span className="text-[11px] text-emerald-400 font-semibold">
                {isAr ? 'التجارة الإلكترونية المصرية' : 'Egypt E-Commerce OS'}
              </span>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-slate-300">
            <a href="#features" className="hover:text-emerald-400 transition">
              {isAr ? 'المميزات' : 'Features'}
            </a>
            <a href="#pricing" className="hover:text-emerald-400 transition">
              {isAr ? 'الباقات والأسعار' : 'Pricing'}
            </a>
            <a href="#calculator" className="hover:text-emerald-400 transition">
              {isAr ? 'حاسبة التوفير' : 'Savings Calculator'}
            </a>
            <a href="#dfy-packages" className="hover:text-emerald-400 transition text-amber-300">
              {isAr ? '✨ باقات تسليم المفتاح' : '✨ Done-For-You Launch'}
            </a>
            <Link href="/" className="hover:text-white transition">
              {isAr ? 'معاينة متجر حي ↗' : 'Live Demo Store ↗'}
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleLocale}
              className="px-3 py-2 rounded-xl border border-slate-700 hover:border-slate-500 text-xs font-bold text-slate-200 transition"
            >
              {isAr ? 'English' : 'العربية'}
            </button>

            <a
              href={DASHBOARD_URL}
              className="hidden sm:inline-flex items-center px-3.5 py-2 rounded-xl border border-slate-700 hover:bg-slate-800 text-xs font-bold text-white transition"
            >
              {isAr ? 'دخول التجار' : 'Merchant Login'}
            </a>

            <a
              href={`${DASHBOARD_URL}?signup=1`}
              className="inline-flex items-center px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg shadow-emerald-500/20 transition"
            >
              {isAr ? 'ابدأ متجرك مجاناً' : 'Start Free Trial'}
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section (Milestone 4.1) */}
      <section className="relative overflow-hidden py-16 sm:py-24 px-4 sm:px-6 border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6 text-start">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
              <span>🇪🇬</span>
              <span>
                {isAr
                  ? 'مصممة خصيصاً للسوق المصري — بالجنيه المصري بدون رسوم دولارية'
                  : 'Built Purpose-First for Egypt — Billed in EGP with 0% USD Fees'}
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-white leading-tight">
              {isAr
                ? 'أنشئ متجرك الإلكتروني في ١٥ دقيقة بدون عمولة مبيعات وبأسرع تجربة شراء عبر الموبايل'
                : 'Launch Your Online Store in 15 Minutes with 0% Sales Commission & Instant Mobile Checkout'}
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              {isAr
                ? 'اربط بطاقات ميزة وفودافون كاش وإنستاباي وفوري وشحن بوسطة لجميع المحافظات الـ ٢٧ في خطوة واحدة، مع بوت واتساب الذكي لتأكيد طلبات الدفع عند الاستلام وتقليل المرتجعات من ٢٥٪ إلى أقل من ٨٪.'
                : 'Accept cards, Meeza, Vodafone Cash, InstaPay & Fawry, print Bosta waybills across all 27 governorates, and slash COD courier returns from 25% to under 8% with our automated 2-way WhatsApp bot.'}
            </p>

            {/* Instant 14-Day Trial Onboarding Form */}
            <form
              onSubmit={handleTrialLaunch}
              className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-2xl space-y-3 max-w-2xl"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={storeNameDraft}
                  onChange={(e) => setStoreNameDraft(e.target.value)}
                  placeholder={isAr ? 'اسم متجرك (مثال: الأناقة ستور)' : 'Your Store Name (e.g. Cairo Threads)'}
                  aria-label={isAr ? 'اسم المتجر' : 'Store Name'}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:border-emerald-500 focus:outline-none"
                />
                <input
                  type="tel"
                  dir="ltr"
                  value={phoneDraft}
                  onChange={(e) => setPhoneDraft(e.target.value)}
                  placeholder={isAr ? '010XXXXXXXX (رقم الموبايل المصري)' : '010XXXXXXXX (Egyptian Mobile)'}
                  aria-label={isAr ? 'رقم الموبايل' : 'Egyptian Mobile Number'}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="submit"
                  className="flex-1 min-h-[50px] px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm sm:text-base transition shadow-lg shadow-emerald-500/20"
                >
                  {isAr ? '🚀 ابدأ ١٤ يوماً مجاناً الآن' : '🚀 Start 14-Day Free Trial'}
                </button>
                <Link
                  href="/"
                  className="inline-flex items-center justify-center min-h-[50px] px-5 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-200 font-bold text-sm transition"
                >
                  {isAr ? '🛍️ جرب متجر فعلي حي' : '🛍️ Try Live Storefront'}
                </Link>
              </div>
              <p className="text-xs text-slate-400">
                {isAr
                  ? '✓ بدون بطاقة ائتمان للتجربة • ✓ ٠٪ عمولة على مبيعاتك • ✓ إلغاء في أي وقت'
                  : '✓ No credit card required • ✓ 0% transaction fees • ✓ Cancel anytime'}
              </p>
            </form>
          </div>

          {/* Right Column: Live Egyptian Commerce Stack Card */}
          <div className="lg:col-span-5">
            <div className="bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                    {isAr ? 'منظومة البيع والتحصيل المتكاملة' : 'All-in-One Egypt Stack'}
                  </span>
                  <h2 className="text-lg font-extrabold text-white mt-0.5">
                    {isAr ? 'جاهز للتحصيل والشحن من اليوم الأول' : 'Ready to Collect & Ship on Day 1'}
                  </h2>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-extrabold">
                  0% Commission
                </span>
              </div>

              <div className="space-y-3 text-start">
                {[
                  {
                    icon: '💳',
                    titleAr: 'بطاقات بنكية + كارت ميزة + المحافظ الإلكترونية',
                    titleEn: 'Credit / Debit + Meeza + Mobile Wallets',
                    descAr: 'تحصيل فوري بالفيزا وماستركارد وميزة وفودافون كاش وأورانج كاش',
                    descEn: 'Instant 3DS card checkout plus Vodafone, Orange & Etisalat Cash',
                  },
                  {
                    icon: '⚡',
                    titleAr: 'تحقق ذكي من تحويلات إنستاباي (InstaPay)',
                    titleEn: 'Verified InstaPay Checkout Flow',
                    descAr: 'استقبال رقم العملية وإيصال التحويل واعتماد الطلب بضغطة زر',
                    descEn: 'Capture 12-digit IPA reference & receipt with 1-click approval',
                  },
                  {
                    icon: '💬',
                    titleAr: 'بوت واتساب ثنائي الاتجاه لتأكيد COD',
                    titleEn: '2-Way WhatsApp COD Confirmation Bot',
                    descAr: 'يرسل رسالة تفاعلية [تأكيد / إلغاء] للعميل تلقائياً قبل الشحن',
                    descEn: 'Auto-sends interactive [Confirm / Cancel] buttons before dispatch',
                  },
                  {
                    icon: '📦',
                    titleAr: 'بوليصة بوسطة الذكية وتسوية الكاش',
                    titleEn: 'Live Bosta AWB & COD Cash Ledger',
                    descAr: 'طباعة بوليصة 4x6 حرارية وتتبع تحصيل الكاش لكل محافظة',
                    descEn: '1-click 4x6 thermal shipping labels & courier cash reconciliation',
                  },
                ].map((item) => (
                  <div
                    key={item.titleEn}
                    className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800/90"
                  >
                    <span className="text-2xl shrink-0" aria-hidden="true">
                      {item.icon}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        {isAr ? item.titleAr : item.titleEn}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                        {isAr ? item.descAr : item.descEn}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Platform Advantages (#features) */}
      <section id="features" className="py-16 px-4 sm:px-6 bg-slate-900/40 border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
              {isAr
                ? 'لماذا ينتقل التجار في مصر من المنصات الدولارية إلى متجري؟'
                : 'Why Egyptian Merchants Switch from USD Platforms to Matjary'}
            </h2>
            <p className="text-sm sm:text-base text-slate-400 mt-3">
              {isAr
                ? 'كل أداة تحتاجها لزيادة معدل التحويل، حماية هامش ربحك من رسوم العملة، وتقليل مرتجعات شركات الشحن.'
                : 'Every tool needed to boost mobile conversion, eliminate FX fees, and cut courier return losses.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-start">
            {[
              {
                metric: '0%',
                titleAr: 'صفر عمولة مبيعات أو تدبير عملة',
                titleEn: '0% Sales Fee & Zero USD Exposure',
                descAr: 'اشتراك ثابت بالجنيه المصري عبر بطاقتك المحلية أو كود فوري بدون خصم ١٠٪ تدبير عملة.',
                descEn: 'Flat EGP subscription payable via local card or Fawry kiosk with zero FX bank markups.',
              },
              {
                metric: '< 8%',
                titleAr: 'تقليل مرتجعات الدفع عند الاستلام',
                titleEn: 'Cut COD Return Losses Below 8%',
                descAr: 'فلترة الطلبات الوهمية وتأكيد العنوان عبر واتساب الرسمي قبل تسليم الشحنة لبوسطة.',
                descEn: 'Verify buyer intent and address via WhatsApp Cloud API before printing Bosta AWBs.',
              },
              {
                metric: '1.2s',
                titleAr: 'شراء في صفحة واحدة عبر الموبايل',
                titleEn: 'Sub-Second 1-Page Mobile Checkout',
                descAr: 'مصمم لسرعة باقات الموبايل ٤G في مصر مع قوالب عربية أصيلة لمختلف القطاعات.',
                descEn: 'Engineered for Egyptian 4G networks with native RTL typography & industry themes.',
              },
              {
                metric: '14% VAT',
                titleAr: 'متوافق مع الفاتورة الإلكترونية المصرية',
                titleEn: 'Native ETA E-Invoicing Ready',
                descAr: 'ربط مباشر مع منظومة مصلحة الضرائب المصرية وقانون حماية المستهلك ١٨١/٢٠١٨.',
                descEn: 'Built-in Egyptian Tax Authority (ETA) 14% VAT e-invoicing & Law 181/2018 templates.',
              },
            ].map((card) => (
              <div
                key={card.titleEn}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <span className="inline-block text-2xl font-extrabold text-emerald-400 mb-3">
                    {card.metric}
                  </span>
                  <h3 className="text-base font-bold text-white mb-2">
                    {isAr ? card.titleAr : card.titleEn}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    {isAr ? card.descAr : card.descEn}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive SaaS Pricing Plans (#pricing) */}
      <section id="pricing" className="py-16 sm:py-20 px-4 sm:px-6 border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
              {isAr
                ? 'باقات واضحة بالجنيه المصري — بدون أي رسوم خفية'
                : 'Transparent EGP Pricing — Zero Hidden Commissions'}
            </h2>
            <p className="text-sm sm:text-base text-slate-400 mt-3">
              {isAr
                ? 'ادفع شهرياً ببطاقتك البنكية أو سنوياً عبر البطاقة أو كود فوري (Fawry Pay) من أقرب منفذ واحصل على شهرين مجاناً.'
                : 'Pay monthly via card tokenization or prepay annually via Card or any Fawry kiosk and get 2 months free.'}
            </p>

            {/* Billing Cycle Switch */}
            <div className="inline-flex items-center p-1.5 rounded-2xl bg-slate-900 border border-slate-800 mt-6">
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition ${
                  billingCycle === 'annual'
                    ? 'bg-emerald-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {isAr ? 'سنوي (وفر ٢٠٪ 🔥)' : 'Annual (Save 20% 🔥)'}
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition ${
                  billingCycle === 'monthly'
                    ? 'bg-emerald-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {isAr ? 'شهري مرن' : 'Monthly'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {PRICING_TIERS.map((tier) => {
              const displayedMonthly =
                billingCycle === 'annual' ? tier.annualMonthlyEgp : tier.monthlyEgp;
              const features = isAr ? tier.featuresAr : tier.featuresEn;

              return (
                <div
                  key={tier.id}
                  className={`rounded-3xl p-7 flex flex-col justify-between text-start border transition ${
                    tier.popular
                      ? 'bg-slate-900 border-emerald-500 shadow-2xl shadow-emerald-500/10 relative'
                      : 'bg-slate-900/60 border-slate-800'
                  }`}
                >
                  {tier.popular && (
                    <span className="absolute -top-3.5 start-6 px-3.5 py-1 rounded-full bg-emerald-500 text-slate-950 text-xs font-extrabold shadow">
                      {isAr ? '⭐ الأكثر اختياراً للتجار' : '⭐ Most Popular'}
                    </span>
                  )}

                  <div>
                    <h3 className="text-xl font-extrabold text-white">
                      {isAr ? tier.nameAr : tier.nameEn}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 min-h-[34px]">
                      {isAr ? tier.taglineAr : tier.taglineEn}
                    </p>

                    <div className="my-6 pb-6 border-b border-slate-800">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-4xl font-extrabold text-white">
                          {formatNumber(displayedMonthly)}
                        </span>
                        <span className="text-sm font-bold text-slate-300">
                          {isAr ? 'ج.م / شهر' : 'EGP / mo'}
                        </span>
                      </div>
                      <p className="text-xs text-emerald-400 font-semibold mt-1.5">
                        {billingCycle === 'annual'
                          ? isAr
                            ? `تُدفع سنوياً (${formatNumber(tier.annualTotalEgp)} ج.م/سنة شاملة الضريبة) — متاح الدفع عبر فوري`
                            : `Billed annually (EGP ${formatNumber(tier.annualTotalEgp)}/yr incl. VAT) — Fawry available`
                          : isAr
                            ? 'تُجدد شهرياً تلقائياً بالجنيه المصري — شاملة ١٤٪ ض.ق.م'
                            : 'Billed monthly in EGP — inclusive of 14% VAT'}
                      </p>
                    </div>

                    <ul className="space-y-3 text-sm text-slate-200 mb-8">
                      {features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <span className="text-emerald-400 font-extrabold mt-0.5" aria-hidden="true">
                            ✓
                          </span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <a
                    href={`${DASHBOARD_URL}?signup=1&plan=${tier.id}&cycle=${billingCycle}`}
                    className={`w-full min-h-[48px] inline-flex items-center justify-center rounded-xl font-extrabold text-sm transition ${
                      tier.popular
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20'
                        : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                    }`}
                  >
                    {isAr ? 'ابدأ ١٤ يوماً مجاناً في هذه الباقة' : 'Start 14-Day Free Trial'}
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Shopify & USD Platform Savings Calculator (#calculator) */}
      <section id="calculator" className="py-16 sm:py-20 px-4 sm:px-6 bg-slate-900/50 border-b border-slate-800/80">
        <div className="max-w-5xl mx-auto bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-2xl">
          <div className="text-start sm:text-center max-w-2xl mx-auto mb-8">
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-bold mb-2">
              {isAr ? 'حاسبة التوفير السنوي (بالجنيه المصري)' : 'Annual EGP Savings Calculator'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              {isAr
                ? 'احسب كم ستوفر سنوياً عند الانتقال من المنصات الدولارية إلى متجري'
                : 'See How Much You Save Annually vs. USD & Commission Platforms'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-2">
              {isAr
                ? 'المنصات الأجنبية تفرض اشتراكاً بالدولار (+١٠٪ عمولة تدبير عملة بالبنوك) بالإضافة إلى ٢٪ عمولة بوابات دفع خارجية على كل طلب.'
                : 'Foreign platforms charge USD subscriptions (+10% bank FX markup) plus up to 2% third-party payment gateway fees on every order.'}
            </p>
          </div>

          <div className="space-y-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <label htmlFor="gmv-slider" className="text-sm font-bold text-slate-200">
                  {isAr ? 'متوسط مبيعات متجرك الشهرية:' : 'Your Monthly Store Sales (GMV):'}
                </label>
                <span className="text-2xl font-extrabold text-emerald-400">
                  {formatNumber(monthlyGmvEgp)} {isAr ? 'ج.م / شهرياً' : 'EGP / month'}
                </span>
              </div>
              <input
                id="gmv-slider"
                type="range"
                min={25000}
                max={1000000}
                step={25000}
                value={monthlyGmvEgp}
                onChange={(e) => setMonthlyGmvEgp(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer h-2.5 bg-slate-800 rounded-lg"
              />
              <div className="flex justify-between text-[11px] text-slate-500 mt-1.5" dir="ltr">
                <span>25,000 EGP</span>
                <span>250,000 EGP</span>
                <span>500,000 EGP</span>
                <span>1,000,000 EGP</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-start pt-2">
              <div className="p-5 rounded-2xl bg-slate-950 border border-rose-500/30">
                <p className="text-xs font-bold text-rose-400">
                  {isAr ? 'تكلفة المنصات الدولارية + ٢٪ عمولة' : 'USD Platform + 2% Gateway Fee'}
                </p>
                <p className="text-2xl font-extrabold text-white mt-2">
                  {formatNumber(savingsMetrics.competitorAnnualEgp)}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    {isAr ? 'ج.م / سنة' : 'EGP / yr'}
                  </span>
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {isAr
                    ? `شاملة اشتراك دولاري + ${formatNumber(savingsMetrics.shopifyCommissionMonthlyEgp)} ج.م عمولة شهرياً`
                    : `Includes USD plan + EGP ${formatNumber(savingsMetrics.shopifyCommissionMonthlyEgp)}/mo commission`}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800">
                <p className="text-xs font-bold text-slate-300">
                  {isAr ? 'تكلفة باقة النمو في متجري (٠٪ عمولة)' : 'Matjary Growth Plan (0% Fee)'}
                </p>
                <p className="text-2xl font-extrabold text-white mt-2">
                  {formatNumber(savingsMetrics.matjaryGrowthAnnualEgp)}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    {isAr ? 'ج.م / سنة' : 'EGP / yr'}
                  </span>
                </p>
                <p className="text-[11px] text-emerald-400 mt-1">
                  {isAr
                    ? 'ثابتة ١٠٠٪ بالجنيه المصري مهما تضاعفت مبيعاتك'
                    : '100% flat EGP cost regardless of how high your sales grow'}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-emerald-500/15 border border-emerald-500">
                <p className="text-xs font-extrabold text-emerald-300">
                  {isAr ? '💰 صافي ربح إضافي يبقى في جيبك سنوياً' : '💰 Net Annual Profit Kept in Your Pocket'}
                </p>
                <p className="text-3xl font-extrabold text-emerald-400 mt-2">
                  {formatNumber(savingsMetrics.annualSavingsEgp)}{' '}
                  <span className="text-sm font-bold">{isAr ? 'ج.م' : 'EGP'}</span>
                </p>
                <p className="text-[11px] text-emerald-200 mt-1">
                  {isAr ? 'وفّر هذا المبلغ لتمويل إعلاناتك وبضاعتك!' : 'Reinvest directly into inventory & ads!'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* High-Ticket Done-For-You (DFY) Launch Packages (#dfy-packages — Milestone 4.3) */}
      <section id="dfy-packages" className="py-16 sm:py-20 px-4 sm:px-6 border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="inline-block px-3.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-xs font-extrabold mb-3">
              {isAr
                ? '✨ خدمات التأسيس السريع وتسليم المفتاح (Done-For-You)'
                : '✨ Concierge Done-For-You Store Launch Services'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
              {isAr
                ? 'ليس لديك وقت للإعداد؟ فريقنا يبني ويُطلق متجرك بالكامل خلال ٤٨ ساعة'
                : 'Short on Time? Our Team Builds & Launches Your Entire Store in 48 Hours'}
            </h2>
            <p className="text-sm sm:text-base text-slate-400 mt-3">
              {isAr
                ? 'اختر باقة التأسيس الجاهز واستلم متجرك مربوطاً ببوابات الدفع وشركة الشحن وبوت واتساب وبيكسل الإعلانات جاهزاً لاستقبال الطلبات فوراً.'
                : 'Hand over your logo and product sheet—we configure payments, Bosta shipping, WhatsApp COD automation, and ad pixels for immediate revenue.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-start">
            {DFY_PACKAGES.map((pkg) => {
              const waText = encodeURIComponent(
                isAr ? pkg.whatsappMessageAr : pkg.whatsappMessageEn,
              );
              const waHref = `https://wa.me/${SALES_WHATSAPP}?text=${waHrefSafe(waText)}`;
              const deliverables = isAr ? pkg.deliverablesAr : pkg.deliverablesEn;

              return (
                <div
                  key={pkg.id}
                  className={`rounded-3xl p-7 flex flex-col justify-between border ${
                    pkg.includesAnnualPlan
                      ? 'bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 border-amber-400/60 shadow-xl'
                      : 'bg-slate-900/70 border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <span className="px-3 py-1 rounded-full bg-amber-400/15 text-amber-300 text-xs font-extrabold">
                        {isAr ? pkg.badgeAr : pkg.badgeEn}
                      </span>
                      <span className="text-xs text-slate-400 font-semibold">
                        ⏱ {isAr ? pkg.turnaroundAr : pkg.turnaroundEn}
                      </span>
                    </div>

                    <h3 className="text-xl font-extrabold text-white">
                      {isAr ? pkg.titleAr : pkg.titleEn}
                    </h3>

                    <p className="text-2xl font-extrabold text-emerald-400 mt-3 mb-5">
                      {isAr ? pkg.priceAr : pkg.priceEn}
                    </p>

                    <ul className="space-y-2.5 text-sm text-slate-200 mb-6">
                      {deliverables.map((line) => (
                        <li key={line} className="flex items-start gap-2.5">
                          <span className="text-amber-400 font-bold mt-0.5" aria-hidden="true">
                            ✦
                          </span>
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] hover:opacity-95 text-slate-950 font-extrabold text-sm transition shadow-md"
                  >
                    <span>💬</span>
                    <span>
                      {isAr
                        ? 'احجز الباقة عبر مبيعات واتساب الآن'
                        : 'Book Package via WhatsApp Sales'}
                    </span>
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Egyptian Legal & Fiscal Compliance Strip (#compliance — Milestone 4.2) */}
      <section id="compliance" className="py-12 px-4 sm:px-6 bg-slate-900/40 border-b border-slate-800">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 text-start">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <h3 className="text-sm font-extrabold text-white mb-1.5">
              🧾 {isAr ? 'منظومة الفاتورة الإلكترونية المصرية (ETA 14% VAT)' : 'Egyptian Tax Authority (ETA) 14% VAT'}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isAr
                ? 'إصدار فواتير إلكترونية ضريبية متوافقة مع مصلحة الضرائب المصرية لجميع اشتراكات المنصة ومعاملات المتاجر المسجلة.'
                : 'Automated OAuth2 electronic tax invoicing compliant with Egypt ETA v1.0 standards and 14% VAT.'}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <h3 className="text-sm font-extrabold text-white mb-1.5">
              ⚖️ {isAr ? 'التزام كامل بقانون حماية المستهلك ١٨١/٢٠١٨' : 'Consumer Protection Law 181/2018'}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isAr
                ? 'جميع المتاجر تتضمن تلقائياً سياسات الاستبدال والاسترجاع خلال ١٤/٣٠ يوماً وبيانات التواصل الإلزامية لحماية التاجر والمشتري.'
                : 'Every generated storefront ships with pre-built 14/30-day statutory return policies and clear merchant contact disclosures.'}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <h3 className="text-sm font-extrabold text-white mb-1.5">
              🔐 {isAr ? 'عزل بيانات المتاجر وقانون حماية البيانات ١٥١/٢٠٢٠' : 'PDPL Law 151/2020 & RLS Isolation'}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isAr
                ? 'تشفير مفاتيح الدفع بمعيار AES-256-GCM وعزل قواعد بيانات كل تاجر بسياسات Row-Level Security صارمة.'
                : 'Merchant payment keys are encrypted with AES-256-GCM and isolated via PostgreSQL Row-Level Security.'}
            </p>
          </div>
        </div>
      </section>

      {/* Platform Footer */}
      <footer className="py-10 px-4 sm:px-6 bg-slate-950 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
            <span className="font-bold text-slate-200">
              {isAr
                ? `© ${new Date().getFullYear()} شركة متجري لتقنية التجارة الإلكترونية (Matjary SaaS) — القاهرة، مصر`
                : `© ${new Date().getFullYear()} Matjary Commerce Technologies — Cairo, Egypt`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link href="/" className="hover:text-white transition">
              {isAr ? 'المتجر التجريبي الحي' : 'Live Demo Storefront'}
            </Link>
            <Link href="/track" className="hover:text-white transition">
              {isAr ? 'تتبع الشحنات' : 'Track Shipment'}
            </Link>
            <a href={DASHBOARD_URL} className="hover:text-white transition">
              {isAr ? 'لوحة تحكم التاجر' : 'Merchant Dashboard'}
            </a>
            <a href="/status.html" className="hover:text-emerald-400 transition">
              {isAr ? 'حالة المنصة (99.98%)' : 'System Status (99.98%)'}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function waHrefSafe(encodedText: string): string {
  return encodedText;
}

