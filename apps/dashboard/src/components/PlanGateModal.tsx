import { Crown, Sparkles, X, Check, ArrowRight } from 'lucide-react';
import { useDashboard } from '../state/DashboardContext';
import { DEFAULT_PLANS } from '@matjary/schemas';
import { formatEgp } from '@matjary/money';

export function PlanGateModal() {
  const {
    locale,
    tr,
    planGateModalOpen,
    setPlanGateModalOpen,
    planGateReason,
    setActiveSection,
    storeSettings,
  } = useDashboard();

  if (!planGateModalOpen) return null;

  const currentPlan =
    DEFAULT_PLANS.find((p) => p.code === storeSettings.currentPlanCode) ?? DEFAULT_PLANS[0];

  const handleGoToBilling = () => {
    setPlanGateModalOpen(false);
    setActiveSection('billing');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Glow decoration */}
        <div className="absolute -top-16 -right-16 w-36 h-36 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-36 h-36 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

        {/* Close Button */}
        <button
          type="button"
          onClick={() => setPlanGateModalOpen(false)}
          className="absolute top-5 left-5 rtl:left-auto rtl:right-5 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
        >
          <X size={20} />
        </button>

        {/* Header */}
        <div className="text-center space-y-3 pt-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center text-white shadow-lg shadow-amber-500/25">
            <Crown size={28} />
          </div>

          <h3 className="text-xl sm:text-2xl font-black text-slate-900">
            {tr('الترقية مطلوبة للاستمرار', 'Upgrade Required to Continue')}
          </h3>

          <p className="text-sm font-medium text-slate-600 max-w-md mx-auto">
            {planGateReason ||
              tr(
                'لقد وصلت إلى الحد الأقصى المسموح به في باقتك الحالية أو تحاول استخدام ميزة احترافية.',
                'You have reached the limit allowed on your current plan or are accessing a premium feature.',
              )}
          </p>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-xs font-bold text-slate-700">
            <span>{tr('باقتك الحالية:', 'Current Plan:')}</span>
            <span className="text-emerald-700 uppercase">{currentPlan.nameAr}</span>
          </div>
        </div>

        {/* Comparison Tiers Preview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
          {/* Starter Plan */}
          <div className="p-4 rounded-2xl border-2 border-slate-200 hover:border-emerald-500 transition bg-slate-50/50 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="font-extrabold text-sm text-slate-900">{tr('باقة البداية (Starter)', 'Starter Plan')}</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  {formatEgp(29900, locale)} / {tr('شهر', 'mo')}
                </span>
              </div>
              <ul className="text-xs text-slate-600 space-y-1.5 mt-3">
                <li className="flex items-center gap-1.5 font-medium">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>{tr('حتى ١٠٠ منتج', 'Up to 100 Products')}</span>
                </li>
                <li className="flex items-center gap-1.5 font-medium">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>{tr('ربط دومين خاص مخصص', 'Custom Domain (.com)')}</span>
                </li>
                <li className="flex items-center gap-1.5 font-medium">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>{tr('بوابات دفع إلكتروني (بطاقات وميزة)', 'Online Payments (Cards/Meeza)')}</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Pro Plan */}
          <div className="p-4 rounded-2xl border-2 border-emerald-500 bg-emerald-50/40 flex flex-col justify-between relative">
            <span className="absolute -top-2.5 right-4 rtl:right-auto rtl:left-4 bg-emerald-600 text-white text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              {tr('الأكثر اختياراً', 'Most Popular')}
            </span>
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="font-extrabold text-sm text-slate-900">{tr('باقة الاحتراف (Pro)', 'Pro Plan')}</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                  {formatEgp(149900, locale)} / {tr('شهر', 'mo')}
                </span>
              </div>
              <ul className="text-xs text-slate-600 space-y-1.5 mt-3">
                <li className="flex items-center gap-1.5 font-medium">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>{tr('منتجات غير محدودة (٥٠,٠٠٠)', 'Up to 50,000 Products')}</span>
                </li>
                <li className="flex items-center gap-1.5 font-medium">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>{tr('أتمتة واتساب وتأكيد COD تلقائي', 'WhatsApp Automation')}</span>
                </li>
                <li className="flex items-center gap-1.5 font-medium">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>{tr('إزالة شارة متجري بالكامل', 'Remove Matjary Badge')}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={handleGoToBilling}
            className="flex-1 py-3 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 transition active:scale-98"
          >
            <Sparkles size={16} />
            <span>{tr('عرض تفاصيل الباقات والترقية الفورية', 'View Plans & Upgrade Now')}</span>
            <ArrowRight size={16} className="rtl:rotate-180" />
          </button>
          <button
            type="button"
            onClick={() => setPlanGateModalOpen(false)}
            className="py-3 px-4 rounded-2xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold transition"
          >
            {tr('لاحقاً', 'Maybe Later')}
          </button>
        </div>
      </div>
    </div>
  );
}
