'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { LEGAL_PAGE_TEMPLATES } from '@matjary/themes';
import { DEMO_FAQS } from '@/lib/demo-catalog';
import { useStore } from '@/lib/store-context';

export default function StaticAndLegalPage() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params?.slug === 'string' ? params.slug : '';
  const { locale, activeTheme, storeProfile, buttonRadiusClass } = useStore();
  const isAr = locale === 'ar';

  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSent, setContactSent] = useState(false);

  // 1. Check Legal Policy Templates from `@matjary/themes`
  const legalTemplate = LEGAL_PAGE_TEMPLATES.find((tpl) => tpl.slug === slug);

  React.useEffect(() => {
    const businessName = isAr
      ? (storeProfile.nameAr || storeProfile.nameEn || 'متجري')
      : (storeProfile.nameEn || storeProfile.nameAr || 'Matjary');
    const title = legalTemplate
      ? (isAr ? legalTemplate.titleAr : legalTemplate.titleEn)
      : slug === 'about'
        ? (isAr ? 'من نحن' : 'About Us')
        : slug === 'contact'
          ? (isAr ? 'تواصل معنا' : 'Contact Us')
          : slug === 'faq'
            ? (isAr ? 'الأسئلة الشائعة' : 'FAQs')
            : (isAr ? 'معلومات المتجر' : 'Store Information');
    if (typeof document !== 'undefined') {
      document.title = `${title} | ${businessName}`;
    }
  }, [legalTemplate, slug, isAr, storeProfile.nameAr, storeProfile.nameEn]);

  if (legalTemplate) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 text-start">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm space-y-6">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-extrabold mb-3">
              ⚖️{' '}
              {isAr
                ? 'وثيقة قانونية معتمدة — قوانين جمهورية مصر العربية'
                : 'Official Store Policy — Egyptian Regulatory Compliance'}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {isAr ? legalTemplate.titleAr : legalTemplate.titleEn}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {isAr
                ? `${storeProfile.nameAr} • الرقم الضريبي: ${storeProfile.taxRegistrationNumber}`
                : `${storeProfile.nameEn} • Tax Registration: ${storeProfile.taxRegistrationNumber}`}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-sm sm:text-base text-slate-800 leading-loose">
            {isAr ? legalTemplate.contentAr : legalTemplate.contentEn}
          </div>

          {/* Supplemental Statutory Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-600">
            <div className="p-4 rounded-2xl border border-slate-100 bg-white">
              <strong className="block text-slate-900 mb-1">
                {isAr
                  ? '🏛️ قانون حماية المستهلك رقم ١٨١ لسنة ٢٠١٨'
                  : '🏛️ Consumer Protection Law No. 181/2018'}
              </strong>
              <p>
                {isAr
                  ? '١٤ يوماً للاستبدال أو الاسترجاع بدون إبداء أسباب بشرط سلامة الغلاف الأصلي، و٣٠ يوماً للعيوب المصنعية.'
                  : '14-day no-questions-asked return window in original packaging; 30-day full refund for manufacturing defects.'}
              </p>
            </div>
            <div className="p-4 rounded-2xl border border-slate-100 bg-white">
              <strong className="block text-slate-900 mb-1">
                {isAr
                  ? '🔐 قانون حماية البيانات الشخصية رقم ١٥١ لسنة ٢٠٢٠'
                  : '🔐 Personal Data Protection Law No. 151/2020'}
              </strong>
              <p>
                {isAr
                  ? 'يحق لك طلب الاطلاع على بياناتك أو تعديلها أو حذفها في أي وقت عبر البريد الإلكتروني أو واتساب.'
                  : 'You may request data access, correction, or deletion anytime via our support email or WhatsApp.'}
              </p>
            </div>
          </div>

          {/* Cross-navigation between all 4 Legal Pages */}
          <div className="pt-6 border-t border-slate-100 flex flex-wrap gap-2">
            {LEGAL_PAGE_TEMPLATES.map((item) => (
              <Link
                key={item.slug}
                href={`/pages/${item.slug}`}
                className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                  item.slug === slug
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {isAr ? item.titleAr : item.titleEn}
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 2. About Page (/pages/about)
  if (slug === 'about') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 text-start">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm space-y-6">
          <span
            className="inline-block px-3 py-1 rounded-full text-xs font-extrabold text-white"
            style={{ backgroundColor: activeTheme.defaultAccentColor }}
          >
            🇪🇬 {isAr ? 'قصة علامتنا المصرية' : 'Our Egyptian Brand Story'}
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
            {isAr ? `عن ${storeProfile.nameAr}` : `About ${storeProfile.nameEn}`}
          </h1>
          <p className="text-base text-slate-700 leading-relaxed">
            {isAr
              ? `${storeProfile.taglineAr}. انطلقنا من قلب القاهرة بهدف تقديم منتجات مصرية أصلية بمعايير جودة عالمية وأسعار عادلة تناسب المستهلك المصري، مع تجربة تسوق رقمية سلسة وتوصيل سريع لكل بيت في محافظات مصر الـ ٢٧.`
              : `${storeProfile.taglineEn}. Founded in Cairo, our mission is delivering authentic Egyptian quality at fair local prices with seamless nationwide delivery across all 27 governorates.`}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100">
              <strong className="text-2xl font-extrabold text-slate-900 block">+12,000</strong>
              <span className="text-xs text-slate-600">
                {isAr ? 'عميل سعيد في جميع المحافظات' : 'Happy customers across Egypt'}
              </span>
            </div>
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100">
              <strong className="text-2xl font-extrabold text-slate-900 block">27 / 27</strong>
              <span className="text-xs text-slate-600">
                {isAr ? 'تغطية شحن كاملة لمحافظات مصر' : 'Egyptian governorates covered'}
              </span>
            </div>
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100">
              <strong className="text-2xl font-extrabold text-slate-900 block">14 {isAr ? 'يوماً' : 'Days'}</strong>
              <span className="text-xs text-slate-600">
                {isAr ? 'ضمان استبدال واسترجاع مرن' : 'Hassle-free return guarantee'}
              </span>
            </div>
          </div>

          <div className="pt-4">
            <Link
              href="/products"
              className={`inline-flex items-center justify-center min-h-[50px] px-7 text-white font-extrabold text-sm ${buttonRadiusClass}`}
              style={{ backgroundColor: activeTheme.defaultPrimaryColor }}
            >
              {isAr ? 'تصفح منتجاتنا الآن' : 'Explore Our Products'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 3. FAQ Page (/pages/faq)
  if (slug === 'faq') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 text-start">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm space-y-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {isAr ? 'الأسئلة الشائعة ومعلومات الشحن والدفع' : 'Frequently Asked Questions'}
          </h1>
          <div className="space-y-4">
            {DEMO_FAQS.map((faq) => (
              <div key={faq.qEn} className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                <h2 className="font-extrabold text-base text-slate-900 mb-2">
                  ❓ {isAr ? faq.qAr : faq.qEn}
                </h2>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {isAr ? faq.aAr : faq.aEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 4. Contact Page (/pages/contact)
  if (slug === 'contact') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 text-start">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {isAr ? 'تواصل مع خدمة العملاء' : 'Contact Customer Support'}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {isAr
                ? 'نسعد بالرد على استفساراتكم حول المقاسات، الطلبات، أو الاستبدال عبر واتساب أو الهاتف أو النموذج المباشر.'
                : 'We are happy to help with sizing, orders, or returns via WhatsApp, phone, or our contact form.'}
            </p>

            <div className="space-y-2.5 text-sm text-slate-700 pt-2">
              <p>📍 {isAr ? storeProfile.addressAr : storeProfile.addressEn}</p>
              <p>🕒 {isAr ? storeProfile.workingHoursAr : storeProfile.workingHoursEn}</p>
              <p>
                📞 <span dir="ltr">{storeProfile.whatsappDisplay}</span>
              </p>
              <p>✉️ {storeProfile.supportEmail}</p>
            </div>

            <a
              href={`https://wa.me/${storeProfile.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center justify-center gap-2 min-h-[50px] px-6 bg-[#25D366] hover:bg-[#1ebe5d] text-white font-extrabold text-sm ${buttonRadiusClass}`}
            >
              💬 {isAr ? 'محادثة فورية عبر واتساب' : 'Instant Chat on WhatsApp'}
            </a>
          </div>

          <div>
            {contactSent ? (
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
                <h2 className="font-extrabold text-lg">
                  ✓ {isAr ? 'تم إرسال رسالتك بنجاح!' : 'Message Sent Successfully!'}
                </h2>
                <p className="text-sm">
                  {isAr
                    ? 'سيتواصل معك فريق خدمة العملاء خلال ساعات العمل الرسمية.'
                    : 'Our support team will reach out to you shortly.'}
                </p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setContactSent(true);
                }}
                className="space-y-3"
              >
                <div>
                  <label htmlFor="cnt-name" className="block text-xs font-bold text-slate-700 mb-1">
                    {isAr ? 'الاسم' : 'Your Name'}
                  </label>
                  <input
                    id="cnt-name"
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className={`w-full min-h-[48px] px-3.5 border border-slate-300 text-sm ${buttonRadiusClass}`}
                  />
                </div>
                <div>
                  <label htmlFor="cnt-phone" className="block text-xs font-bold text-slate-700 mb-1">
                    {isAr ? 'رقم الموبايل / واتساب' : 'Mobile / WhatsApp Number'}
                  </label>
                  <input
                    id="cnt-phone"
                    type="tel"
                    dir="ltr"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="010XXXXXXXX"
                    className={`w-full min-h-[48px] px-3.5 border border-slate-300 text-sm ${buttonRadiusClass}`}
                  />
                </div>
                <div>
                  <label htmlFor="cnt-msg" className="block text-xs font-bold text-slate-700 mb-1">
                    {isAr ? 'رسالتك' : 'Message'}
                  </label>
                  <textarea
                    id="cnt-msg"
                    rows={4}
                    required
                    value={contactMsg}
                    onChange={(e) => setContactMsg(e.target.value)}
                    className="w-full p-3.5 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className={`w-full min-h-[50px] text-white font-extrabold text-sm ${buttonRadiusClass}`}
                  style={{ backgroundColor: activeTheme.defaultPrimaryColor }}
                >
                  {isAr ? 'إرسال الرسالة' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-16 text-center">
      <h1 className="text-2xl font-extrabold text-slate-900 mb-3">
        {isAr ? 'الصفحة غير موجودة' : 'Page Not Found'}
      </h1>
      <Link
        href="/"
        className={`inline-flex items-center justify-center min-h-[48px] px-6 text-white font-bold text-sm ${buttonRadiusClass}`}
        style={{ backgroundColor: activeTheme.defaultPrimaryColor }}
      >
        {isAr ? 'العودة للرئيسية' : 'Back to Home'}
      </Link>
    </div>
  );
}
