'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AgencyNavbar } from '@/components/agency/AgencyNavbar';
import { AgencyFooter } from '@/components/agency/AgencyFooter';
import { HoloStoreCanvas3D } from '@/components/agency/HoloStoreCanvas3D';
import { ParticlesBackground } from '@/components/agency/ParticlesBackground';
import { TiltCard } from '@/components/agency/TiltCard';
import { ProjectScopeCalculator } from '@/components/agency/ProjectScopeCalculator';
import { StartProjectModal } from '@/components/agency/StartProjectModal';

export default function AgencyPage() {
  const [locale, setLocale] = useState<'ar' | 'en'>('ar');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState<{
    basePlan?: string;
    addons?: string[];
    total?: number;
  }>();

  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  const isAr = locale === 'ar';

  const toggleLocale = () => {
    const next = isAr ? 'en' : 'ar';
    setLocale(next);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
      document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr';
    }
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
      document.documentElement.dir = isAr ? 'rtl' : 'ltr';
    }
  }, [locale, isAr]);

  const openModalWithData = (data?: {
    basePlan?: string;
    addons?: string[];
    total?: number;
  }) => {
    setModalData(data);
    setModalOpen(true);
  };

  // Case Studies
  const caseStudies = [
    {
      id: 'anaka',
      titleAr: 'براند أنسجة — أزياء فاخرة',
      titleEn: 'Anaka Luxury Fashion',
      badgeAr: 'أزياء وقطن مصري',
      badgeEn: 'Apparel & Cotton',
      metric: '+380%',
      metricLabelAr: 'قفزة في معدل التحويل والمبيعات',
      metricLabelEn: 'Conversion Rate Jump',
      speed: '0.38s',
      descAr: 'تحويل متجر إنستجرام تقليدي إلى تجربة تسوق 3D سينمائية مع ربط لحظي لإنستاباي وبوسطة للشحن السريع.',
      descEn: 'Transformed an Instagram boutique into an immersive 3D store with instant InstaPay settlement and 27-governorate shipping sync.',
      color: 'purple',
    },
    {
      id: 'aura',
      titleAr: 'أورا إلكترونيكس — تكنولوجيا واكسسوارات',
      titleEn: 'Aura Tech & Hardware',
      badgeAr: 'أجهزة وإلكترونيات',
      badgeEn: 'Electronics',
      metric: '0.31s',
      metricLabelAr: 'سرعة التحميل (Google PageSpeed 99)',
      metricLabelEn: 'Load Time (PageSpeed 99)',
      speed: '99/100',
      descAr: 'تصميم فائق السرعة مع صفحة دفع مخصصة في خطوة واحدة قللت السلات المتروكة بنسبة ٤٢٪.',
      descEn: 'Ultra-fast Next.js architecture with 1-step express checkout that slashed abandoned carts by 42%.',
      color: 'emerald',
    },
    {
      id: 'gourmet',
      titleAr: 'لو جورميه — أغذية ومنتجات عضوية',
      titleEn: 'Le Gourmet Artisanal',
      badgeAr: 'أغذية فاخرة',
      badgeEn: 'Artisanal Food',
      metric: '450+',
      metricLabelAr: 'طلب يومي آلي بدون تدخل يدوي',
      metricLabelEn: 'Daily Automated Orders',
      speed: '0.42s',
      descAr: 'أتمتة كاملة لإصدار الفواتير وبوالص الشحن عبر ٢٧ محافظة مصرية بدون أي رسوم أو عمولات مبيعات.',
      descEn: 'Full fulfillment automation across all 27 governorates with 0% platform commission on any order.',
      color: 'cyan',
    },
  ];

  // Pricing Packages
  const pricingTiers = [
    {
      id: 'launch',
      nameAr: 'باقة الانطلاقة (Launch)',
      nameEn: 'Launch Package',
      taglineAr: 'مثالية للمتاجر الناشئة وبراندات السوشيال ميديا',
      taglineEn: 'Perfect for emerging brands & social commerce',
      priceEgp: '4,900',
      priceUsd: '$99',
      popular: false,
      turnaroundAr: '٥ - ٧ أيام عمل',
      turnaroundEn: '5 - 7 business days',
      featuresAr: [
        'متجر كامل ثنائي اللغة (عربي / إنجليزي)',
        'تصميم واجهة متجاوب فائق السرعة والأناقة',
        'تفعيل الدفع عند الاستلام (COD) + إنستاباي',
        'ربط آلي مع شحن بوسطة لجميع المحافظات',
        'رفع حتى ٥٠ منتج بجميع المقاسات والألوان',
        'ربط دومين مخصص مجاناً (.com أو .eg)',
        '٠٪ عمولة مبيعات على جميع الطلبات مدى الحياة',
        'ضمان ودعم فني مجاني لمدة ٣٠ يوماً',
      ],
      featuresEn: [
        'Full bilingual store (Arabic & English)',
        'Ultra-fast responsive mobile-first UI',
        'Cash on delivery (COD) + InstaPay setup',
        'Bosta courier integration (27 governorates)',
        'Up to 50 products uploaded with variants',
        'Free custom domain connection (.com / .eg)',
        '0% sales commission forever',
        '30 days post-launch warranty & support',
      ],
      whatsappMsgAr: 'مرحباً، أود الاستفسار والبدء في حجز "باقة الانطلاقة" (4,900 ج.م)',
      whatsappMsgEn: 'Hello, I want to book the "Launch Package" (EGP 4,900)',
    },
    {
      id: 'scale',
      nameAr: 'باقة النمو والتوسع (Scale)',
      nameEn: 'Scale Package',
      taglineAr: 'الأكثر طلباً للبراندات الراغبة في مضاعفة المبيعات',
      taglineEn: 'Our most popular tier for high-growth merchants',
      priceEgp: '9,900',
      priceUsd: '$199',
      popular: true,
      turnaroundAr: '٧ - ١٠ أيام عمل',
      turnaroundEn: '7 - 10 business days',
      featuresAr: [
        'كل مزايا باقة الانطلاقة بالكامل',
        'تصميم 3D تفاعلي حصري ومؤثرات حركية فاخرة',
        'تسريع فائق للمتجر (أقل من ثانية - PageSpeed 95+)',
        'ربط بوابات البطاقات والمحافظ (Paymob + Meeza)',
        'تفعيل بوت استرجاع السلات المتروكة عبر واتساب',
        'ربط البيكسل الإعلاني (Meta + TikTok + Google)',
        'تحسين الظهور في محركات البحث (Technical SEO)',
        'تدريب شخصي لك ولفريقك على إدارة المتجر',
        'أولوية الدعم الفني VIP لمدة ٦٠ يوماً',
      ],
      featuresEn: [
        'Everything in Launch Package',
        'Custom interactive 3D theme & luxury animations',
        'Sub-second turbo speed (PageSpeed 95+)',
        'Card & Wallet gateways (Paymob + Meeza)',
        'Automated WhatsApp abandoned cart recovery',
        'Full tracking pixels (Meta + TikTok + Google)',
        'Advanced Technical SEO optimization',
        '1-on-1 team dashboard training',
        '60 days VIP priority engineering support',
      ],
      whatsappMsgAr: 'مرحباً، أود الاستفسار والبدء في حجز "باقة النمو والتوسع" الأكثر طلباً (9,900 ج.م)',
      whatsappMsgEn: 'Hello, I want to book the "Scale Package" (EGP 9,900)',
    },
    {
      id: 'enterprise',
      nameAr: 'باقة المؤسسات (Enterprise)',
      nameEn: 'Enterprise & Bespoke',
      taglineAr: 'حلول برمجية مخصصة للشركات الكبرى وسلاسل الفروع',
      taglineEn: 'Custom architecture for enterprise brands & multi-branch',
      priceEgp: '19,500',
      priceUsd: '$390',
      popular: false,
      turnaroundAr: '١٤ - ٢١ يوم عمل',
      turnaroundEn: '14 - 21 business days',
      featuresAr: [
        'كل مزايا باقتي الانطلاقة والنمو',
        'معمارية برمجية مخصصة بالكامل (Headless / Custom API)',
        'نماذج ثلاثية الأبعاد تفاعلية للمنتجات (3D Viewer)',
        'ربط أنظمة الـ ERP ونقاط البيع والفروع المتعددة',
        'توزيع أحمال وسيرفرات فائقة تتحمل ملايين الزوار',
        'نظام ولاء ونقاط وعمولات تسويق بالعمولة (Affiliate)',
        'مهندس نمو وبرمجة مخصص لمشروعك 24/7',
        'عقد صيانة وضمان سنوي مع اتفاقية SLA',
      ],
      featuresEn: [
        'Everything in Launch & Scale',
        'Fully bespoke Headless architecture & custom APIs',
        'Interactive 3D product visualizer / configurator',
        'Multi-warehouse & ERP / POS integration',
        'High-concurrency load balancing for million-visitor surges',
        'Custom loyalty rewards & affiliate referral system',
        'Dedicated Senior Engineer & Growth Lead 24/7',
        'Annual maintenance agreement with guaranteed SLA',
      ],
      whatsappMsgAr: 'مرحباً، أود مناقشة تفاصيل وحلول "باقة المؤسسات والتخصيص الكامل"',
      whatsappMsgEn: 'Hello, I want to discuss the "Enterprise Bespoke Package"',
    },
  ];

  // FAQs
  const faqs = [
    {
      qAr: 'كم تستغرق مدة بناء وتجهيز المتجر حتى إطلاقه للجمهور؟',
      qEn: 'How long does it take to design and launch my store?',
      aAr: 'تستغرق باقة الانطلاقة ٥ إلى ٧ أيام عمل، وباقة النمو ٧ إلى ١٠ أيام. كما نوفر خيار التسليم السريع VIP خلال ٤٨ ساعة فقط إذا كنت بحاجة للإطلاق الفوري لحملتك الإعلانية.',
      aEn: 'The Launch package takes 5-7 business days, and Scale takes 7-10 days. We also offer a 48-Hour VIP Rush option if you need an immediate launch.',
    },
    {
      qAr: 'هل تأخذ منصة أو استوديو متجري أي عمولة أو نسبة على مبيعاتي؟',
      qEn: 'Does Matjary or the Studio take any commission on my sales?',
      aAr: 'إطلاقاً! ٠٪ عمولة مبيعات على كافة الطلبات مهما بلغت أرباحك ومبيعاتك. كل ما تبيعه يدخل حسابك بالكامل بنسبة ١٠٠٪.',
      aEn: 'Never! 0% platform sales commission forever, regardless of your volume. 100% of your revenue goes directly into your bank account.',
    },
    {
      qAr: 'كيف أستلم أموال مبيعاتي من إنستاباي والبطاقات البنكية؟',
      qEn: 'How do I receive payments from InstaPay and cards?',
      aAr: 'تحويلات إنستاباي ومحافظ فودافون كاش تصل مباشرة ولحظياً إلى حسابك البنكي أو عنوان الـ IPA الخاص بك بدون أي وسيط. ومبيعات البطاقات تُسوى تلقائياً في حسابك عبر بوابة الدفع المعتمدة.',
      aEn: 'InstaPay and mobile wallet transfers arrive instantly and directly into your own bank account or IPA address with zero intermediary hold. Card payments settle automatically via your verified gateway.',
    },
    {
      qAr: 'هل يمكنني ربط دوميني الخاص (.com أو .eg)؟',
      qEn: 'Can I connect my own custom domain (.com or .eg)?',
      aAr: 'نعم بالتأكيد! نقوم بربط دومينك الخاص وضبط إعدادات الـ DNS وشهادة الأمان المشفرة (SSL) مجاناً ضمن جميع الباقات.',
      aEn: 'Yes! We configure your custom domain, DNS records, and enterprise SSL encryption completely free in all packages.',
    },
    {
      qAr: 'ماذا لو احتجت إلى تعديل أو مساعدة بعد إطلاق المتجر؟',
      qEn: 'What if I need changes or support after the store launches?',
      aAr: 'جميع باقاتنا تأتي بضمان شامل مجاني من ٣٠ إلى ٦٠ يوماً يشمل أي تعديلات برمجية أو دعم فني مباشر عبر واتساب مع المهندس المسؤول عن متجرك.',
      aEn: 'Every package comes with a 30 to 60-day complete warranty covering technical support and tweaks directly with your dedicated engineer via WhatsApp.',
    },
  ];

  return (
    <div className="relative min-h-screen bg-[#07090e] text-slate-100 font-sans selection:bg-violet-500 selection:text-white overflow-x-hidden">
      {/* 3D Ambient Universe Particles */}
      <ParticlesBackground />

      {/* Bespoke Agency Navigation Bar */}
      <AgencyNavbar
        isAr={isAr}
        onToggleLocale={toggleLocale}
        onOpenModal={() => openModalWithData()}
      />

      <main className="relative z-10 pt-20">
        {/* ========================================================= */}
        {/* HERO SECTION WITH INTERACTIVE 3D HOLOGRAPHIC STORE        */}
        {/* ========================================================= */}
        <section className="relative px-4 sm:px-6 lg:px-8 pt-12 pb-20 md:pt-20 md:pb-28 overflow-hidden">
          {/* Subtle Ambient Radial Glows */}
          <div className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-gradient-to-tr from-violet-600/15 via-fuchsia-600/10 to-emerald-500/15 blur-[120px] rounded-full" />

          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* Left Column: Headline & Hero Copy */}
              <div className="lg:col-span-6 space-y-6 text-center lg:text-left rtl:lg:text-right">
                {/* Neon Badge */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/30 text-violet-300 text-xs font-bold tracking-wide shadow-[0_0_20px_rgba(139,92,246,0.2)]">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span>
                    {isAr
                      ? '⚡ استوديو متجري الرسمي — تصميم وبرمجة المتاجر الفاخرة'
                      : '⚡ Matjary Official Studio — Bespoke 3D E-Commerce Engineering'}
                  </span>
                </div>

                {/* Primary Hero Headline */}
                <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white leading-[1.15] tracking-tight">
                  {isAr ? (
                    <>
                      نبني متاجر إلكترونية{' '}
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-fuchsia-300 to-emerald-400 drop-shadow-[0_0_30px_rgba(168,85,247,0.4)]">
                        ثلاثية الأبعاد
                      </span>{' '}
                      تضاعف مبيعاتك وتسرق أنظار عملائك.
                    </>
                  ) : (
                    <>
                      We Engineer Immersive{' '}
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-fuchsia-300 to-emerald-400 drop-shadow-[0_0_30px_rgba(168,85,247,0.4)]">
                        3D E-Commerce Stores
                      </span>{' '}
                      Built to Outperform & Convert.
                    </>
                  )}
                </h1>

                {/* Subtitle */}
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl mx-auto lg:mx-0">
                  {isAr
                    ? 'تصميم حصري فائق الفخامة، ربط آلي لحظي مع إنستاباي وشحن بوسطة لـ ٢٧ محافظة، وسرعة استجابة خاطفة تحت ٠.٤ ثانية — مع ٠٪ عمولة مبيعات مدى الحياة.'
                    : 'Bespoke cyber-luxury aesthetics, native automated InstaPay & Bosta shipping synchronization across 27 governorates, and sub-0.4s load speed — with 0% platform sales commission.'}
                </p>

                {/* Primary CTA Buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => openModalWithData()}
                    className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-emerald-500 hover:from-violet-500 hover:to-emerald-400 text-white font-black text-sm shadow-[0_0_35px_rgba(168,85,247,0.45)] hover:shadow-[0_0_50px_rgba(16,185,129,0.55)] transition-all duration-300 hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
                  >
                    <span>✨</span>
                    <span>{isAr ? 'ابدأ مشروع متجرك الآن' : 'Start Your Project Now'}</span>
                  </button>

                  <a
                    href="https://wa.me/201141903057?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%D8%8C%20%D8%A3%D9%88%D8%AF%20%D8%AD%D8%AC%D8%B2%20%D8%A7%D8%B3%D8%AA%D8%B4%D8%A7%D8%B1%D8%A9%20%D9%85%D8%AC%D8%A7%D9%86%D9%8A%D8%A9%20%D9%84%D8%AA%D8%B7%D9%88%D9%8A%D8%B1%20%D9%85%D8%AA%D8%AC%D8%B1%D9%8A%20%D8%A7%D9%84%D8%A5%D9%84%D9%83%D8%AA%D8%B1%D9%88%D9%86%D9%8A"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/15 text-white font-bold text-sm transition-all duration-200 flex items-center justify-center gap-2 hover:border-emerald-500/40"
                  >
                    <span>💬</span>
                    <span>{isAr ? 'محادثة سريعة عبر واتساب' : 'Chat on WhatsApp'}</span>
                  </a>
                </div>

                {/* Proof Ticker Micro-Row */}
                <div className="pt-4 grid grid-cols-3 gap-4 border-t border-white/10 max-w-lg mx-auto lg:mx-0 text-center lg:text-left rtl:lg:text-right">
                  <div>
                    <div className="text-xl md:text-2xl font-black text-white">١٤٠+</div>
                    <div className="text-[11px] text-slate-400">
                      {isAr ? 'متجر تم إطلاقه' : 'Stores Launched'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xl md:text-2xl font-black text-emerald-400">٠.٣٨ ث</div>
                    <div className="text-[11px] text-slate-400">
                      {isAr ? 'متوسط سرعة الفتح' : 'Avg Page Speed'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xl md:text-2xl font-black text-violet-400">٠٪</div>
                    <div className="text-[11px] text-slate-400">
                      {isAr ? 'عمولة على المبيعات' : 'Sales Commission'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: 3D Holographic Interactive Viewport */}
              <div className="lg:col-span-6 relative">
                <div className="relative rounded-3xl bg-gradient-to-b from-white/[0.05] to-transparent p-2 border border-white/10 shadow-[0_0_60px_rgba(139,92,246,0.15)]">
                  {/* Glowing corner highlights */}
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-violet-500 rounded-tl-2xl pointer-events-none" />
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-emerald-400 rounded-tr-2xl pointer-events-none" />
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-emerald-400 rounded-bl-2xl pointer-events-none" />
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-violet-500 rounded-br-2xl pointer-events-none" />

                  {/* 3D Holo Canvas */}
                  <HoloStoreCanvas3D
                    isAr={isAr}
                    onSelectFeature={(feat) => {
                      const el = document.getElementById('services');
                      el?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  />

                  <div className="text-center py-2 text-[10px] text-slate-500">
                    👆 {isAr ? 'حرّك الماوس أو المس الشاشة للتفاعل مع المتجر ثلاثي الأبعاد والمدارات' : 'Move cursor or touch screen to orbit the 3D holographic store'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* LIVE METRICS & INTEGRATIONS TICKER                        */}
        {/* ========================================================= */}
        <section className="border-y border-white/10 bg-[#060810]/80 backdrop-blur-md py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-around gap-6 md:gap-10 text-center">
              <div className="flex items-center gap-3">
                <span className="text-2xl">⚡</span>
                <div className="text-left rtl:text-right">
                  <div className="text-xs font-bold text-white">InstaPay IPA Instant Sync</div>
                  <div className="text-[10px] text-slate-400">
                    {isAr ? 'تحصيل فوري بـ ٠٪ عمولة' : 'Instant 0% fee settlement'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-2xl">📦</span>
                <div className="text-left rtl:text-right">
                  <div className="text-xs font-bold text-white">Bosta Automated Logistics</div>
                  <div className="text-[10px] text-slate-400">
                    {isAr ? 'ربط آلي مع ٢٧ محافظة' : '27 Egyptian Governorates'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-2xl">💳</span>
                <div className="text-left rtl:text-right">
                  <div className="text-xs font-bold text-white">Paymob & Meeza Cards</div>
                  <div className="text-[10px] text-slate-400">
                    {isAr ? 'فيزا، ماستركارد، ومحافظ كاش' : 'Cards & Mobile Wallets'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-2xl">🚀</span>
                <div className="text-left rtl:text-right">
                  <div className="text-xs font-bold text-white">Next.js 15 & Edge CDN</div>
                  <div className="text-[10px] text-slate-400">
                    {isAr ? 'أسرع من شوبيفاي وسلة' : 'Faster than Shopify & Salla'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* INTERACTIVE 3D SERVICES SHOWCASE                          */}
        {/* ========================================================= */}
        <section id="services" className="py-24 px-4 sm:px-6 lg:px-8 relative">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400 text-xs font-semibold mb-3">
                <span>💎</span>
                <span>{isAr ? 'خدماتنا المتخصصة' : 'Specialized Engineering'}</span>
              </div>
              <h2 className="text-3xl md:text-5xl font-black text-white mb-4">
                {isAr ? 'حلول هندسية مصممة لمضاعفة الأرباح' : 'Engineering Engineered for Maximum Revenue'}
              </h2>
              <p className="text-sm md:text-base text-slate-400 leading-relaxed">
                {isAr
                  ? 'لا نكتفي بتركيب قوالب جاهزة؛ بل نبتكر لكل علامة تجارية هوية بصرية مذهلة ثلاثية الأبعاد مع بنية تحتية تقنية تضمن سرعة البرق ومعدلات تحويل قياسية.'
                  : 'We do not install off-the-shelf templates; we craft bespoke 3D brand experiences backed by elite cloud infrastructure for record-breaking conversions.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {/* Service 1 */}
              <TiltCard glowColor="purple">
                <div className="w-12 h-12 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-2xl mb-6 shadow-[0_0_20px_rgba(168,85,247,0.3)]">
                  🎨
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  {isAr ? 'تصميم واجهات 3D وتجربة تسوق سينمائية' : '3D Immersive Storefronts'}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed mb-6">
                  {isAr
                    ? 'تصميمات بصرية حصرية تدمج العناصر ثلاثية الأبعاد والمؤثرات التفاعلية لجذب انتباه المتسوقين ورفع متوسط سلة الشراء بنسبة تصل إلى +٤٠٪.'
                    : 'Bespoke UI/UX blending real-time 3D elements and micro-interactions that captivate shoppers and boost average order values.'}
                </p>
                <ul className="space-y-2 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <span className="text-violet-400">✓</span>
                    {isAr ? 'هوية بصرية ثلاثية الأبعاد متناسقة' : 'Custom 3D visual identity'}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-violet-400">✓</span>
                    {isAr ? 'مؤثرات تفاعلية تتجاوب مع حركة العميل' : 'Motion-reactive micro-interactions'}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-violet-400">✓</span>
                    {isAr ? 'توافق كامل مع شاشات الموبايل' : 'Pixel-perfect mobile responsiveness'}
                  </li>
                </ul>
              </TiltCard>

              {/* Service 2 */}
              <TiltCard glowColor="emerald">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-2xl mb-6 shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                  ⚡
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  {isAr ? 'ربط إنستاباي الآلي وبوابات الدفع' : 'Native Payment Integrations'}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed mb-6">
                  {isAr
                    ? 'تفعيل الدفع الفوري عبر إنستاباي (IPA) بـ ٠٪ عمولة، مع ربط بطاقات ميزة والفيزا والماستركارد ومحافظ كاش والتحقق الآلي من الإيصالات.'
                    : 'Direct 0% fee InstaPay IPA settlement, Meeza/Visa/Mastercard card gateways, and automated receipt matching.'}
                </p>
                <ul className="space-y-2 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <span className="text-emerald-400">✓</span>
                    {isAr ? 'تسوية لحظية إلى حسابك البنكي مباشرة' : 'Instant settlement directly to your bank'}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-emerald-400">✓</span>
                    {isAr ? 'تحقق ذكي يمنع الاحتيال وتكرار الإيصالات' : 'Anti-fraud receipt verification'}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-emerald-400">✓</span>
                    {isAr ? '٠٪ عمولة منصة على كافة المعاملات' : 'Zero platform commission'}
                  </li>
                </ul>
              </TiltCard>

              {/* Service 3 */}
              <TiltCard glowColor="cyan">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-2xl mb-6 shadow-[0_0_20px_rgba(6,182,212,0.3)]">
                  📦
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  {isAr ? 'ربط وأتمتة شحن بوسطة وكافة المحافظات' : 'Automated Courier Logistics'}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed mb-6">
                  {isAr
                    ? 'أتمتة أوامر الشحن بضغطة زر واحدة: توليد بوالص الشحن التلقائية، تتبع الشحنات في ٢٧ محافظة، وإرسال رسائل تتبع عبر واتساب للعميل.'
                    : '1-click order fulfillment: automatic waybill generation, real-time dispatch across 27 governorates, and customer WhatsApp tracking.'}
                </p>
                <ul className="space-y-2 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <span className="text-cyan-400">✓</span>
                    {isAr ? 'إصدار بوالص الشحن التلقائية بنقرة واحدة' : '1-click automated waybill printing'}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-cyan-400">✓</span>
                    {isAr ? 'حساب تكلفة الشحن بدقة حسب كل محافظة' : 'Dynamic shipping rates per governorate'}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-cyan-400">✓</span>
                    {isAr ? 'تحديث حالة الطلب تلقائياً عند التسليم' : 'Automatic status sync on delivery'}
                  </li>
                </ul>
              </TiltCard>

              {/* Service 4 */}
              <TiltCard glowColor="amber">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-2xl mb-6 shadow-[0_0_20px_rgba(245,158,11,0.3)]">
                  🚀
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  {isAr ? 'تسريع المتجر الفائق (Sub-Second)' : 'Sub-Second Speed Optimization'}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed mb-6">
                  {isAr
                    ? 'كل ثانية تأخير تفقدك ٧٪ من المبيعات. نضبط متجرك على خوادم سحابية فائقة السرعة لتحقيق نتائج ٩٥+ على Google PageSpeed.'
                    : 'Every second delay loses 7% of revenue. We deploy on edge cloud infrastructure to achieve 95+ PageSpeed scores.'}
                </p>
                <ul className="space-y-2 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <span className="text-amber-400">✓</span>
                    {isAr ? 'سرعة فتح أقل من ٠.٤ ثانية' : 'Sub-0.4s initial server response'}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-amber-400">✓</span>
                    {isAr ? 'ضغط الصور وتحويلها لصيغ الجيل القادم' : 'Next-gen image optimization (AVIF/WebP)'}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-amber-400">✓</span>
                    {isAr ? 'استقرار تام أثناء ضغط إعلانات الجمعة البيضاء' : 'Surge-proof high traffic resilience'}
                  </li>
                </ul>
              </TiltCard>

              {/* Service 5 */}
              <TiltCard glowColor="purple">
                <div className="w-12 h-12 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-2xl mb-6 shadow-[0_0_20px_rgba(168,85,247,0.3)]">
                  📈
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  {isAr ? 'مضاعفة التحويل وتتبع الإعلانات' : 'CRO & Pixel Tracking'}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed mb-6">
                  {isAr
                    ? 'ربط البيكسل الإعلاني الدقيق (Meta + TikTok + Google) وتتبع الأحداث بدقة متناهية مع تدفق دفع مبسط يقلل هجر السلات.'
                    : 'Enterprise pixel tracking setup (Meta, TikTok, GA4) with simplified frictionless checkout to maximize ROAS.'}
                </p>
                <ul className="space-y-2 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <span className="text-purple-400">✓</span>
                    {isAr ? 'ربط API التحويلات المباشر (CAPI)' : 'Server-side Conversion API (CAPI)'}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-purple-400">✓</span>
                    {isAr ? 'صفحة دفع سريعة من خطوة واحدة' : '1-page express checkout'}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-purple-400">✓</span>
                    {isAr ? 'أدوات رفع قيمة الطلب (Upsell & Cross-sell)' : 'Automated upsell & cross-sell'}
                  </li>
                </ul>
              </TiltCard>

              {/* Service 6 */}
              <TiltCard glowColor="emerald">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-2xl mb-6 shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                  🛡️
                </div>
                <h3 className="text-xl font-bold text-white mb-2">
                  {isAr ? 'إدارة ونقل المتاجر مع ضمان شامل' : 'Migration & Guaranteed SLA'}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed mb-6">
                  {isAr
                    ? 'ننقل متجرك بالكامل من شوبيفاي أو سلة أو ووكومرس بدون أي توقف، مع ضمان صيانة مجاني ومهندس نمو مخصص لخدمتك.'
                    : 'Seamless zero-downtime migration from Shopify, Salla, or WooCommerce with guaranteed uptime and dedicated engineer.'}
                </p>
                <ul className="space-y-2 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <span className="text-emerald-400">✓</span>
                    {isAr ? 'نقل المنتجات والعملاء وسجل الطلبات' : 'Full catalog & customer data migration'}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-emerald-400">✓</span>
                    {isAr ? 'الحفاظ التام على أرشفة روابط الـ SEO' : '301 redirect SEO ranking preservation'}
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-emerald-400">✓</span>
                    {isAr ? 'ضمان صيانة ٣٠ يوماً مجاناً' : '30-day complete free warranty'}
                  </li>
                </ul>
              </TiltCard>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* PACKAGES & PRICING TIERS                                  */}
        {/* ========================================================= */}
        <section id="pricing" className="py-24 px-4 sm:px-6 lg:px-8 bg-[#05070d]/60 relative">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold mb-3">
                <span>🏷️</span>
                <span>{isAr ? 'باقات واضحة بدون مصاريف خفية' : 'Transparent Pricing'}</span>
              </div>
              <h2 className="text-3xl md:text-5xl font-black text-white mb-4">
                {isAr ? 'اختر الباقة المثالية لمتجرك' : 'Choose the Perfect Package for Your Brand'}
              </h2>
              <p className="text-sm md:text-base text-slate-400">
                {isAr
                  ? 'دفع مرة واحدة للتصميم والتجهيز الكامل، مع ٠٪ عمولة مبيعات مدى الحياة وضمان شامل.'
                  : 'One-time investment for turnkey design & setup, with 0% platform sales commission and full warranty.'}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
              {pricingTiers.map((tier) => {
                const whatsappUrl = `https://wa.me/201141903057?text=${encodeURIComponent(
                  isAr ? tier.whatsappMsgAr : tier.whatsappMsgEn
                )}`;

                return (
                  <div
                    key={tier.id}
                    className={`relative rounded-3xl flex flex-col justify-between p-8 backdrop-blur-xl transition-all duration-300 ${
                      tier.popular
                        ? 'bg-[#0f1426]/90 border-2 border-violet-500 shadow-[0_0_50px_rgba(139,92,246,0.3)] lg:-translate-y-3'
                        : 'bg-[#0a0d18]/80 border border-white/10 hover:border-white/20'
                    }`}
                  >
                    {tier.popular && (
                      <div className="absolute -top-3.5 inset-x-0 flex justify-center">
                        <span className="px-4 py-1 rounded-full bg-gradient-to-r from-violet-600 to-emerald-500 text-white text-[11px] font-black uppercase tracking-wider shadow-lg">
                          {isAr ? '🔥 الأكثر طلباً للبراندات' : '🔥 Most Popular Choice'}
                        </span>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="text-xl font-bold text-white">
                            {isAr ? tier.nameAr : tier.nameEn}
                          </h3>
                          <p className="text-xs text-slate-400 mt-1">
                            {isAr ? tier.taglineAr : tier.taglineEn}
                          </p>
                        </div>
                      </div>

                      {/* Price Display */}
                      <div className="bg-black/30 rounded-2xl p-4 border border-white/5 my-6">
                        <div className="flex items-baseline gap-2">
                          <span className="text-4xl font-black text-white">{tier.priceEgp}</span>
                          <span className="text-sm font-semibold text-slate-300">
                            {isAr ? 'جنيه مصري' : 'EGP'}
                          </span>
                          <span className="text-xs text-slate-500 mr-auto rtl:mr-0 rtl:ml-auto font-mono">
                            ({tier.priceUsd})
                          </span>
                        </div>
                        <div className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1.5">
                          <span>⏱️ {isAr ? 'مدة التسليم:' : 'Turnaround:'}</span>
                          <span className="font-semibold">
                            {isAr ? tier.turnaroundAr : tier.turnaroundEn}
                          </span>
                        </div>
                      </div>

                      {/* Features List */}
                      <div className="space-y-3 mb-8">
                        {(isAr ? tier.featuresAr : tier.featuresEn).map((feat, idx) => (
                          <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-300">
                            <span className="text-emerald-400 font-bold shrink-0 mt-0.5">✓</span>
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* CTAs */}
                    <div className="space-y-3 pt-4 border-t border-white/10">
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`w-full py-3.5 px-4 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition-all duration-200 ${
                          tier.popular
                            ? 'bg-gradient-to-r from-violet-600 via-fuchsia-600 to-emerald-500 hover:from-violet-500 hover:to-emerald-400 text-white shadow-[0_0_25px_rgba(168,85,247,0.4)] hover:scale-[1.02]'
                            : 'bg-white/10 hover:bg-white/15 text-white'
                        }`}
                      >
                        <span>💬</span>
                        <span>{isAr ? 'احجز هذه الباقة عبر واتساب' : 'Book on WhatsApp'}</span>
                      </a>

                      <button
                        type="button"
                        onClick={() =>
                          openModalWithData({
                            basePlan: tier.id,
                            total: parseInt(tier.priceEgp.replace(',', ''), 10),
                          })
                        }
                        className="w-full py-2.5 px-4 rounded-xl bg-transparent hover:bg-white/5 border border-white/10 text-slate-300 hover:text-white font-semibold text-xs transition-colors"
                      >
                        {isAr ? 'طلب استشارة ومناقشة تفاصيل' : 'Request Proposal'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* INTERACTIVE SCOPE & COST ESTIMATOR                        */}
        {/* ========================================================= */}
        <section id="calculator" className="py-20 px-4 sm:px-6 lg:px-8">
          <ProjectScopeCalculator
            isAr={isAr}
            onOpenModal={(data) => openModalWithData(data)}
          />
        </section>

        {/* ========================================================= */}
        {/* CASE STUDIES & REAL METRICS                               */}
        {/* ========================================================= */}
        <section id="portfolio" className="py-24 px-4 sm:px-6 lg:px-8 bg-[#060810]/80">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold mb-3">
                <span>🏆</span>
                <span>{isAr ? 'أعمال وقصص نجاح حقيقية' : 'Proven Track Record'}</span>
              </div>
              <h2 className="text-3xl md:text-5xl font-black text-white mb-4">
                {isAr ? 'متاجر صنعت فارقاً حقيقياً لعملائنا' : 'Stores That Generated Massive Results'}
              </h2>
              <p className="text-sm md:text-base text-slate-400">
                {isAr
                  ? 'أرقام حقيقية ونتائج قياسية حققها تجار منصة متجري بعد ترقية متاجرهم معنا.'
                  : 'Real growth metrics achieved by merchants who launched with Matjary Studio.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {caseStudies.map((cs) => (
                <TiltCard key={cs.id} glowColor={cs.color as any}>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-slate-300">
                      {isAr ? cs.badgeAr : cs.badgeEn}
                    </span>
                    <span className="text-xs font-mono text-emerald-400">⚡ {cs.speed}</span>
                  </div>

                  <h3 className="text-xl font-bold text-white mb-2">
                    {isAr ? cs.titleAr : cs.titleEn}
                  </h3>

                  <div className="my-6 p-4 rounded-2xl bg-black/40 border border-white/5">
                    <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
                      {cs.metric}
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      {isAr ? cs.metricLabelAr : cs.metricLabelEn}
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed mb-6">
                    {isAr ? cs.descAr : cs.descEn}
                  </p>

                  <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                    <span className="text-slate-400">{isAr ? 'المنصة المشغلة:' : 'Engine:'}</span>
                    <span className="font-bold text-violet-400">Matjary Cloud 3.0</span>
                  </div>
                </TiltCard>
              ))}
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* FAQS ACCORDION                                            */}
        {/* ========================================================= */}
        <section id="faq" className="py-24 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400 text-xs font-semibold mb-3">
              <span>❓</span>
              <span>{isAr ? 'كل ما تود معرفته' : 'Frequently Asked Questions'}</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-white mb-3">
              {isAr ? 'الأسئلة الشائعة وإجاباتها' : 'Got Questions? We Have Answers.'}
            </h2>
            <p className="text-xs md:text-sm text-slate-400">
              {isAr
                ? 'إجابات شفافة حول التكلفة، مدة التنفيذ، الدفع والشحن، والضمان.'
                : 'Transparent answers regarding timelines, payment setups, shipping, and guarantees.'}
            </p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, index) => {
              const isOpen = activeFaq === index;
              return (
                <div
                  key={index}
                  className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                    isOpen
                      ? 'bg-[#0d121f] border-violet-500/40 shadow-[0_0_25px_rgba(139,92,246,0.15)]'
                      : 'bg-white/[0.02] border-white/10 hover:border-white/20'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveFaq(isOpen ? null : index)}
                    className="w-full p-5 text-left rtl:text-right flex items-center justify-between gap-4"
                  >
                    <span className="text-sm md:text-base font-bold text-white">
                      {isAr ? faq.qAr : faq.qEn}
                    </span>
                    <span
                      className={`text-lg text-violet-400 transition-transform duration-200 shrink-0 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    >
                      ▾
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 text-xs md:text-sm text-slate-400 leading-relaxed border-t border-white/5 pt-3">
                      {isAr ? faq.aAr : faq.aEn}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ========================================================= */}
        {/* FINAL HIGH-IMPACT CALL TO ACTION                          */}
        {/* ========================================================= */}
        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto relative rounded-3xl bg-gradient-to-br from-violet-900/40 via-[#0a0d18] to-emerald-950/40 border border-violet-500/40 p-8 sm:p-14 text-center shadow-[0_0_80px_rgba(139,92,246,0.3)] overflow-hidden">
            {/* Ambient Backlight */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(168,85,247,0.25),transparent_70%)] pointer-events-none" />

            <div className="relative z-10 max-w-2xl mx-auto space-y-6">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-tr from-violet-600 to-emerald-500 flex items-center justify-center text-3xl shadow-[0_0_30px_rgba(168,85,247,0.5)]">
                🚀
              </div>

              <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
                {isAr
                  ? 'جاهز لإطلاق متجرك الإلكتروني الفاخر؟'
                  : 'Ready to Launch Your High-Converting 3D Store?'}
              </h2>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {isAr
                  ? 'احجز استشارتك المجانية اليوم، ودع مهندسي استوديو متجري يبنون لك متجراً فائق القوة والسرعة يضاعف مبيعاتك من أول يوم.'
                  : 'Book your free strategy session today and let Matjary Studio engineers launch a powerhouse 3D store that scales your brand.'}
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => openModalWithData()}
                  className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-emerald-500 hover:from-violet-500 hover:to-emerald-400 text-white font-extrabold text-sm shadow-[0_0_30px_rgba(168,85,247,0.5)] hover:scale-105 active:scale-95 transition-all"
                >
                  {isAr ? 'ابدأ مشروعك الآن مجاناً ✨' : 'Start Your Project Now ✨'}
                </button>

                <a
                  href="https://wa.me/201141903057?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%D8%8C%20%D8%A3%D9%88%D8%AF%20%D8%AD%D8%AC%D8%B2%20%D9%85%D9%88%D8%B9%D8%AF%20%D9%84%D8%A5%D8%B7%D9%84%D8%A7%D9%82%20%D9%85%D8%AA%D8%AC%D8%B1%D9%8A%20%D8%A7%D9%84%D8%A5%D9%84%D9%83%D8%AA%D8%B1%D9%88%D9%86%D9%8A"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <span>💬</span>
                  <span>{isAr ? 'تواصل فوراً عبر واتساب' : 'Direct WhatsApp Chat'}</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <AgencyFooter isAr={isAr} onOpenModal={() => openModalWithData()} />

      {/* Multi-Channel Conversion Modal */}
      <StartProjectModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        isAr={isAr}
        initialData={modalData}
      />
    </div>
  );
}
