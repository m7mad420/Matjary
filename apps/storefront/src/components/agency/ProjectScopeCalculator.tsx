'use client';

import React, { useState, useMemo } from 'react';
import { TiltCard } from './TiltCard';

interface Addon {
  id: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  priceEgp: number;
  daysAdded: number;
  icon: string;
}

const ADDONS: Addon[] = [
  {
    id: 'instapay',
    nameAr: 'ربط إنستاباي الآلي وبوابات الدفع',
    nameEn: 'Automated InstaPay & Gateway Sync',
    descAr: 'تحصيل فوري بـ ٠٪ عمولة مع كشف الحساب والتحقق الذكي',
    descEn: '0% fee instant settlement with automated receipt verification',
    priceEgp: 1500,
    daysAdded: 1,
    icon: '⚡',
  },
  {
    id: 'bosta',
    nameAr: 'ربط شحن بوسطة وشركات الشحن',
    nameEn: 'Bosta & Courier Auto-Dispatch',
    descAr: 'إصدار بوالص الشحن بنقرة واحدة وتتبع فوري عبر ٢٧ محافظة',
    descEn: '1-click automated waybill generation and real-time tracking',
    priceEgp: 1200,
    daysAdded: 1,
    icon: '📦',
  },
  {
    id: '3d',
    nameAr: 'تصميم واجهة وتأثيرات 3D تفاعلية',
    nameEn: 'Interactive 3D UI & WebGL Visuals',
    descAr: 'عناصر ثلاثية الأبعاد تفاعلية ترفع معدل بقاء العميل وتضاعف المبيعات',
    descEn: 'Custom 3D shaders, parallax, and interactive product configurators',
    priceEgp: 2800,
    daysAdded: 2,
    icon: '🎨',
  },
  {
    id: 'speed',
    nameAr: 'تسريع المتجر الفائق (أقل من ثانية)',
    nameEn: 'Sub-Second Speed & SEO Optimization',
    descAr: 'تحقيق ٩٩٪ على Google PageSpeed وضغط الصور وخوادم Edge CDN',
    descEn: 'Google PageSpeed 99+, image optimization, and Edge CDN deployment',
    priceEgp: 1800,
    daysAdded: 1,
    icon: '🚀',
  },
  {
    id: 'whatsapp_bot',
    nameAr: 'بوت استرجاع السلات المتروكة عبر واتساب',
    nameEn: 'WhatsApp Abandoned Cart Recovery',
    descAr: 'رسائل آلية تستعيد حتى ٣٥٪ من العملاء الذين لم يكملوا الدفع',
    descEn: 'Automated high-conversion WhatsApp sequences for dropped carts',
    priceEgp: 1600,
    daysAdded: 1,
    icon: '💬',
  },
  {
    id: 'rush',
    nameAr: 'تسليم سريع VIP (خلال ٤٨ ساعة)',
    nameEn: '48-Hour VIP Rush Delivery',
    descAr: 'تفرغ كامل للمهندس لإنهاء المتجر وإطلاقه في يومين عمل فقط',
    descEn: 'Dedicated engineering priority for rapid 48-hour launch',
    priceEgp: 2500,
    daysAdded: -3,
    icon: '⏱️',
  },
];

interface ProjectScopeCalculatorProps {
  isAr: boolean;
  onOpenModal: (customData?: { basePlan: string; addons: string[]; total: number }) => void;
}

export function ProjectScopeCalculator({ isAr, onOpenModal }: ProjectScopeCalculatorProps) {
  const [selectedTier, setSelectedTier] = useState<'launch' | 'scale' | 'enterprise'>('scale');
  const [selectedAddons, setSelectedAddons] = useState<string[]>([
    'instapay',
    'bosta',
    'speed',
  ]);

  const basePrice = {
    launch: 4900,
    scale: 9900,
    enterprise: 19500,
  }[selectedTier];

  const baseDays = {
    launch: 5,
    scale: 10,
    enterprise: 18,
  }[selectedTier];

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const { totalPrice, totalDays } = useMemo(() => {
    let p = basePrice;
    let d = baseDays;
    selectedAddons.forEach((id) => {
      const addon = ADDONS.find((a) => a.id === id);
      if (addon) {
        p += addon.priceEgp;
        d += addon.daysAdded;
      }
    });
    return { totalPrice: p, totalDays: Math.max(2, d) };
  }, [basePrice, baseDays, selectedAddons]);

  const whatsappLink = useMemo(() => {
    const tierName =
      selectedTier === 'launch'
        ? 'باقة الانطلاقة (Launch)'
        : selectedTier === 'scale'
          ? 'باقة النمو (Scale)'
          : 'باقة المؤسسات (Enterprise)';

    const addonNames = selectedAddons
      .map((id) => ADDONS.find((a) => a.id === id)?.nameAr)
      .filter(Boolean)
      .join(', ');

    const msg = isAr
      ? `مرحباً مهندس محمد، أود حجز مشروع متجر إلكتروني مع استوديو متجري:
- الباقة الأساسية: ${tierName}
- الخدمات الإضافية المحددة: ${addonNames || 'لا يوجد'}
- التكلفة التقديرية: ${totalPrice.toLocaleString('ar-EG')} جنيه مصري
- مدة التنفيذ المقدرة: ${totalDays} أيام عمل.
يرجى إفادتي بالخطوة التالية للبدء.`
      : `Hello Eng. Mohamed, I would like to book an e-commerce development project with Matjary Studio:
- Base Plan: ${selectedTier.toUpperCase()}
- Add-ons: ${selectedAddons.join(', ')}
- Estimated Cost: EGP ${totalPrice.toLocaleString('en-US')} (~$${Math.round(totalPrice / 50)})
- Estimated Delivery: ${totalDays} business days.
Please let me know how we can proceed.`;

    return `https://wa.me/201141903057?text=${encodeURIComponent(msg)}`;
  }, [selectedTier, selectedAddons, totalPrice, totalDays, isAr]);

  return (
    <div className="w-full max-w-5xl mx-auto my-16 px-4">
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold mb-3">
          <span>✨</span>
          <span>{isAr ? 'حاسبة ميزانية ونطاق المشروع التفاعلية' : 'Interactive Scope & Cost Estimator'}</span>
        </div>
        <h2 className="text-2xl md:text-4xl font-extrabold text-white mb-3">
          {isAr ? 'صمّم باقتك بنفسك واحصل على عرض فوري' : 'Tailor Your Project Scope & Get an Instant Quote'}
        </h2>
        <p className="text-sm md:text-base text-slate-400 max-w-2xl mx-auto">
          {isAr
            ? 'حدد متطلبات متجرك بدقة وشاهد السعر والمدة التقديرية للتسليم تتحدث لحظياً.'
            : 'Select the exact modules your business needs and see your investment and turnaround update in real-time.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Tiers & Addon Selectors */}
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Base Tier Choice */}
          <div className="bg-[#0b101c]/90 border border-white/10 rounded-3xl p-6">
            <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 flex items-center justify-between">
              <span>{isAr ? '١. اختر الباقة الأساسية' : '1. Choose Base Plan'}</span>
              <span className="text-xs text-violet-400">{isAr ? 'قابلة للتخصيص' : 'Customizable'}</span>
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'launch', nameAr: 'انطلاقة', nameEn: 'Launch', price: '4,900' },
                { id: 'scale', nameAr: 'نمو (الأكثر طلباً)', nameEn: 'Scale (Popular)', price: '9,900' },
                { id: 'enterprise', nameAr: 'مؤسسات', nameEn: 'Enterprise', price: '19,500' },
              ].map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setSelectedTier(tier.id as any)}
                  className={`p-4 rounded-2xl border text-center transition-all duration-200 ${
                    selectedTier === tier.id
                      ? 'bg-violet-600/20 border-violet-500 text-white shadow-[0_0_20px_rgba(168,85,247,0.3)]'
                      : 'bg-white/[0.02] border-white/10 text-slate-400 hover:border-white/20 hover:text-white'
                  }`}
                >
                  <div className="text-xs font-medium mb-1">
                    {isAr ? tier.nameAr : tier.nameEn}
                  </div>
                  <div className="text-sm font-bold text-white">
                    {tier.price} <span className="text-[10px] text-slate-400">{isAr ? 'ج.م' : 'EGP'}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Modular Add-ons */}
          <div className="bg-[#0b101c]/90 border border-white/10 rounded-3xl p-6">
            <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4">
              {isAr ? '٢. أضف مزايا وخدمات متقدمة' : '2. Add Advanced Capabilities'}
            </h3>
            <div className="space-y-3">
              {ADDONS.map((addon) => {
                const isSelected = selectedAddons.includes(addon.id);
                return (
                  <div
                    key={addon.id}
                    onClick={() => toggleAddon(addon.id)}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer select-none transition-all duration-200 ${
                      isSelected
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-white shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                        : 'bg-white/[0.02] border-white/10 text-slate-400 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center text-xs transition-colors ${
                          isSelected
                            ? 'bg-emerald-500 text-black font-bold'
                            : 'border border-white/20 bg-white/5'
                        }`}
                      >
                        {isSelected ? '✓' : ''}
                      </div>
                      <span className="text-xl">{addon.icon}</span>
                      <div>
                        <div className="text-xs md:text-sm font-semibold text-white">
                          {isAr ? addon.nameAr : addon.nameEn}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {isAr ? addon.descAr : addon.descEn}
                        </div>
                      </div>
                    </div>
                    <div className="text-right rtl:text-left shrink-0">
                      <div className="text-xs font-bold text-emerald-400">
                        +{addon.priceEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {addon.daysAdded > 0
                          ? `+${addon.daysAdded} ${isAr ? 'أيام' : 'days'}`
                          : `${addon.daysAdded} ${isAr ? 'أيام' : 'days'}`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Live Quote Summary Card */}
        <div className="lg:col-span-5 sticky top-24">
          <TiltCard glowColor="purple" className="border-violet-500/30">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
              <div>
                <span className="text-xs text-violet-400 font-mono tracking-widest uppercase">
                  {isAr ? 'ملخص الاستثمار المخصص' : 'Custom Investment'}
                </span>
                <h4 className="text-xl font-bold text-white mt-1">
                  {isAr ? 'استوديو متجري للبرمجة والتصميم' : 'Matjary Studio Retainer'}
                </h4>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-violet-600 to-emerald-500 flex items-center justify-center text-lg">
                💎
              </div>
            </div>

            <div className="space-y-3 mb-6 text-xs text-slate-300">
              <div className="flex justify-between py-1.5 border-b border-white/5">
                <span className="text-slate-400">{isAr ? 'الباقة الأساسية:' : 'Base Plan:'}</span>
                <span className="font-semibold text-white">
                  {selectedTier.toUpperCase()} ({basePrice.toLocaleString()} {isAr ? 'ج.م' : 'EGP'})
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-white/5">
                <span className="text-slate-400">{isAr ? 'المزايا الإضافية:' : 'Selected Modules:'}</span>
                <span className="font-semibold text-emerald-400">
                  {selectedAddons.length} {isAr ? 'إضافات مفعّلة' : 'active addons'}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-white/5">
                <span className="text-slate-400">{isAr ? 'مدة التنفيذ المقدرة:' : 'Est. Delivery:'}</span>
                <span className="font-semibold text-cyan-400">
                  {totalDays} {isAr ? 'أيام عمل' : 'business days'}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-400">{isAr ? 'الدعم والصيانة المجانية:' : 'Warranty & Support:'}</span>
                <span className="font-semibold text-white">
                  {isAr ? '٣٠ يوماً ضمان شامل' : '30 Days Full Guarantee'}
                </span>
              </div>
            </div>

            {/* Total Display */}
            <div className="bg-black/40 rounded-2xl p-4 border border-white/10 mb-6">
              <div className="text-[11px] text-slate-400 mb-1">
                {isAr ? 'الإجمالي التقديري للاستثمار' : 'Total Estimated Investment'}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-fuchsia-300 to-emerald-400">
                  {totalPrice.toLocaleString()}
                </span>
                <span className="text-sm font-semibold text-slate-300">
                  {isAr ? 'جنيه مصري' : 'EGP'}
                </span>
                <span className="text-xs text-slate-500 mr-auto rtl:mr-0 rtl:ml-auto">
                  (~${Math.round(totalPrice / 50)} USD)
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-black font-extrabold text-sm flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(16,185,129,0.35)] transition-all duration-200 hover:scale-[1.02]"
              >
                <span>💬</span>
                <span>{isAr ? 'احجز هذا العرض فوراً عبر واتساب' : 'Book Scope on WhatsApp'}</span>
              </a>

              <button
                type="button"
                onClick={() =>
                  onOpenModal({
                    basePlan: selectedTier,
                    addons: selectedAddons,
                    total: totalPrice,
                  })
                }
                className="w-full py-3 px-4 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all duration-200"
              >
                <span>📋</span>
                <span>{isAr ? 'إرسال طلب استشارة مجانية تفصيلية' : 'Send Project Brief & Request Call'}</span>
              </button>
            </div>

            <div className="mt-4 text-center text-[10px] text-slate-500">
              🔒 {isAr ? 'لا نطلب دفع مقدماً قبل اعتماد الخطة والتصميم الأولي' : 'No upfront payment before approving the project roadmap'}
            </div>
          </TiltCard>
        </div>
      </div>
    </div>
  );
}
