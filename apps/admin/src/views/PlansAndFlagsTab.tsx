import { useState } from 'react';
import { CheckCircle2, Flag, Layers, Lock, Plus } from 'lucide-react';
import { egpToPiasters, piastersToEgp } from '@matjary/money';
import type { PlanDefinition } from '@matjary/schemas';
import { useAdmin } from '../state/AdminContext';

export function PlansAndFlagsTab() {
  const {
    locale,
    tr,
    plans,
    setPlans,
    featureFlags,
    setFeatureFlags,
    permissions,
    adminRole,
    recordAdminAudit,
    showToast,
  } = useAdmin();

  const [changeReason, setChangeReason] = useState('تحديث حدود الباقات والميزات الربع سنوية');
  const [newFlagKey, setNewFlagKey] = useState('');
  const [newFlagNameAr, setNewFlagNameAr] = useState('');

  const canEdit = permissions.canEditGlobalPlansAndFlags;

  const updatePlanField = (
    code: PlanDefinition['code'],
    updater: (plan: PlanDefinition) => PlanDefinition,
  ) => {
    if (!canEdit) return;
    setPlans((prev) => prev.map((p) => (p.code === code ? updater(p) : p)));
  };

  const handlePublishPlanConfig = () => {
    if (!canEdit) return;
    if (changeReason.trim().length < 4) {
      showToast('أدخل سبب تعديل الباقات للسجل الإداري', 'Provide a reason for plan configuration update');
      return;
    }
    recordAdminAudit({
      actionType: 'UPDATE_PLANS_CONFIG',
      targetLabel: 'DEFAULT_PLANS',
      summaryAr: 'نشر تحديث فوري لأسعار وحدود الباقات بدون إعادة نشر الكود (FR-ADM-003)',
      summaryEn: 'Published live plan pricing & entitlement limits update without code deploy',
      reason: changeReason.trim(),
    });
    showToast('تم نشر إعدادات الباقات الجديدة فوراً على المنصة!', 'Live plan configuration deployed!');
  };

  const handleToggleFlag = (key: string, nextEnabled: boolean) => {
    if (!canEdit) return;
    setFeatureFlags((prev) =>
      prev.map((f) => (f.key === key ? { ...f, enabled: nextEnabled } : f)),
    );
    recordAdminAudit({
      actionType: 'TOGGLE_FEATURE_FLAG',
      targetLabel: key,
      summaryAr: `${nextEnabled ? 'تفعيل' : 'إيقاف'} علم الميزة (${key})`,
      summaryEn: `${nextEnabled ? 'Enabled' : 'Disabled'} feature flag (${key})`,
      reason: changeReason.trim() || 'Live feature flag toggle',
    });
    showToast(`تم تحديث حالة الميزة ${key}`, `Feature flag ${key} updated`);
  };

  const handleCreateFlag = () => {
    if (!canEdit || !newFlagKey.trim() || !newFlagNameAr.trim()) return;
    const cleanKey = newFlagKey.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    setFeatureFlags((prev) => [
      {
        key: cleanKey,
        nameAr: newFlagNameAr.trim(),
        nameEn: newFlagNameAr.trim(),
        descriptionAr: 'علم ميزة مضاف ديناميكياً من لوحة الإدارة',
        descriptionEn: 'Runtime feature flag created via Admin Console',
        enabled: true,
        rolloutPercent: 25,
        targetTiers: ['pro'],
      },
      ...prev,
    ]);
    recordAdminAudit({
      actionType: 'CREATE_FEATURE_FLAG',
      targetLabel: cleanKey,
      summaryAr: `إنشاء علم ميزة جديد (${cleanKey})`,
      summaryEn: `Created runtime feature flag (${cleanKey})`,
      reason: changeReason.trim() || 'Runtime rollout',
    });
    setNewFlagKey('');
    setNewFlagNameAr('');
    showToast('تم إنشاء علم الميزة بنجاح', 'Feature flag created');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white">
            {tr(
              'محرر الباقات وأعلام الميزات الفوري بدون نشر كود (FR-ADM-003)',
              'Live Plans & Feature Flags Configurator (FR-ADM-003)',
            )}
          </h2>
          <p className="text-xs text-slate-400">
            {tr(
              'تعديل أسعار الاشتراكات، حدود المنتجات والموظفين وواتساب، وإطلاق الميزات تدريجياً',
              'Modify SaaS pricing, product/staff/WhatsApp quotas & runtime feature flags with zero downtime',
            )}
          </p>
        </div>

        {!canEdit && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-950 text-amber-300 border border-amber-800 text-xs font-bold">
            <Lock size={14} />
            <span>
              {tr(`قراءة فقط لدور (${adminRole}) — يتطلب Super Admin`, `Read-only for ${adminRole} — Super Admin required`)}
            </span>
          </span>
        )}
      </div>

      {/* Audit Reason Bar */}
      <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-3">
        <input
          type="text"
          disabled={!canEdit}
          value={changeReason}
          onChange={(e) => setChangeReason(e.target.value)}
          placeholder={tr('سبب التحديث لتوثيقه في سجل المراجعة...', 'Audit reason for config mutation...')}
          className="flex-1 w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white disabled:opacity-50"
        />
        <button
          type="button"
          disabled={!canEdit}
          onClick={handlePublishPlanConfig}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-extrabold shrink-0"
        >
          <CheckCircle2 size={15} />
          <span>{tr('نشر تعديلات الباقات فوراً', 'Publish Plan Changes Live')}</span>
        </button>
      </div>

      {/* Live Plans Matrix Editor */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {plans.map((plan) => (
          <div
            key={plan.code}
            className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-700 pb-2">
              <div className="flex items-center gap-2">
                <Layers size={16} className="text-indigo-400" />
                <h3 className="font-extrabold text-sm text-white">
                  {locale === 'ar' ? plan.nameAr : plan.nameEn}
                </h3>
              </div>
              <span className="font-mono text-[10px] uppercase text-slate-400">{plan.code}</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  {tr('شهري (ج.م)', 'Monthly EGP')}
                </label>
                <input
                  type="number"
                  disabled={!canEdit || plan.code === 'free_trial'}
                  value={piastersToEgp(plan.monthlyPricePiasters)}
                  onChange={(e) => {
                    const m = egpToPiasters(Math.max(0, Number(e.target.value) || 0));
                    updatePlanField(plan.code, (p) => ({
                      ...p,
                      monthlyPricePiasters: m,
                      annualPricePiasters: m * 10,
                    }));
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  {tr('سنوي (١٠ شهور)', 'Annual EGP')}
                </label>
                <input
                  type="number"
                  disabled={!canEdit || plan.code === 'free_trial'}
                  value={piastersToEgp(plan.annualPricePiasters)}
                  onChange={(e) =>
                    updatePlanField(plan.code, (p) => ({
                      ...p,
                      annualPricePiasters: egpToPiasters(Math.max(0, Number(e.target.value) || 0)),
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold disabled:opacity-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  {tr('المنتجات', 'Products')}
                </label>
                <input
                  type="number"
                  disabled={!canEdit}
                  value={plan.limits.maxProducts}
                  onChange={(e) =>
                    updatePlanField(plan.code, (p) => ({
                      ...p,
                      limits: { ...p.limits, maxProducts: Math.max(1, Number(e.target.value) || 1) },
                    }))
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  {tr('الموظفون', 'Staff')}
                </label>
                <input
                  type="number"
                  disabled={!canEdit}
                  value={plan.limits.maxStaff}
                  onChange={(e) =>
                    updatePlanField(plan.code, (p) => ({
                      ...p,
                      limits: { ...p.limits, maxStaff: Math.max(1, Number(e.target.value) || 1) },
                    }))
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">WhatsApp</label>
                <input
                  type="number"
                  disabled={!canEdit}
                  value={plan.limits.whatsappIncludedQuota}
                  onChange={(e) =>
                    updatePlanField(plan.code, (p) => ({
                      ...p,
                      limits: {
                        ...p.limits,
                        whatsappIncludedQuota: Math.max(0, Number(e.target.value) || 0),
                      },
                    }))
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white disabled:opacity-50"
                />
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-700/70 text-xs">
              {(
                [
                  { k: 'customDomain', ar: 'دومين مخصص + SSL', en: 'Custom Domain' },
                  { k: 'onlinePayments', ar: 'الدفع الإلكتروني (بطاقات وميزة)', en: 'Online Payments (Cards/Meeza)' },
                  { k: 'whatsappAutomation', ar: 'أتمتة تأكيد COD واتساب', en: 'WhatsApp COD Automation' },
                  { k: 'advancedAnalytics', ar: 'تقارير الربحية المتقدمة', en: 'Advanced Analytics' },
                  { k: 'removeBranding', ar: 'إخفاء شعار متجري', en: 'Remove Platform Branding' },
                ] as const
              ).map((feat) => (
                <label key={feat.k} className="flex items-center justify-between text-slate-300">
                  <span>{locale === 'ar' ? feat.ar : feat.en}</span>
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={plan.features[feat.k]}
                    onChange={(e) =>
                      updatePlanField(plan.code, (p) => ({
                        ...p,
                        features: { ...p.features, [feat.k]: e.target.checked },
                      }))
                    }
                    className="rounded text-indigo-500"
                  />
                </label>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Platform Feature Flags Manager */}
      <section className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Flag size={18} className="text-emerald-400" />
            <h3 className="font-extrabold text-base text-white">
              {tr('أعلام الميزات الحية (Runtime Feature Flags)', 'Runtime Feature Flags & Gradual Rollout')}
            </h3>
          </div>

          {canEdit && (
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newFlagKey}
                onChange={(e) => setNewFlagKey(e.target.value)}
                placeholder="enable_new_feature"
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-white"
              />
              <input
                type="text"
                value={newFlagNameAr}
                onChange={(e) => setNewFlagNameAr(e.target.value)}
                placeholder={tr('وصف الميزة', 'Feature title')}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
              <button
                type="button"
                onClick={handleCreateFlag}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
              >
                <Plus size={14} />
                <span>{tr('إضافة علم', 'Add Flag')}</span>
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {featureFlags.map((flag) => (
            <div
              key={flag.key}
              className="p-4 rounded-xl bg-slate-900/80 border border-slate-700 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-sm text-white">
                    {locale === 'ar' ? flag.nameAr : flag.nameEn}
                  </p>
                  <p className="font-mono text-[11px] text-indigo-400">{flag.key}</p>
                </div>
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={flag.enabled}
                  onChange={(e) => handleToggleFlag(flag.key, e.target.checked)}
                  className="w-5 h-5 rounded text-emerald-500"
                />
              </div>

              <p className="text-xs text-slate-400">
                {locale === 'ar' ? flag.descriptionAr : flag.descriptionEn}
              </p>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-300 font-bold">
                  {tr('نسبة الإطلاق:', 'Rollout:')} {flag.rolloutPercent}%
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  disabled={!canEdit}
                  value={flag.rolloutPercent}
                  onChange={(e) =>
                    setFeatureFlags((prev) =>
                      prev.map((x) =>
                        x.key === flag.key
                          ? { ...x, rolloutPercent: Number(e.target.value) }
                          : x,
                      ),
                    )
                  }
                  className="w-36 accent-indigo-500"
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
