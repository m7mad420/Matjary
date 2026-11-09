'use client';

import React, { useState } from 'react';
import confetti from 'canvas-confetti';

interface StartProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAr: boolean;
  initialData?: {
    basePlan?: string;
    addons?: string[];
    total?: number;
  };
}

export function StartProjectModal({
  isOpen,
  onClose,
  isAr,
  initialData,
}: StartProjectModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    storeCategory: 'fashion',
    currentStage: 'new',
    budgetRange: initialData?.total ? `${initialData.total} EGP` : '5k-10k',
    notes: '',
  });

  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);

    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#a855f7', '#10b981', '#06b6d4', '#f59e0b'],
      });
    } catch {
      // safe fallback if canvas confetti is unavailable
    }
  };

  const stageLabel =
    formData.currentStage === 'new'
      ? isAr ? 'براند جديد تحت الإنشاء' : 'Brand new store'
      : formData.currentStage === 'migration'
        ? isAr ? 'نقل متجر من شوبيفاي / سلة / ووكومرس' : 'Migrating from Shopify/Woo'
        : isAr ? 'تطوير وتحديث متجر قائم' : 'Redesigning existing store';

  const categoryLabel =
    formData.storeCategory === 'fashion'
      ? isAr ? 'أزياء وملابس' : 'Fashion & Apparel'
      : formData.storeCategory === 'beauty'
        ? isAr ? 'عناية ومستحضرات تجميل' : 'Beauty & Cosmetics'
        : formData.storeCategory === 'electronics'
          ? isAr ? 'إلكترونيات وإكسسوارات' : 'Electronics & Tech'
          : isAr ? 'أغذية ومنتجات استهلاكية' : 'Food & Groceries';

  const whatsappMsg = isAr
    ? `مرحباً مهندس محمد، أرسلت للتو طلب مشروع متجر إلكتروني عبر استوديو متجري:
- الاسم: ${formData.name || 'غير محدد'}
- رقم الواتساب: ${formData.phone || 'غير محدد'}
- تصنيف المتجر: ${categoryLabel}
- حالة المشروع: ${stageLabel}
- الميزانية المحددة: ${formData.budgetRange}
- ملاحظات إضافية: ${formData.notes || 'لا يوجد'}
يرجى التواصل معي لمناقشة التفاصيل وتحديد موعد البدء.`
    : `Hi Eng. Mohamed, I just submitted an e-commerce project inquiry via Matjary Studio:
- Name: ${formData.name || 'N/A'}
- WhatsApp: ${formData.phone || 'N/A'}
- Industry: ${categoryLabel}
- Current Stage: ${stageLabel}
- Target Budget: ${formData.budgetRange}
- Notes: ${formData.notes || 'None'}
Looking forward to discussing the next steps.`;

  const whatsappUrl = `https://wa.me/201141903057?text=${encodeURIComponent(whatsappMsg)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg rounded-3xl bg-[#090d16] border border-violet-500/30 shadow-[0_0_50px_rgba(139,92,246,0.3)] p-6 md:p-8 text-white overflow-hidden">
        {/* Close Button */}
        <button
          onClick={onClose}
          type="button"
          className="absolute top-4 right-4 rtl:right-auto rtl:left-4 w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          ✕
        </button>

        {!submitted ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400 text-xs font-semibold mb-2">
                <span>🚀</span>
                <span>{isAr ? 'ابدأ مشروعك الرقمي' : 'Start Your Project'}</span>
              </div>
              <h3 className="text-xl md:text-2xl font-extrabold text-white">
                {isAr ? 'احجز استشارة متجرك المجانية' : 'Book Your Free Strategy Session'}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {isAr
                  ? 'املأ البيانات وسيقوم مهندس النمو بالتواصل معك خلال ساعتين لتحديد خطة الإطلاق.'
                  : 'Submit your requirements and an engineer will reach out within 2 hours with your roadmap.'}
              </p>
            </div>

            {/* Merchant Name */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {isAr ? 'الاسم أو اسم البراند *' : 'Your Name or Brand Name *'}
              </label>
              <input
                required
                type="text"
                placeholder={isAr ? 'مثال: محمد سمير / براند الأناقة' : 'e.g. Mohamed Samir / Style Co.'}
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-violet-500 transition-colors"
              />
            </div>

            {/* WhatsApp Number */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {isAr ? 'رقم الواتساب للتواصل *' : 'WhatsApp Phone Number *'}
              </label>
              <input
                required
                type="tel"
                placeholder={isAr ? '01xxxxxxxxx' : '+20 1xxxxxxxxx'}
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-violet-500 transition-colors"
              />
            </div>

            {/* Category & Stage */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  {isAr ? 'تصنيف المنتجات' : 'Industry'}
                </label>
                <select
                  value={formData.storeCategory}
                  onChange={(e) => setFormData({ ...formData, storeCategory: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0e1424] border border-white/10 text-white text-xs focus:outline-none focus:border-violet-500"
                >
                  <option value="fashion">{isAr ? 'ملابس وأزياء' : 'Fashion & Apparel'}</option>
                  <option value="beauty">{isAr ? 'تجميل وعناية' : 'Beauty & Cosmetics'}</option>
                  <option value="electronics">{isAr ? 'إلكترونيات' : 'Electronics'}</option>
                  <option value="food">{isAr ? 'أغذية ومأكولات' : 'Food & Retail'}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  {isAr ? 'مرحلة المشروع' : 'Project Stage'}
                </label>
                <select
                  value={formData.currentStage}
                  onChange={(e) => setFormData({ ...formData, currentStage: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0e1424] border border-white/10 text-white text-xs focus:outline-none focus:border-violet-500"
                >
                  <option value="new">{isAr ? 'براند جديد' : 'New Brand'}</option>
                  <option value="migration">{isAr ? 'نقل من منصة أخرى' : 'Platform Migration'}</option>
                  <option value="redesign">{isAr ? 'تطوير متجر قائم' : 'Redesign / Boost'}</option>
                </select>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {isAr ? 'ملاحظات أو روابط حساباتكم (إنستجرام/فيسبوك)' : 'Notes or Social Handles'}
              </label>
              <textarea
                rows={2}
                placeholder={isAr ? 'اكتب أي متطلبات خاصة هنا...' : 'Any special features or links...'}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-4 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-violet-500 transition-colors"
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-emerald-500 hover:from-violet-500 hover:to-emerald-400 text-white font-extrabold text-sm shadow-[0_0_25px_rgba(168,85,247,0.4)] transition-all duration-200 hover:scale-[1.01]"
            >
              {isAr ? 'إرسال ومتابعة الحجز ✨' : 'Submit & Secure Spot ✨'}
            </button>
          </form>
        ) : (
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center text-3xl shadow-[0_0_30px_rgba(16,185,129,0.3)]">
              🎉
            </div>
            <h3 className="text-xl md:text-2xl font-extrabold text-white">
              {isAr ? 'تم استلام طلبك بنجاح!' : 'Your Request Has Been Received!'}
            </h3>
            <p className="text-xs text-slate-300 max-w-sm mx-auto">
              {isAr
                ? 'شكراً لك. لتسريع المراجعة ومطالعة النماذج الأولية مباشرة، يمكنك فتح المحادثة المباشرة الآن على واتساب:'
                : 'Thank you! To accelerate your onboarding and view interactive wireframes immediately, continue on WhatsApp:'}
            </p>

            <div className="pt-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-black font-extrabold text-sm shadow-[0_0_25px_rgba(16,185,129,0.4)] transition-all duration-200 hover:scale-105"
              >
                <span>💬</span>
                <span>{isAr ? 'متابعة المحادثة فوراً على واتساب' : 'Open Direct WhatsApp Chat'}</span>
              </a>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="text-xs text-slate-500 hover:text-slate-300 underline pt-2"
            >
              {isAr ? 'إغلاق النافذة' : 'Close this window'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

