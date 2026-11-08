'use client';

import React from 'react';
import Link from 'next/link';
import { LEGAL_PAGE_TEMPLATES } from '@matjary/themes';
import { useStore } from '@/lib/store-context';

export function StoreFooter() {
  const { locale, activeTheme, storeProfile, buttonRadiusClass } = useStore();
  const [logoFailed, setLogoFailed] = React.useState(false);
  const isAr = locale === 'ar';

  const trustBadges = [
    {
      icon: '💵',
      titleAr: 'الدفع عند الاستلام (COD)',
      titleEn: 'Cash on Delivery Available',
      descAr: 'معاينة الطلب والدفع نقداً عند الباب في جميع المحافظات',
      descEn: 'Inspect upon arrival and pay cash across Egypt',
    },
    {
      icon: '🔄',
      titleAr: 'استبدال واسترجاع ١٤ يوماً',
      titleEn: '14-Day Return Policy',
      descAr: 'مضمون وفقاً لقانون حماية المستهلك المصري رقم ١٨١/٢٠١٨',
      descEn: 'Guaranteed per Egyptian Consumer Protection Law 181/2018',
    },
    {
      icon: '🔒',
      titleAr: 'دفع إلكتروني آمن ومشفر',
      titleEn: 'Secure & Encrypted Payments',
      descAr: 'بطاقات فيزا، ماستركارد، ميزة، محافظ فودافون كاش وإنستاباي',
      descEn: '3-D Secure Visa, Mastercard, Meeza, Wallets & InstaPay',
    },
    {
      icon: '🚚',
      titleAr: 'شحن لجميع المحافظات الـ ٢٧',
      titleEn: 'Delivery Across 27 Governorates',
      descAr: 'شحن سريع عبر بوسطة مع تتبع لحظي عبر واتساب',
      descEn: 'Fast Bosta shipping with automated WhatsApp tracking',
    },
  ];

  return (
    <footer className="mt-auto bg-slate-900 text-slate-200 border-t border-slate-800">
      {/* Trust Badges Strip (FR-STF-013) */}
      <div className="bg-slate-800/80 border-b border-slate-700/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {trustBadges.map((badge) => (
            <div
              key={badge.titleEn}
              className="flex items-start gap-3.5 bg-slate-900/60 border border-slate-700/60 p-4 rounded-2xl"
            >
              <span className="text-2xl shrink-0 mt-0.5" aria-hidden="true">
                {badge.icon}
              </span>
              <div className="text-start">
                <h3 className="font-bold text-sm text-white">
                  {isAr ? badge.titleAr : badge.titleEn}
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {isAr ? badge.descAr : badge.descEn}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Column 1: Store Info & Contact */}
        <div>
          <div className="flex items-center gap-3 mb-4">
            {storeProfile.logoUrl && !logoFailed ? (
              <div
                className={`w-10 h-10 ${buttonRadiusClass} bg-white border border-slate-700/80 shadow-sm flex items-center justify-center overflow-hidden shrink-0`}
              >
                <img
                  src={storeProfile.logoUrl}
                  alt={isAr ? (storeProfile.nameAr || activeTheme.nameAr) : (storeProfile.nameEn || activeTheme.name)}
                  className="w-full h-full object-contain p-0.5"
                  onError={() => setLogoFailed(true)}
                />
              </div>
            ) : (
              <div
                className={`w-10 h-10 ${buttonRadiusClass} text-white flex items-center justify-center font-extrabold text-lg shrink-0`}
                style={{ backgroundColor: activeTheme.defaultAccentColor }}
              >
                {isAr ? storeProfile.logoLetterAr : storeProfile.logoLetterEn}
              </div>
            )}
            <div>
              <h2 className="font-extrabold text-base text-white">
                {isAr ? (storeProfile.nameAr || activeTheme.nameAr) : (storeProfile.nameEn || activeTheme.name)}
              </h2>
              <p className="text-xs text-slate-400">
                {isAr ? `س.ض: ${storeProfile.taxRegistrationNumber}` : `Tax ID: ${storeProfile.taxRegistrationNumber}`}
              </p>
            </div>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed mb-4">
            {isAr ? storeProfile.taglineAr : storeProfile.taglineEn}
          </p>
          <ul className="space-y-2 text-xs text-slate-300">
            <li>📍 {isAr ? storeProfile.addressAr : storeProfile.addressEn}</li>
            <li>🕒 {isAr ? storeProfile.workingHoursAr : storeProfile.workingHoursEn}</li>
            <li>
              📞{' '}
              <a href={`tel:+${storeProfile.whatsappNumber}`} className="hover:text-white underline">
                <span dir="ltr">{storeProfile.whatsappDisplay}</span>
              </a>
            </li>
            <li>
              ✉️{' '}
              <a href={`mailto:${storeProfile.supportEmail}`} className="hover:text-white underline">
                {storeProfile.supportEmail}
              </a>
            </li>
          </ul>
        </div>

        {/* Column 2: Quick Shopping Links */}
        <div>
          <h3 className="font-bold text-sm uppercase tracking-wider text-white mb-4">
            {isAr ? 'روابط التسوق السريع' : 'Quick Shop'}
          </h3>
          <ul className="space-y-1">
            <li>
              <Link href="/products" className="inline-flex items-center min-h-[40px] text-sm text-slate-300 hover:text-white transition">
                {isAr ? 'جميع المنتجات' : 'All Products'}
              </Link>
            </li>
            <li>
              <Link href="/collections/new-arrivals" className="inline-flex items-center min-h-[40px] text-sm text-slate-300 hover:text-white transition">
                {isAr ? 'وصل حديثاً ٢٠٢٦' : 'New Arrivals 2026'}
              </Link>
            </li>
            <li>
              <Link href="/collections/daily-deals" className="inline-flex items-center min-h-[40px] text-sm text-slate-300 hover:text-white transition">
                {isAr ? 'عروض التوفير اليومية' : 'Daily Value Deals'}
              </Link>
            </li>
            <li>
              <Link href="/track" className="inline-flex items-center min-h-[40px] text-sm text-emerald-400 hover:text-emerald-300 font-semibold transition">
                📦 {isAr ? 'تتبع شحنتك برقم الطلب' : 'Track Your Order'}
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 3: Customer Care & Static Pages */}
        <div>
          <h3 className="font-bold text-sm uppercase tracking-wider text-white mb-4">
            {isAr ? 'خدمة العملاء' : 'Customer Care'}
          </h3>
          <ul className="space-y-1">
            <li>
              <Link href="/pages/about" className="inline-flex items-center min-h-[40px] text-sm text-slate-300 hover:text-white transition">
                {isAr ? 'من نحن وقصة المتجر' : 'About Our Store'}
              </Link>
            </li>
            <li>
              <Link href="/pages/faq" className="inline-flex items-center min-h-[40px] text-sm text-slate-300 hover:text-white transition">
                {isAr ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}
              </Link>
            </li>
            <li>
              <Link href="/pages/contact" className="inline-flex items-center min-h-[40px] text-sm text-slate-300 hover:text-white transition">
                {isAr ? 'تواصل معنا' : 'Contact Us'}
              </Link>
            </li>
            <li>
              <a
                href="/status.html"
                className="inline-flex items-center gap-1.5 min-h-[40px] text-sm text-slate-300 hover:text-white transition"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" aria-hidden="true" />
                <span>{isAr ? 'حالة المنصة والخدمات (99.98%)' : 'Platform System Status (99.98%)'}</span>
              </a>
            </li>
          </ul>
        </div>

        {/* Column 4: Bilingual Legal Policy Pages */}
        <div>
          <h3 className="font-bold text-sm uppercase tracking-wider text-white mb-4">
            {isAr ? 'السياسات القانونية وحماية المستهلك' : 'Legal & Consumer Policies'}
          </h3>
          <ul className="space-y-1">
            {LEGAL_PAGE_TEMPLATES.map((tpl) => (
              <li key={tpl.slug}>
                <Link
                  href={`/pages/${tpl.slug}`}
                  className="inline-flex items-center min-h-[40px] text-sm text-slate-300 hover:text-white transition"
                >
                  {isAr ? tpl.titleAr : tpl.titleEn}
                </Link>
              </li>
            ))}
          </ul>

          {/* Accepted Egyptian Payment Methods */}
          <div className="mt-5 pt-4 border-t border-slate-800 flex flex-wrap gap-1.5">
            {['COD', 'Visa / Mastercard', 'Meeza ميزة', 'Vodafone Cash', 'InstaPay'].map((pm) => (
              <span
                key={pm}
                className="px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200"
              >
                {pm}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Copyright & Powered by Matjary Badge */}
      <div className="border-t border-slate-800 bg-slate-950/70 py-5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {isAr ? storeProfile.nameAr : storeProfile.nameEn}.{' '}
            {isAr ? 'جميع الحقوق محفوظة — الأسعار بالجنيه المصري شاملة ضريبة القيمة المضافة ١٤٪.' : 'All rights reserved — Prices in EGP inclusive of 14% VAT.'}
          </p>

          <Link
            href="/platform"
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 hover:border-emerald-400 text-slate-200 font-semibold shadow-sm transition group"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
            <span>
              {isAr ? 'مشغل بواسطة منصة ' : 'Powered by '}
              <strong className="text-emerald-400 group-hover:text-emerald-300">
                {isAr ? 'متجري — أنشئ متجرك مجاناً (٠٪ عمولة) ↗' : 'Matjary — Launch Your Store (0% Fee) ↗'}
              </strong>
            </span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
