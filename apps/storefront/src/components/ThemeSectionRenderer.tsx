'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { ThemeSection } from '@matjary/themes';
import { DEMO_FAQS, DEMO_TESTIMONIALS } from '@/lib/demo-catalog';
import { useStore } from '@/lib/store-context';
import { ProductCard } from './ProductCard';

export function ThemeSectionRenderer({ sections }: { sections: ThemeSection[] }) {
  const { locale, activeTheme, storeProfile, products, categories, collections, buttonRadiusClass } =
    useStore();
  const [newsletterContact, setNewsletterContact] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const isAr = locale === 'ar';

  // Prioritize active theme industry products so every theme feels purpose-built
  const prioritizedProducts = [
    ...products.filter((p) => p.industry === activeTheme.industry && p.status === 'active'),
    ...products.filter((p) => p.industry !== activeTheme.industry && p.status === 'active'),
  ];

  // Ensure newsletter & collections sections are always showcased if a compact theme omits them
  const hasNewsletter = sections.some((s) => s.type === 'newsletter');
  const renderedSections: ThemeSection[] = hasNewsletter
    ? sections
    : [
        ...sections,
        {
          id: 'auto-newsletter',
          type: 'newsletter',
          visible: true,
          settings: {},
        },
      ];

  return (
    <div className="space-y-12 sm:space-y-16 pb-14">
      {renderedSections
        .filter((s) => s.visible !== false)
        .map((section) => {
          const settings = section.settings ?? {};

          switch (section.type) {
            case 'hero_banner':
            case 'slider': {
              const rawTitleAr = String(settings.titleAr ?? storeProfile.taglineAr ?? '');
              const rawTitleEn = String(settings.titleEn ?? storeProfile.taglineEn ?? '');

              const storeDisplayNameAr = storeProfile.nameAr || (activeTheme.id === 'theme-baqala' ? 'Kitchen Soso' : activeTheme.nameAr);
              const storeDisplayNameEn = storeProfile.nameEn || (activeTheme.id === 'theme-baqala' ? 'Kitchen Soso' : activeTheme.name);

              // Guard against template mismatch: If grocery store, do not display fashion cotton copy
              const titleAr =
                activeTheme.industry === 'grocery' && (rawTitleAr.includes('الموضة') || !rawTitleAr)
                  ? `أشهى المأكولات والمنتجات الطازجة من ${storeDisplayNameAr}`
                  : rawTitleAr || (isAr ? `مرحباً بكم في ${storeDisplayNameAr}` : `Welcome to ${storeDisplayNameEn}`);
              const titleEn =
                activeTheme.industry === 'grocery' && (rawTitleEn.includes('Fashion') || !rawTitleEn)
                  ? `Fresh Groceries & Homemade Foods by ${storeDisplayNameEn}`
                  : rawTitleEn || `Welcome to ${storeDisplayNameEn}`;

              const title = isAr ? titleAr : titleEn;
              const subtitle = isAr
                ? String(
                    settings.subtitleAr ??
                      'توصيل سريع لجميع محافظات مصر الـ ٢٧ مع إمكانية الدفع عند الاستلام أو عبر البطاقات البنكية وإنستاباي',
                  )
                : String(
                    settings.subtitleEn ??
                      'Fast shipping to all 27 Egyptian governorates with Cash on Delivery, Electronic Cards & InstaPay',
                  );
              const ctaText = isAr
                ? String(settings.ctaTextAr ?? 'تسوق الآن')
                : String(settings.ctaTextEn ?? 'Shop Collection');

              const isCustomStore = Boolean(storeProfile.nameAr && storeProfile.nameAr !== 'متجر الأناقة للأزياء');
              const badgeLabel = isCustomStore
                ? isAr
                  ? `${storeProfile.nameAr} — عروض حصرية في مصر`
                  : `${storeProfile.nameEn || storeProfile.nameAr} — Exclusive Offers`
                : isAr
                  ? `قالب ${activeTheme.nameAr} — عروض حصرية في مصر`
                  : `${activeTheme.name} Theme — Egypt Exclusive Offers`;

              return (
                <section
                  key={section.id}
                  className="relative overflow-hidden border-b border-slate-200"
                  style={{
                    background: `linear-gradient(135deg, ${activeTheme.defaultPrimaryColor} 0%, #0f172a 100%)`,
                  }}
                >
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center text-white">
                    <div className="lg:col-span-7 text-start">
                      <span
                        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wide mb-4 text-white shadow"
                        style={{ backgroundColor: activeTheme.defaultAccentColor }}
                      >
                        <span>✨</span>
                        <span>{badgeLabel}</span>
                      </span>

                      <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight mb-4">
                        {title}
                      </h1>

                      <p className="text-slate-200 text-base sm:text-lg max-w-2xl mb-7 leading-relaxed">
                        {subtitle}
                      </p>

                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          href="/products"
                          className={`inline-flex items-center justify-center min-h-[52px] px-7 font-extrabold text-base text-white shadow-lg hover:opacity-95 transition ${buttonRadiusClass}`}
                          style={{ backgroundColor: activeTheme.defaultAccentColor }}
                        >
                          {ctaText}
                        </Link>

                        <Link
                          href="/collections/daily-deals"
                          className={`inline-flex items-center justify-center min-h-[52px] px-6 font-bold text-sm sm:text-base bg-white/10 hover:bg-white/20 border border-white/25 text-white transition ${buttonRadiusClass}`}
                        >
                          {isAr ? '🔥 عروض وكوبونات الخصم' : '🔥 View Daily Deals'}
                        </Link>
                      </div>

                      {/* Discount Promo Hint */}
                      <div className="mt-6 inline-flex flex-wrap items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-slate-200">
                        <span>🎁</span>
                        <span>
                          {isAr
                            ? 'استخدم كود WELCOME10 لخصم ١٠٪ أو FREESHIP للشحن المجاني عند إتمام الطلب!'
                            : 'Use code WELCOME10 for 10% off or FREESHIP for free nationwide delivery!'}
                        </span>
                      </div>
                    </div>

                    {/* Hero Featured Spotlight Card */}
                    <div className="lg:col-span-5">
                      {prioritizedProducts[0] && (
                        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-4 sm:p-5 shadow-2xl">
                          <Link
                            href={`/products/${prioritizedProducts[0].slug}`}
                            className="block rounded-2xl overflow-hidden bg-white aspect-[4/3]"
                          >
                            <img
                              src={prioritizedProducts[0].images[0]?.url}
                              alt={
                                isAr
                                  ? prioritizedProducts[0].titleAr
                                  : prioritizedProducts[0].titleEn
                              }
                              className="w-full h-full object-cover"
                            />
                          </Link>
                          <div className="mt-4 flex items-center justify-between gap-3 text-start">
                            <div>
                              <span className="text-xs text-emerald-300 font-bold">
                                {isAr ? '⭐ الأكثر طلباً هذا الأسبوع' : '⭐ Top Pick This Week'}
                              </span>
                              <h2 className="font-bold text-base sm:text-lg text-white line-clamp-1">
                                {isAr
                                  ? prioritizedProducts[0].titleAr
                                  : prioritizedProducts[0].titleEn}
                              </h2>
                            </div>
                            <Link
                              href={`/products/${prioritizedProducts[0].slug}`}
                              className={`shrink-0 inline-flex items-center justify-center min-h-[48px] px-4 bg-white text-slate-900 font-extrabold text-xs sm:text-sm ${buttonRadiusClass}`}
                            >
                              {isAr ? 'اطلبه الآن' : 'View Item'}
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              );
            }

            case 'trust_badges': {
              const items = [
                {
                  icon: '💵',
                  titleAr: 'معاينة ودفع عند الاستلام',
                  titleEn: 'Cash on Delivery (COD)',
                  subAr: 'متاح في جميع محافظات مصر الـ ٢٧',
                  subEn: 'Available across all 27 governorates',
                },
                {
                  icon: '⚡',
                  titleAr: String(settings.deliveryEstimateAr ?? 'توصيل سريع ١-٣ أيام عمل'),
                  titleEn: 'Fast 1–3 Business Days Shipping',
                  subAr: 'عبر بوسطة مع تتبع لحظي على واتساب',
                  subEn: 'Powered by Bosta with WhatsApp AWB tracking',
                },
                {
                  icon: '🛡️',
                  titleAr: String(settings.warrantyNotice ?? 'استبدال واسترجاع ١٤ يوماً'),
                  titleEn: '14-Day Return Guarantee',
                  subAr: 'وفق قانون حماية المستهلك ١٨١/٢٠١٨',
                  subEn: 'Per Consumer Protection Law 181/2018',
                },
                {
                  icon: '💳',
                  titleAr: 'دفع إلكتروني آمن ١٠٠٪',
                  titleEn: 'Cards, Meeza & InstaPay',
                  subAr: 'بطاقات بنكية، محافظ فودافون كاش، إنستاباي',
                  subEn: '3DS Cards, Mobile Wallets & InstaPay',
                },
              ];

              return (
                <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {items.map((item) => (
                      <div
                        key={item.titleEn}
                        className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-3.5 shadow-sm"
                      >
                        <div
                          className={`w-12 h-12 shrink-0 flex items-center justify-center text-2xl ${buttonRadiusClass}`}
                          style={{ backgroundColor: `${activeTheme.defaultAccentColor}18` }}
                        >
                          {item.icon}
                        </div>
                        <div className="text-start">
                          <h3 className="font-extrabold text-sm text-slate-900">
                            {isAr ? item.titleAr : item.titleEn}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {isAr ? item.subAr : item.subEn}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            }

            case 'category_grid': {
              if (categories.length === 0) return null;
              const title = isAr
                ? String(settings.titleAr ?? 'تسوق حسب القسم')
                : String(settings.titleEn ?? 'Shop by Category');

              return (
                <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{title}</h2>
                    <Link
                      href="/products"
                      className="text-sm font-bold hover:underline"
                      style={{ color: activeTheme.defaultPrimaryColor }}
                    >
                      {isAr ? 'عرض الكل ←' : 'View All →'}
                    </Link>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    {categories.map((cat) => {
                      const isActiveIndustry = cat.industry === activeTheme.industry;
                      return (
                        <Link
                          key={cat.id}
                          href={`/collections/${cat.slug}`}
                          className={`group p-5 bg-white border rounded-2xl text-center shadow-sm hover:shadow-md transition flex flex-col items-center justify-center gap-2 min-h-[140px] ${
                            isActiveIndustry
                              ? 'border-2 ring-2 ring-offset-1'
                              : 'border-slate-200'
                          }`}
                          style={
                            isActiveIndustry
                              ? { borderColor: activeTheme.defaultAccentColor }
                              : undefined
                          }
                        >
                          <span className="text-4xl transition-transform group-hover:scale-110">
                            {cat.icon}
                          </span>
                          <h3 className="font-extrabold text-sm text-slate-900">
                            {isAr ? cat.nameAr : cat.nameEn}
                          </h3>
                          <p className="text-xs text-slate-500 line-clamp-1">
                            {isAr ? cat.descriptionAr : cat.descriptionEn}
                          </p>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              );
            }

            case 'collections': {
              if (collections.length === 0) return null;
              const title = isAr
                ? String(settings.titleAr ?? 'المجموعات المختارة')
                : String(settings.titleEn ?? 'Curated Collections');

              return (
                <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6">
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6 text-start">
                    {title}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {collections.map((col) => (
                      <Link
                        key={col.slug}
                        href={`/collections/${col.slug}`}
                        className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-lg transition text-start flex flex-col justify-between min-h-[170px]"
                      >
                        <div>
                          <span
                            className="inline-block px-3 py-1 rounded-full text-xs font-extrabold text-white mb-3"
                            style={{ backgroundColor: activeTheme.defaultAccentColor }}
                          >
                            {isAr ? col.badgeAr : col.badgeEn}
                          </span>
                          <h3 className="text-xl font-extrabold text-slate-900 group-hover:underline">
                            {isAr ? col.titleAr : col.titleEn}
                          </h3>
                          <p className="text-sm text-slate-600 mt-1.5">
                            {isAr ? col.subtitleAr : col.subtitleEn}
                          </p>
                        </div>
                        <span
                          className="mt-4 inline-flex items-center text-sm font-bold"
                          style={{ color: activeTheme.defaultPrimaryColor }}
                        >
                          {isAr ? 'استكشف المجموعة ←' : 'Explore Collection →'}
                        </span>
                      </Link>
                    ))}
                  </div>
                </section>
              );
            }

            case 'featured_products': {
              const limit = typeof settings.limit === 'number' ? settings.limit : 8;
              const title = isAr
                ? String(settings.titleAr ?? 'منتجات مختارة لك')
                : String(settings.titleEn ?? 'Featured Products');
              const displayed = prioritizedProducts.slice(0, limit);

              return (
                <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6">
                  <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
                    <div className="text-start">
                      <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                        {title}
                      </h2>
                      <p className="text-sm text-slate-500 mt-1">
                        {isAr
                          ? 'أسعار واضحة بالجنيه المصري شاملة الضريبة — أضف للسلة أو اطلب مباشرة عبر واتساب'
                          : 'Transparent EGP pricing inclusive of VAT — Add to cart or order via WhatsApp'}
                      </p>
                    </div>
                    <Link
                      href="/products"
                      className={`inline-flex items-center justify-center min-h-[48px] px-5 border border-slate-300 bg-white hover:bg-slate-50 text-sm font-bold text-slate-800 ${buttonRadiusClass} transition`}
                    >
                      {isAr ? 'تصفح كل المنتجات' : 'Browse Full Catalog'}
                    </Link>
                  </div>

                  {displayed.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 text-center shadow-xs">
                      <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-3xl mb-4">
                        ✨
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 mb-2">
                        {isAr ? 'نعمل على إضافة تشكيلاتنا الجديدة قريباً!' : 'New Collections Coming Soon!'}
                      </h3>
                      <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
                        {isAr
                          ? 'نقوم حالياً بتجهيز وإضافة أحدث المنتجات والأسعار إلى المتجر. للاستفسار أو الطلب المباشر، تواصلوا معنا عبر واتساب.'
                          : 'We are currently adding our latest products and collections. Contact us directly on WhatsApp for inquiries or orders.'}
                      </p>
                      <a
                        href={
                          storeProfile.whatsappChatUrl ||
                          `https://wa.me/${storeProfile.whatsappNumber || '201012345678'}?text=${encodeURIComponent(
                            isAr ? 'مرحباً، أود الاستفسار عن المنتجات' : 'Hello, I want to inquire about products',
                          )}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center justify-center gap-2 min-h-[48px] px-6 text-white font-extrabold text-sm shadow-md hover:opacity-95 ${buttonRadiusClass}`}
                        style={{ backgroundColor: '#25D366' }}
                      >
                        💬 {isAr ? 'تواصل معنا عبر واتساب' : 'Chat with us on WhatsApp'}
                      </a>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                      {displayed.map((product) => (
                        <ProductCard key={product.id} product={product} />
                      ))}
                    </div>
                  )}
                </section>
              );
            }

            case 'image_with_text':
            case 'video': {
              const title = isAr
                ? String(settings.titleAr ?? 'جودة مصرية أصيلة نصنعها بشغف')
                : String(settings.titleEn ?? 'Authentic Egyptian Craftsmanship');

              return (
                <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6">
                  <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-2">
                    <div
                      className="p-8 sm:p-12 flex flex-col justify-center text-white text-start"
                      style={{ backgroundColor: activeTheme.defaultPrimaryColor }}
                    >
                      <span className="text-xs uppercase tracking-widest font-bold opacity-80 mb-2">
                        {isAr ? 'قصتنا وهويتنا' : 'OUR STORY & CRAFT'}
                      </span>
                      <h2 className="text-2xl sm:text-3xl font-extrabold mb-4">{title}</h2>
                      <p className="text-sm sm:text-base text-slate-200 leading-relaxed mb-6">
                        {isAr
                          ? 'نختار كل خامة بعناية فائقة من أفضل المصانع والورش المصرية، لنقدم لك منتجاً يجمع بين الأصالة والجودة العالية والسعر العادل مع ضمان الاستبدال والاسترجاع لمدة ١٤ يوماً.'
                          : 'Every piece is sourced and crafted alongside trusted Egyptian workshops and mills, delivering lasting quality, fair local pricing, and a hassle-free 14-day return guarantee.'}
                      </p>
                      <div>
                        <Link
                          href="/pages/about"
                          className={`inline-flex items-center justify-center min-h-[48px] px-6 bg-white text-slate-900 font-extrabold text-sm ${buttonRadiusClass}`}
                        >
                          {isAr ? 'تعرف على قصتنا' : 'Read Our Story'}
                        </Link>
                      </div>
                    </div>
                    <div className="bg-amber-50 p-8 sm:p-12 flex flex-col items-center justify-center text-center">
                      <span className="text-7xl mb-4" aria-hidden="true">
                        🏺
                      </span>
                      <p className="font-extrabold text-lg text-slate-900">
                        {isAr ? 'صُنع بكل فخر في مصر 🇪🇬' : 'Proudly Crafted in Egypt 🇪🇬'}
                      </p>
                      <p className="text-sm text-slate-600 mt-1 max-w-md">
                        {isAr
                          ? 'أكثر من ١٢,٠٠٠ عميل سعيد في القاهرة والإسكندرية وجميع محافظات الجمهورية'
                          : 'Trusted by 12,000+ happy shoppers across Cairo, Alexandria, and all 27 governorates'}
                      </p>
                    </div>
                  </div>
                </section>
              );
            }

            case 'testimonials': {
              if (DEMO_TESTIMONIALS.length === 0) return null;
              const title = isAr
                ? String(settings.titleAr ?? 'تقييمات عملائنا في مصر')
                : String(settings.titleEn ?? 'What Egyptian Shoppers Say');

              return (
                <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6">
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6 text-start">
                    {title}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {DEMO_TESTIMONIALS.map((rev) => (
                      <div
                        key={rev.id}
                        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm text-start flex flex-col justify-between"
                      >
                        <div>
                          <div className="text-amber-400 text-base mb-3" aria-label="5 out of 5 stars">
                            ★★★★★
                          </div>
                          <p className="text-sm text-slate-700 leading-relaxed">
                            “{isAr ? rev.quoteAr : rev.quoteEn}”
                          </p>
                        </div>
                        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                          <div>
                            <p className="font-bold text-sm text-slate-900">
                              {isAr ? rev.nameAr : rev.nameEn}
                            </p>
                            <p className="text-xs text-slate-500">
                              {isAr ? rev.cityAr : rev.cityEn}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                            {isAr ? '✓ مشتري مؤكد' : '✓ Verified Buyer'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            }

            case 'faq': {
              const title = isAr
                ? String(settings.titleAr ?? 'الأسئلة الشائعة')
                : String(settings.titleEn ?? 'Frequently Asked Questions');

              return (
                <section key={section.id} className="max-w-4xl mx-auto px-4 sm:px-6">
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6 text-center">
                    {title}
                  </h2>
                  <div className="space-y-3">
                    {DEMO_FAQS.map((faq, idx) => {
                      const isOpen = openFaqIndex === idx;
                      return (
                        <div
                          key={faq.qEn}
                          className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                            aria-expanded={isOpen}
                            className="w-full min-h-[56px] px-5 py-4 flex items-center justify-between gap-4 text-start font-bold text-sm sm:text-base text-slate-900 hover:bg-slate-50 transition"
                          >
                            <span>{isAr ? faq.qAr : faq.qEn}</span>
                            <span className="text-xl text-slate-400 shrink-0" aria-hidden="true">
                              {isOpen ? '−' : '+'}
                            </span>
                          </button>
                          {isOpen && (
                            <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed text-start border-t border-slate-100 pt-3">
                              {isAr ? faq.aAr : faq.aEn}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            }

            case 'whatsapp_cta': {
              const text = isAr
                ? String(
                    settings.textAr ??
                      'هل لديك استفسار عن المقاسات أو الشحن؟ فريقنا يرد فوراً عبر واتساب!',
                  )
                : String(
                    settings.textEn ??
                      'Have a question about sizing, specs, or delivery? Chat instantly with us on WhatsApp!',
                  );
              const waHref = `https://wa.me/${storeProfile.whatsappNumber}?text=${encodeURIComponent(
                isAr ? storeProfile.whatsappGreetingAr : storeProfile.whatsappGreetingEn,
              )}`;

              return (
                <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6">
                  <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-3xl p-6 sm:p-10 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-lg">
                    <div className="text-start">
                      <span className="inline-block px-3 py-1 rounded-full bg-white/20 text-xs font-extrabold mb-2">
                        💬 {isAr ? 'دعم فوري عبر واتساب' : 'Instant WhatsApp Concierge'}
                      </span>
                      <h2 className="text-xl sm:text-2xl font-extrabold">{text}</h2>
                      <p className="text-emerald-100 text-sm mt-1">
                        {isAr
                          ? 'متاحون يومياً لمساعدتك في اختيار المنتج وتأكيد طلبك في أقل من دقيقة.'
                          : 'Available daily to help you choose products or place an order in under a minute.'}
                      </p>
                    </div>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`shrink-0 inline-flex items-center justify-center gap-2 min-h-[52px] px-7 bg-white text-emerald-800 hover:bg-emerald-50 font-extrabold text-sm sm:text-base shadow-md transition ${buttonRadiusClass}`}
                    >
                      <span>💬</span>
                      <span>{isAr ? 'تحدث معنا على واتساب' : 'Start WhatsApp Chat'}</span>
                    </a>
                  </div>
                </section>
              );
            }

            case 'newsletter': {
              return (
                <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6">
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 text-center max-w-3xl mx-auto shadow-sm">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                      {isAr
                        ? 'اشترك للحصول على كوبونات الخصم وعروض المواسم'
                        : 'Get Exclusive Discount Codes & Early Drops'}
                    </h2>
                    <p className="text-sm text-slate-600 mt-1.5 mb-5">
                      {isAr
                        ? 'أدخل بريدك الإلكتروني أو رقم واتساب للحصول على كود خصم ١٠٪ على أول طلب لك (WELCOME10).'
                        : 'Enter your email or WhatsApp number to receive 10% off your first order (code: WELCOME10).'}
                    </p>

                    {newsletterSubscribed ? (
                      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-sm">
                        {isAr
                          ? '🎉 شكراً لاشتراكك! استخدم كود WELCOME10 في صفحة الدفع للحصول على خصم ١٠٪.'
                          : '🎉 Subscribed! Use code WELCOME10 at checkout for 10% off.'}
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (newsletterContact.trim()) {
                            setNewsletterSubscribed(true);
                          }
                        }}
                        className="flex flex-col sm:flex-row gap-2.5 max-w-lg mx-auto"
                      >
                        <label htmlFor="newsletter-input" className="sr-only">
                          {isAr ? 'البريد الإلكتروني أو رقم الموبايل' : 'Email or mobile number'}
                        </label>
                        <input
                          id="newsletter-input"
                          type="text"
                          required
                          value={newsletterContact}
                          onChange={(e) => setNewsletterContact(e.target.value)}
                          placeholder={
                            isAr
                              ? 'البريد الإلكتروني أو رقم الموبايل (010...)'
                              : 'Email address or Egyptian mobile (010...)'
                          }
                          className={`flex-1 min-h-[48px] px-4 border border-slate-300 text-sm text-slate-900 ${buttonRadiusClass}`}
                        />
                        <button
                          type="submit"
                          className={`min-h-[48px] px-6 text-white font-bold text-sm shadow-sm hover:opacity-95 transition ${buttonRadiusClass}`}
                          style={{ backgroundColor: activeTheme.defaultPrimaryColor }}
                        >
                          {isAr ? 'اشترك الآن' : 'Subscribe'}
                        </button>
                      </form>
                    )}
                  </div>
                </section>
              );
            }

            default:
              return null;
          }
        })}
    </div>
  );
}
