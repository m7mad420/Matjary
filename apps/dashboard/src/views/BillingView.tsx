import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Check,
  CreditCard,
  FileText,
  Printer,
  Sparkles,
  X,
} from 'lucide-react';
import { formatCairoDateTime, t } from '@matjary/i18n';
import {
  calculateProratedUpgradePiasters,
  calculateVatPiasters,
  formatEgp,
} from '@matjary/money';
import { DEFAULT_PLANS, type PlanDefinition } from '@matjary/schemas';
import { useDashboard } from '../state/DashboardContext';
import type { SubscriptionInvoice } from '../state/types';

export function BillingView() {
  const {
    locale,
    tr,
    storeSettings,
    updateStoreSettings,
    products,
    staff,
    subscriptionInvoices,
    setSubscriptionInvoices,
    showToast,
    appendAuditLog,
    changePlanInApi,
    isPlanExpired,
  } = useDashboard();

  const [cycleToggle, setCycleToggle] = useState<'monthly' | 'annual'>(storeSettings.billingCycle);
  const [simDaysRemaining, setSimDaysRemaining] = useState<number>(storeSettings.daysRemainingInCycle);
  const [targetUpgradePlan, setTargetUpgradePlan] = useState<PlanDefinition['code']>('pro');
  const [renewalMethod, setRenewalMethod] = useState<'card' | 'wallet' | 'fawry'>('card');
  const [fawryRefCode, setFawryRefCode] = useState<string | null>(null);
  const [invoiceToPrint, setInvoiceToPrint] = useState<SubscriptionInvoice | null>(null);

  const currentPlan =
    DEFAULT_PLANS.find((p) => p.code === storeSettings.currentPlanCode) ?? DEFAULT_PLANS[2];
  const selectedTargetObj =
    DEFAULT_PLANS.find((p) => p.code === targetUpgradePlan) ?? DEFAULT_PLANS[3];

  const currentPrice =
    cycleToggle === 'monthly'
      ? currentPlan.monthlyPricePiasters
      : currentPlan.annualPricePiasters;
  const targetPrice =
    cycleToggle === 'monthly'
      ? selectedTargetObj.monthlyPricePiasters
      : selectedTargetObj.annualPricePiasters;
  const cycleDays = cycleToggle === 'monthly' ? 30 : 365;

  const proratedChargePiasters = useMemo(
    () =>
      calculateProratedUpgradePiasters(
        currentPrice,
        targetPrice,
        simDaysRemaining,
        cycleDays,
      ),
    [currentPrice, cycleDays, simDaysRemaining, targetPrice],
  );

  const handleSelectPlan = (plan: PlanDefinition) => {
    if (plan.code === currentPlan.code && cycleToggle === storeSettings.billingCycle) return;

    const newPrice =
      cycleToggle === 'monthly' ? plan.monthlyPricePiasters : plan.annualPricePiasters;

    // Immediate Prorated Upgrade vs End-of-Cycle Downgrade (FR-SUB-007)
    if (newPrice > currentPrice) {
      const charge =
        calculateProratedUpgradePiasters(currentPrice, newPrice, simDaysRemaining, cycleDays) ||
        newPrice;
      const vatSplit = calculateVatPiasters(charge, 14, true);

      if (renewalMethod === 'fawry') {
        void changePlanInApi(plan.code as 'starter' | 'growth' | 'pro', cycleToggle, 'fawry');
        const ref = `988${Math.floor(1000000 + Math.random() * 8999999)}`;
        setFawryRefCode(ref);
        showToast(
          `تم إصدار كود دفع فوري #${ref} صالح لمدة ٧٢ ساعة لترقية الباقة`,
          `Generated 10-digit Fawry Reference #${ref} (valid 72h) for upgrade`,
        );
        return;
      }

      const newInv: SubscriptionInvoice = {
        id: `subinv-${Date.now()}`,
        invoiceNumber: `MTJ-INV-2026-00${900 + subscriptionInvoices.length}`,
        issuedAt: new Date().toISOString(),
        planCode: plan.code,
        billingCycle: cycleToggle,
        netPiasters: vatSplit.netAmountPiasters,
        vatPiasters: vatSplit.vatPiasters,
        grossPiasters: vatSplit.grossAmountPiasters,
        paymentMethod:
          renewalMethod === 'card'
            ? 'Card / Meeza (بطاقة وميزة)'
            : renewalMethod === 'fawry'
              ? 'Fawry Pay-at-Outlet'
              : 'Mobile Wallet (محفظة إلكترونية)',
        status: 'paid',
      };

      setSubscriptionInvoices((prev) => [newInv, ...prev]);
      updateStoreSettings({
        currentPlanCode: plan.code,
        billingCycle: cycleToggle,
        scheduledDowngradePlan: undefined,
        inGracePeriod: false,
      });
      // Sync subscription upgrade with API
      changePlanInApi(plan.code as 'starter' | 'growth' | 'pro', cycleToggle, renewalMethod);
      appendAuditLog(
        `ترقية فورية للباقة إلى (${plan.nameEn}) مع تحصيل فرق الترقية النسبي ${formatEgp(charge, 'ar')}`,
        `Immediate prorated upgrade to ${plan.nameEn} (${formatEgp(charge, 'en')})`,
        'billing',
      );
      showToast(
        `🎉 تمت الترقية الفورية إلى باقة ${plan.nameAr} وإصدار الفاتورة الضريبية!`,
        `🎉 Upgraded immediately to ${plan.nameEn} plan!`,
      );
    } else {
      // End-of-cycle downgrade check
      const overProducts = products.length > plan.limits.maxProducts;
      const overStaff = staff.filter((s) => s.active).length > plan.limits.maxStaff;
      updateStoreSettings({ scheduledDowngradePlan: plan.code });
      showToast(
        overProducts || overStaff
          ? `تمت جدولة التخفيض لباقة ${plan.nameAr} بنهاية الدورة (تنبيه: عدد المنتجات/الموظفين يتجاوز حد الباقة الأقل)`
          : `تمت جدولة الانتقال إلى باقة ${plan.nameAr} بنهاية دورة الفوترة الحالية (FR-SUB-007)`,
        `Scheduled end-of-cycle downgrade to ${plan.nameEn} (FR-SUB-007)`,
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Expired Subscription Banner */}
      {isPlanExpired && (
        <div className="p-4 rounded-2xl bg-rose-600 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md animate-pulse">
          <div className="flex items-center gap-3">
            <AlertTriangle className="text-white shrink-0" size={24} />
            <div>
              <p className="font-extrabold text-sm">
                {tr(
                  'انتهى اشتراك متجرك — تم إيقاف المميزات المدفوعة',
                  'Subscription Expired — Premium Features Suspended',
                )}
              </p>
              <p className="text-xs text-rose-100 mt-0.5">
                {tr(
                  'تم إيقاف إضافة المنتجات الجديدة والمميزات المدفوعة وفقاً لشروط الباقة. جدّد اشتراكك فوراً لاستعادة كامل الصلاحيات.',
                  'Adding products and premium features are locked. Renew now to restore full access.',
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleSelectPlan(currentPlan)}
            className="px-4 py-2 rounded-xl bg-white text-rose-700 font-extrabold text-xs shrink-0 shadow-xs hover:bg-rose-50"
          >
            {tr('تجديد الاشتراك الآن', 'Renew Subscription Now')}
          </button>
        </div>
      )}

      {/* 7-Day Grace Period Notice Banner (FR-SUB-008) */}
      {storeSettings.inGracePeriod && (
        <div className="bg-rose-600 text-white p-4 rounded-2xl shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle size={22} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold text-sm">
                {tr(
                  'تنبيه: تعذر تحصيل تجديد الاشتراك — متجرك في مهلة السماح (٧ أيام — FR-SUB-008)',
                  'Payment Failed: Store is in 7-Day Billing Grace Period (FR-SUB-008)',
                )}
              </p>
              <p className="text-xs text-rose-100 mt-0.5">
                {tr(
                  'متجرك يعمل بكامل طاقته حالياً. يرجى تحديث وسيلة الدفع خلال ٧ أيام لتجنب تحول لوحة التحكم لوضع القراءة فقط.',
                  'Your storefront remains live during the 7-day grace window. Retry payment now to avoid read-only suspension.',
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              updateStoreSettings({ inGracePeriod: false });
              showToast('تم سداد الاشتراك بنجاح وإنهاء مهلة السماح!', 'Payment succeeded — grace period cleared!');
            }}
            className="px-4 py-2 rounded-xl bg-white text-rose-700 font-extrabold text-xs shrink-0"
          >
            {tr('إعادة محاولة الدفع الآن', 'Retry Payment Now')}
          </button>
        </div>
      )}

      {/* Current Plan & Usage Summary Banner (FR-SUB-001) */}
      <section className="bg-gradient-to-r from-slate-900 to-emerald-950 text-white p-5 rounded-2xl shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              {tr('الباقة الحالية', 'Current Plan')}
            </span>
            {storeSettings.scheduledDowngradePlan && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
                {tr(
                  `مجدول التخفيض إلى ${storeSettings.scheduledDowngradePlan} بنهاية الدورة`,
                  `Downgrading to ${storeSettings.scheduledDowngradePlan} at cycle end`,
                )}
              </span>
            )}
          </div>
          <h2 className="text-xl font-extrabold">
            {locale === 'ar' ? currentPlan.nameAr : currentPlan.nameEn} (
            {storeSettings.billingCycle === 'monthly' ? tr('شهري', 'Monthly') : tr('سنوي', 'Annual')})
          </h2>
          <p className="text-xs text-slate-300">
            {tr(
              `المنتجات: ${products.length}/${currentPlan.limits.maxProducts} • الموظفون: ${
                staff.filter((s) => s.active).length
              }/${currentPlan.limits.maxStaff} • رسائل واتساب: ${storeSettings.whatsappSentThisMonth}/${
                currentPlan.limits.whatsappIncludedQuota
              }`,
              `Products: ${products.length}/${currentPlan.limits.maxProducts} • Staff: ${
                staff.filter((s) => s.active).length
              }/${currentPlan.limits.maxStaff} • WhatsApp: ${storeSettings.whatsappSentThisMonth}/${
                currentPlan.limits.whatsappIncludedQuota
              }`,
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => updateStoreSettings({ inGracePeriod: !storeSettings.inGracePeriod })}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold"
          >
            {tr('معاينة إشعار مهلة ٧ أيام', 'Toggle 7-Day Grace Notice')}
          </button>
        </div>
      </section>

      {/* Billing Cycle Switcher & Paymob Payment Method Selector (FR-SUB-002–006) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCycleToggle('monthly')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold ${
              cycleToggle === 'monthly'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {tr('دفع شهري', 'Monthly Billing')}
          </button>
          <button
            type="button"
            onClick={() => setCycleToggle('annual')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 ${
              cycleToggle === 'annual'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            <Sparkles size={13} />
            <span>{tr('دفع سنوي (شهران مجاناً!)', 'Annual (2 Months Free!)')}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-slate-600">
            {tr('وسيلة سداد الاشتراك:', 'Subscription Payment Method:')}
          </span>
          {(
            [
              { id: 'card', ar: 'بطاقة بنكية / ميزة', en: 'Card / Meeza' },
              { id: 'wallet', ar: 'محفظة إلكترونية', en: 'Mobile Wallet' },
              { id: 'fawry', ar: 'كود فوري (Fawry)', en: 'Fawry Ref Code' },
            ] as const
          ).map((pm) => (
            <button
              key={pm.id}
              type="button"
              onClick={() => setRenewalMethod(pm.id)}
              className={`px-3 py-1.5 rounded-lg border font-bold ${
                renewalMethod === pm.id
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-800'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              <CreditCard size={12} className="inline me-1" />
              {locale === 'ar' ? pm.ar : pm.en}
            </button>
          ))}
        </div>
      </div>

      {fawryRefCode && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div>
            <p className="font-extrabold text-amber-950 text-sm">
              {tr(`كود الدفع عبر فوري (Fawry Pay): ${fawryRefCode}`, `Fawry Payment Reference: ${fawryRefCode}`)}
            </p>
            <p className="text-amber-800">
              {tr('سدد في أقرب منفذ فوري أو تطبيق MyFawry خلال ٤٨ ساعة لتفعيل الترقية تلقائياً.', 'Pay at any Fawry POS or MyFawry app within 48 hours.')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFawryRefCode(null)}
            className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 font-bold"
          >
            {tr('إغلاق', 'Dismiss')}
          </button>
        </div>
      )}

      {/* DEFAULT_PLANS Comparison Matrix (Starter 299, Growth 699, Pro 1,499) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {DEFAULT_PLANS.map((plan) => {
          const isCurrent = plan.code === storeSettings.currentPlanCode;
          const price =
            cycleToggle === 'monthly' ? plan.monthlyPricePiasters : plan.annualPricePiasters;
          return (
            <div
              key={plan.code}
              className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 shadow-xs ${
                isCurrent ? 'border-emerald-600 ring-2 ring-emerald-500/30' : 'border-slate-200'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-base text-slate-900">
                    {locale === 'ar' ? plan.nameAr : plan.nameEn}
                  </h3>
                  {plan.code === 'growth' && (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      {tr('الأكثر طلباً', 'Popular')}
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-2xl font-extrabold text-slate-900">
                    {price === 0 ? tr('مجاناً', 'Free') : formatEgp(price, locale)}
                  </span>
                  {price > 0 && (
                    <span className="text-xs text-slate-500 ms-1">
                      / {cycleToggle === 'monthly' ? tr('شهرياً', 'mo') : tr('سنوياً', 'yr')}
                    </span>
                  )}
                </div>

                <ul className="space-y-2 text-xs text-slate-700 pt-2 border-t border-slate-100">
                  <li className="flex items-center gap-1.5">
                    <Check size={14} className="text-emerald-600 shrink-0" />
                    <span>
                      {tr('حتى', 'Up to')} <strong>{plan.limits.maxProducts.toLocaleString()}</strong>{' '}
                      {tr('منتج', 'products')}
                    </span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check size={14} className="text-emerald-600 shrink-0" />
                    <span>
                      <strong>{plan.limits.maxStaff}</strong> {tr('حسابات موظفين', 'staff accounts')}
                    </span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check size={14} className="text-emerald-600 shrink-0" />
                    <span>
                      <strong>{plan.limits.whatsappIncludedQuota}</strong>{' '}
                      {tr('رسالة واتساب شهرياً', 'WhatsApp msgs/mo')}
                    </span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check
                      size={14}
                      className={plan.features.customDomain ? 'text-emerald-600' : 'text-slate-300'}
                    />
                    <span>{tr('دومين خاص + SSL مجاني', 'Custom Domain + Free SSL')}</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check
                      size={14}
                      className={
                        plan.features.whatsappAutomation ? 'text-emerald-600' : 'text-slate-300'
                      }
                    />
                    <span>{tr('تأكيد طلبات COD تلقائياً بواتساب', '2-Way WhatsApp COD Automation')}</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check
                      size={14}
                      className={plan.features.removeBranding ? 'text-emerald-600' : 'text-slate-300'}
                    />
                    <span>{tr('إزالة شعار متجري من الفوتر', 'Remove Matjary Branding')}</span>
                  </li>
                </ul>
              </div>

              {plan.code !== 'free_trial' && (
                <button
                  type="button"
                  disabled={isCurrent && cycleToggle === storeSettings.billingCycle}
                  onClick={() => handleSelectPlan(plan)}
                  className={`w-full py-2.5 rounded-xl text-xs font-extrabold transition ${
                    isCurrent && cycleToggle === storeSettings.billingCycle
                      ? 'bg-slate-100 text-slate-400'
                      : price > currentPrice
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  {isCurrent && cycleToggle === storeSettings.billingCycle
                    ? tr('الباقة المفعّلة حالياً', 'Current Active Plan')
                    : price > currentPrice
                      ? tr('ترقية فورية بنسبة الأيام المتبقية', 'Upgrade Immediately (Prorated)')
                      : tr('جدولة التخفيض بنهاية الدورة', 'Downgrade at Cycle End')}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Immediate Prorated Upgrade Calculator (calculateProratedUpgradePiasters — FR-SUB-007) */}
      <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center gap-2 font-extrabold text-sm sm:text-base text-slate-900">
          <Calculator size={18} className="text-emerald-600" />
          <h3>
            {tr(
              'حاسبة فرق الترقية الفورية النسبية بالقرش (calculateProratedUpgradePiasters — FR-SUB-007)',
              'Exact Piaster Prorated Mid-Cycle Upgrade Calculator (FR-SUB-007)',
            )}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {tr('الباقة المستهدفة للترقية', 'Target Upgrade Tier')}
            </label>
            <select
              value={targetUpgradePlan}
              onChange={(e) => setTargetUpgradePlan(e.target.value as PlanDefinition['code'])}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
            >
              {DEFAULT_PLANS.filter((p) => p.code !== 'free_trial').map((p) => (
                <option key={p.code} value={p.code}>
                  {locale === 'ar' ? p.nameAr : p.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {tr(
                `الأيام المتبقية في الدورة الحالية: ${simDaysRemaining} من ${cycleDays} يوماً`,
                `Days Remaining in Cycle: ${simDaysRemaining} / ${cycleDays} days`,
              )}
            </label>
            <input
              type="range"
              min={1}
              max={cycleDays}
              value={Math.min(simDaysRemaining, cycleDays)}
              onChange={(e) => setSimDaysRemaining(Number(e.target.value))}
              className="w-full accent-emerald-600"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-900">
              {tr('المبلغ المستحق اليوم شاملة ١٤٪ ض.ق.م:', 'Prorated Amount Due Today (incl. 14% VAT):')}
            </span>
            <span className="text-lg font-extrabold text-emerald-800">
              {formatEgp(proratedChargePiasters, locale)}
            </span>
          </div>
        </div>
      </section>

      {/* Downloadable 14% VAT-Compliant Subscription Invoices (FR-SUB-009) */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center gap-2">
          <FileText size={17} className="text-indigo-600" />
          <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
            {tr('فواتير الاشتراك الضريبية المتوافقة مع ضريبة ١٤٪ (FR-SUB-009)', '14% VAT-Compliant Subscription Tax Invoices (FR-SUB-009)')}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="p-3.5 text-start">{tr('رقم الفاتورة', 'Invoice #')}</th>
                <th className="p-3.5 text-start">{tr('التاريخ', 'Issued At')}</th>
                <th className="p-3.5 text-start">{tr('الباقة', 'Plan')}</th>
                <th className="p-3.5 text-start">{tr('الصافي', 'Net')}</th>
                <th className="p-3.5 text-start">{tr('ض.ق.م ١٤٪', '14% VAT')}</th>
                <th className="p-3.5 text-start">{tr('الإجمالي', 'Total Paid')}</th>
                <th className="p-3.5 text-end">{tr('تحميل / طباعة', 'Tax Invoice')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {subscriptionInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5 font-mono font-bold text-slate-900">{inv.invoiceNumber}</td>
                  <td className="p-3.5 text-slate-500">{formatCairoDateTime(inv.issuedAt, locale)}</td>
                  <td className="p-3.5 uppercase font-bold">{inv.planCode}</td>
                  <td className="p-3.5">{formatEgp(inv.netPiasters, locale)}</td>
                  <td className="p-3.5">{formatEgp(inv.vatPiasters, locale)}</td>
                  <td className="p-3.5 font-extrabold text-emerald-700">
                    {formatEgp(inv.grossPiasters, locale)}
                  </td>
                  <td className="p-3.5 text-end">
                    <button
                      type="button"
                      onClick={() => setInvoiceToPrint(inv)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold"
                    >
                      <Printer size={13} />
                      <span>{tr('عرض الفاتورة', 'View / Print')}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Printable VAT Subscription Invoice Modal */}
      {invoiceToPrint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 no-print">
              <h3 className="font-extrabold text-sm text-slate-900">
                {tr('فاتورة ضريبية لاشتراك منصة متجري', 'Matjary SaaS Tax Invoice')}
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                >
                  <Printer size={13} />
                  <span>{t(locale, 'common.print')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceToPrint(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div id="matjary-printable-area" className="border border-slate-200 p-5 rounded-xl text-xs space-y-3">
              <div className="flex justify-between border-b border-slate-200 pb-3">
                <div>
                  <p className="font-extrabold text-base">Matjary Egypt LLC (شركة متجري مصر)</p>
                  <p className="text-slate-500">Tax Reg #: 710-224-991 • Cairo, Egypt</p>
                </div>
                <div className="text-end font-mono">
                  <p className="font-extrabold">{invoiceToPrint.invoiceNumber}</p>
                  <p className="text-slate-500">{formatCairoDateTime(invoiceToPrint.issuedAt, locale)}</p>
                </div>
              </div>

              <div>
                <p className="font-bold text-slate-500">{tr('فاتورة إلى:', 'Billed To:')}</p>
                <p className="font-extrabold text-sm">{storeSettings.storeNameAr}</p>
                {storeSettings.taxRegistrationNumber && (
                  <p>Tax Reg #: {storeSettings.taxRegistrationNumber}</p>
                )}
              </div>

              <div className="border-t border-b border-slate-200 py-3 space-y-1.5">
                <div className="flex justify-between">
                  <span>
                    Matjary {invoiceToPrint.planCode.toUpperCase()} ({invoiceToPrint.billingCycle})
                  </span>
                  <span>{formatEgp(invoiceToPrint.netPiasters, locale)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{tr('ضريبة القيمة المضافة المصرية (١٤٪):', 'Egyptian VAT (14%):')}</span>
                  <span>{formatEgp(invoiceToPrint.vatPiasters, locale)}</span>
                </div>
                <div className="flex justify-between font-extrabold text-sm pt-2 border-t border-slate-200">
                  <span>{tr('الإجمالي المسدد:', 'Total Paid:')}</span>
                  <span>{formatEgp(invoiceToPrint.grossPiasters, locale)}</span>
                </div>
              </div>

              <p className="text-slate-500">Paid via: {invoiceToPrint.paymentMethod}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
