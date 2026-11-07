import { useMemo, useState } from 'react';
import {
  Ban,
  CalendarPlus,
  CheckCircle2,
  Coins,
  Layers,
  Lock,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { formatCairoDateTime } from '@matjary/i18n';
import { egpToPiasters, formatEgp } from '@matjary/money';
import { EGYPTIAN_GOVERNORATES, fuzzyArabicMatch, getGovernorateById } from '@matjary/eg-geo';
import type { PlanDefinition } from '@matjary/schemas';
import { adminApiClient } from '../services/adminApiClient';
import { useAdmin } from '../state/AdminContext';
import type { PlatformTenant } from '../state/adminTypes';

export function TenantsManagementTab() {
  const {
    connectionMode,
    refreshLiveSnapshot,
    locale,
    tr,
    tenants,
    setTenants,
    plans,
    permissions,
    adminRole,
    recordAdminAudit,
    showToast,
  } = useAdmin();

  const [searchQuery, setSearchQuery] = useState('');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [govFilter, setGovFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Tenant Detail Modal State (FR-ADM-002)
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [actionType, setActionType] = useState<
    'suspend_toggle' | 'extend_trial' | 'change_plan' | 'apply_credit'
  >('suspend_toggle');
  const [extendDays, setExtendDays] = useState<number>(7);
  const [newPlanCode, setNewPlanCode] = useState<PlanDefinition['code']>('growth');
  const [creditEgp, setCreditEgp] = useState<string>('200');
  const [mandatoryReason, setMandatoryReason] = useState<string>('');
  const [reasonError, setReasonError] = useState<string | null>(null);

  const filteredTenants = useMemo(() => {
    const q = searchQuery.trim();
    return tenants.filter((t) => {
      if (planFilter !== 'all' && t.planCode !== planFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (govFilter !== 'all' && t.governorateId !== govFilter) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        fuzzyArabicMatch(t.storeNameAr, q) ||
        fuzzyArabicMatch(t.storeNameEn, q) ||
        t.subdomain.includes(q.toLowerCase()) ||
        fuzzyArabicMatch(t.ownerName, q) ||
        t.ownerPhone.includes(q)
      );
    });
  }, [categoryFilter, govFilter, planFilter, searchQuery, statusFilter, tenants]);

  const activeTenant = useMemo(
    () => tenants.find((t) => t.id === selectedTenantId) ?? null,
    [selectedTenantId, tenants],
  );

  const openTenantModal = (tenant: PlatformTenant) => {
    setSelectedTenantId(tenant.id);
    setNewPlanCode(tenant.planCode);
    setMandatoryReason('');
    setReasonError(null);
    if (permissions.canSuspendOrModerate) {
      setActionType('suspend_toggle');
    } else if (permissions.canExtendTrialOrChangePlan) {
      setActionType('extend_trial');
    } else {
      setActionType('apply_credit');
    }
  };

  const isCurrentActionPermitted = useMemo(() => {
    if (actionType === 'suspend_toggle') return permissions.canSuspendOrModerate;
    if (actionType === 'extend_trial' || actionType === 'change_plan')
      return permissions.canExtendTrialOrChangePlan;
    if (actionType === 'apply_credit') return permissions.canCreditOrRefund;
    return false;
  }, [actionType, permissions]);

  const executeTenantAction = () => {
    if (!activeTenant) return;
    if (!isCurrentActionPermitted) {
      showToast(
        `دورك الحالي (${adminRole}) لا يملك صلاحية تنفيذ هذا الإجراء (FR-ADM-010)`,
        `Role (${adminRole}) is restricted from executing this action (FR-ADM-010)`,
      );
      return;
    }

    const cleanReason = mandatoryReason.trim();
    if (cleanReason.length < 5) {
      setReasonError(
        tr(
          'إلزامي: يجب كتابة سبب إداري واضح (٥ أحرف على الأقل) لتوثيقه في سجل المراجعة الدائم',
          'Mandatory: Provide a written administrative reason (min 5 chars) for the immutable Audit Log',
        ),
      );
      return;
    }
    setReasonError(null);

    if (actionType === 'suspend_toggle') {
      const suspending = activeTenant.status !== 'suspended';
      const nextStatus = suspending ? 'suspended' : 'active';
      if (connectionMode === 'live_api') {
        void (suspending
          ? adminApiClient.suspendTenant(activeTenant.id, cleanReason)
          : adminApiClient.reactivateTenant(activeTenant.id, cleanReason)
        ).then(() => refreshLiveSnapshot());
      }
      setTenants((prev) =>
        prev.map((t) =>
          t.id === activeTenant.id
            ? {
                ...t,
                status: nextStatus,
                suspensionReason: suspending ? cleanReason : undefined,
              }
            : t,
        ),
      );
      recordAdminAudit({
        actionType: suspending ? 'SUSPEND_TENANT' : 'REACTIVATE_TENANT',
        targetLabel: `${activeTenant.subdomain}.matjary.com`,
        summaryAr: suspending
          ? `إيقاف متجر (${activeTenant.storeNameAr}) مؤقتاً`
          : `إعادة تفعيل متجر (${activeTenant.storeNameAr})`,
        summaryEn: suspending
          ? `Suspended tenant store ${activeTenant.subdomain}.matjary.com`
          : `Reactivated tenant store ${activeTenant.subdomain}.matjary.com`,
        reason: cleanReason,
      });
      showToast(
        suspending ? 'تم إيقاف المتجر وتوثيق السبب في سجل المراجعة' : 'تمت إعادة تفعيل المتجر بنجاح',
        suspending ? 'Store suspended & logged to Audit Trail' : 'Store reactivated & logged',
      );
    } else if (actionType === 'extend_trial') {
      if (connectionMode === 'live_api') {
        void adminApiClient
          .extendTrial(activeTenant.id, extendDays, cleanReason)
          .then(() => refreshLiveSnapshot());
      }
      const baseDate = activeTenant.trialEndsAt ? new Date(activeTenant.trialEndsAt) : new Date();
      baseDate.setDate(baseDate.getDate() + extendDays);
      const newExpiry = baseDate.toISOString();
      setTenants((prev) =>
        prev.map((t) =>
          t.id === activeTenant.id
            ? { ...t, status: 'trial', trialEndsAt: newExpiry }
            : t,
        ),
      );
      recordAdminAudit({
        actionType: 'EXTEND_TRIAL',
        targetLabel: `${activeTenant.subdomain}.matjary.com`,
        summaryAr: `تمديد الفترة التجريبية لمتجر (${activeTenant.storeNameAr}) لمدة +${extendDays} أيام`,
        summaryEn: `Extended free trial for ${activeTenant.subdomain} by +${extendDays} days`,
        reason: cleanReason,
      });
      showToast(`تم تمديد التجربة المجانية +${extendDays} أيام`, `Trial extended by +${extendDays} days`);
    } else if (actionType === 'change_plan') {
      if (connectionMode === 'live_api') {
        void adminApiClient
          .changePlan(activeTenant.id, newPlanCode, cleanReason)
          .then(() => refreshLiveSnapshot());
      }
      const prevPlan = activeTenant.planCode;
      setTenants((prev) =>
        prev.map((t) =>
          t.id === activeTenant.id
            ? {
                ...t,
                planCode: newPlanCode,
                status: newPlanCode === 'free_trial' ? 'trial' : 'active',
              }
            : t,
        ),
      );
      recordAdminAudit({
        actionType: 'CHANGE_PLAN',
        targetLabel: `${activeTenant.subdomain}.matjary.com`,
        summaryAr: `تغيير باقة (${activeTenant.storeNameAr}) من ${prevPlan} إلى ${newPlanCode}`,
        summaryEn: `Changed plan for ${activeTenant.subdomain} from ${prevPlan} to ${newPlanCode}`,
        reason: cleanReason,
      });
      showToast(`تم تغيير باقة المتجر إلى ${newPlanCode}`, `Plan changed to ${newPlanCode}`);
    } else if (actionType === 'apply_credit') {
      const deltaPiasters = egpToPiasters(Math.max(1, Number(creditEgp) || 0));
      if (connectionMode === 'live_api') {
        void adminApiClient
          .applyCredits(activeTenant.id, deltaPiasters, cleanReason)
          .then(() => refreshLiveSnapshot());
      }
      setTenants((prev) =>
        prev.map((t) =>
          t.id === activeTenant.id
            ? { ...t, accountCreditPiasters: t.accountCreditPiasters + deltaPiasters }
            : t,
        ),
      );
      recordAdminAudit({
        actionType: 'APPLY_CREDIT',
        targetLabel: `${activeTenant.subdomain}.matjary.com`,
        summaryAr: `إضافة رصيد حساب بقيمة ${formatEgp(deltaPiasters, 'ar')} لمتجر (${activeTenant.storeNameAr})`,
        summaryEn: `Applied ${formatEgp(deltaPiasters, 'en')} account credit to ${activeTenant.subdomain}`,
        reason: cleanReason,
      });
      showToast('تمت إضافة الرصيد لحساب التاجر وتوثيق العملية', 'Account credit applied & logged');
    }

    setMandatoryReason('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-white">
          {tr('إدارة المتاجر المشتركة والإجراءات السيادية (FR-ADM-001, 002)', 'Tenants Directory & Governance Actions')}
        </h2>
        <p className="text-xs text-slate-400">
          {tr(
            'بحث وتصفية بالباقة والحالة والمحافظة والنشاط — كل إجراء إداري يتطلب سبباً مكتوباً إلزامياً',
            'Filter by plan, status, governorate & category — every action requires a mandatory written reason',
          )}
        </p>
      </div>

      {/* Search & 4 Filters Bar */}
      <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-4 space-y-3">
        <div className="relative">
          <Search size={16} className="absolute top-3 start-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr(
              'ابحث باسم المتجر، الرابط الفرعي، اسم المالك، أو رقم الموبايل...',
              'Search store name, subdomain, owner name or phone...',
            )}
            className="w-full ps-10 pe-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200"
          >
            <option value="all">{tr('كل الباقات', 'All Plans')}</option>
            {plans.map((p) => (
              <option key={p.code} value={p.code}>
                {locale === 'ar' ? p.nameAr : p.nameEn}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200"
          >
            <option value="all">{tr('كل الحالات', 'All Statuses')}</option>
            <option value="trial">Trial (تجريبي)</option>
            <option value="active">Active (نشط)</option>
            <option value="suspended">Suspended (موقوف)</option>
            <option value="closed">Closed (مغلق)</option>
          </select>

          <select
            value={govFilter}
            onChange={(e) => setGovFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200"
          >
            <option value="all">{tr('كل المحافظات (٢٧)', 'All 27 Governorates')}</option>
            {EGYPTIAN_GOVERNORATES.map((g) => (
              <option key={g.id} value={g.id}>
                {locale === 'ar' ? g.nameAr : g.nameEn}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200"
          >
            <option value="all">{tr('كل القطاعات', 'All Categories')}</option>
            <option value="fashion">Fashion (ملابس وأزياء)</option>
            <option value="grocery">Grocery (أغذية وبقالة)</option>
            <option value="beauty">Beauty (تجميل وعناية)</option>
            <option value="electronics">Electronics (إلكترونيات)</option>
            <option value="handmade">Handmade (يدوي وجلود)</option>
            <option value="other">Other</option>
          </select>
        </div>
      </div>

      {/* Tenants Table */}
      <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl overflow-hidden shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-slate-950/70 text-slate-400 text-xs border-b border-slate-700">
              <tr>
                <th className="p-3.5 text-start">{tr('المتجر والرابط', 'Store & Domain')}</th>
                <th className="p-3.5 text-start">{tr('المالك والمحافظة', 'Owner & Governorate')}</th>
                <th className="p-3.5 text-start">{tr('الباقة', 'Plan')}</th>
                <th className="p-3.5 text-start">{tr('الحالة', 'Status')}</th>
                <th className="p-3.5 text-start">{tr('مبيعات ٣٠ يوماً (GMV)', '30d GMV & Orders')}</th>
                <th className="p-3.5 text-end">{tr('إدارة', 'Manage')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/60">
              {filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <p className="font-bold text-sm text-slate-200">{tr('لا يوجد متاجر مسجلة حتى الآن', 'No registered stores yet')}</p>
                    <p className="text-xs text-slate-500 mt-1">{tr('ستظهر المتاجر هنا فور تسجيل التجار الجدد من صفحة التسجيل', 'New stores will appear here once registered')}</p>
                  </td>
                </tr>
              ) : (
                filteredTenants.map((t) => {
                const gov = getGovernorateById(t.governorateId);
                return (
                  <tr key={t.id} className="hover:bg-slate-700/30 transition">
                    <td className="p-3.5">
                      <p className="font-bold text-white">
                        {locale === 'ar' ? t.storeNameAr : t.storeNameEn}
                      </p>
                      <span className="text-xs font-mono text-indigo-400">
                        {t.subdomain}.matjary.com
                      </span>
                      <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 ms-2">
                        {t.category}
                      </span>
                    </td>
                    <td className="p-3.5 text-xs">
                      <p className="font-semibold text-slate-200">{t.ownerName}</p>
                      <p className="text-slate-400 font-mono">
                        {t.ownerPhone} • {gov ? (locale === 'ar' ? gov.nameAr : gov.nameEn) : ''}
                      </p>
                    </td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-indigo-950 text-indigo-300 border border-indigo-800">
                        {t.planCode}
                      </span>
                      {t.accountCreditPiasters > 0 && (
                        <span className="block text-[10px] text-emerald-400 mt-1">
                          Credit: {formatEgp(t.accountCreditPiasters, locale)}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${
                          t.status === 'active'
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            : t.status === 'trial'
                              ? 'bg-sky-950 text-sky-300 border border-sky-800'
                              : 'bg-rose-950 text-rose-400 border border-rose-800'
                        }`}
                      >
                        {t.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3.5 text-xs">
                      <p className="font-extrabold text-white">
                        {formatEgp(t.gmv30dPiasters, locale)}
                      </p>
                      <p className="text-slate-400">
                        {t.ordersCount30d} {tr('طلب', 'orders')} • {t.productsCount}{' '}
                        {tr('منتج', 'SKUs')}
                      </p>
                    </td>
                    <td className="p-3.5 text-end">
                      <button
                        type="button"
                        onClick={() => openTenantModal(t)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                      >
                        <Settings size={13} />
                        <span>{tr('إدارة المتجر', 'Actions')}</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
            </tbody>
          </table>
        </div>
      </div>

      {/* TENANT DETAIL & GOVERNANCE ACTIONS MODAL (FR-ADM-002) */}
      {activeTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 text-slate-100">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-white">
                  {locale === 'ar' ? activeTenant.storeNameAr : activeTenant.storeNameEn}
                </h3>
                <p className="text-xs font-mono text-indigo-400">
                  {activeTenant.subdomain}.matjary.com • {activeTenant.ownerEmail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTenantId(null)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X size={18} />
              </button>
            </div>

            {/* Telemetry Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-400 block">{tr('الحالة والباقة', 'Status / Plan')}</span>
                <span className="font-extrabold text-white uppercase">
                  {activeTenant.status} • {activeTenant.planCode}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-400 block">{tr('رصيد الحساب', 'Account Credit')}</span>
                <span className="font-extrabold text-emerald-400">
                  {formatEgp(activeTenant.accountCreditPiasters, locale)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-400 block">{tr('رسائل واتساب', 'WhatsApp Sent')}</span>
                <span className="font-extrabold text-white">{activeTenant.whatsappSentMonth}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-slate-400 block">{tr('انتهاء التجربة', 'Trial Ends')}</span>
                <span className="font-extrabold text-sky-300">
                  {activeTenant.trialEndsAt
                    ? formatCairoDateTime(activeTenant.trialEndsAt, locale)
                    : '—'}
                </span>
              </div>
            </div>

            {activeTenant.suspensionReason && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-xs text-rose-200">
                <strong>{tr('سبب الإيقاف المسجل:', 'Recorded Suspension Reason:')}</strong>{' '}
                {activeTenant.suspensionReason}
              </div>
            )}

            {/* 4 Administrative Actions Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setActionType('suspend_toggle')}
                className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 ${
                  actionType === 'suspend_toggle'
                    ? 'border-rose-500 bg-rose-950/60 text-white'
                    : 'border-slate-700 bg-slate-800/50 text-slate-300'
                }`}
              >
                {activeTenant.status === 'suspended' ? (
                  <CheckCircle2 size={16} className="text-emerald-400" />
                ) : (
                  <Ban size={16} className="text-rose-400" />
                )}
                <span>
                  {activeTenant.status === 'suspended'
                    ? tr('إعادة تفعيل المتجر', 'Reactivate Store')
                    : tr('إيقاف المتجر', 'Suspend Store')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActionType('extend_trial')}
                className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 ${
                  actionType === 'extend_trial'
                    ? 'border-sky-500 bg-sky-950/60 text-white'
                    : 'border-slate-700 bg-slate-800/50 text-slate-300'
                }`}
              >
                <CalendarPlus size={16} className="text-sky-400" />
                <span>{tr('تمديد التجربة', 'Extend Trial')}</span>
              </button>

              <button
                type="button"
                onClick={() => setActionType('change_plan')}
                className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 ${
                  actionType === 'change_plan'
                    ? 'border-indigo-500 bg-indigo-950/60 text-white'
                    : 'border-slate-700 bg-slate-800/50 text-slate-300'
                }`}
              >
                <Layers size={16} className="text-indigo-400" />
                <span>{tr('تغيير الباقة', 'Change Plan')}</span>
              </button>

              <button
                type="button"
                onClick={() => setActionType('apply_credit')}
                className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 ${
                  actionType === 'apply_credit'
                    ? 'border-emerald-500 bg-emerald-950/60 text-white'
                    : 'border-slate-700 bg-slate-800/50 text-slate-300'
                }`}
              >
                <Coins size={16} className="text-emerald-400" />
                <span>{tr('إضافة رصيد', 'Apply Credit')}</span>
              </button>
            </div>

            {/* Dynamic Action Inputs */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              {!isCurrentActionPermitted && (
                <div className="p-2.5 rounded-lg bg-amber-950/70 border border-amber-800 text-amber-300 text-xs flex items-center gap-2 font-bold">
                  <Lock size={14} />
                  <span>
                    {tr(
                      `مقيد بصلاحيات RBAC: دور (${adminRole}) لا يمكنه تنفيذ هذا الإجراء — بدّل الدور من الأعلى لاختباره`,
                      `RBAC Restricted: Role (${adminRole}) cannot execute this action`,
                    )}
                  </span>
                </div>
              )}

              {actionType === 'extend_trial' && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    {tr('عدد أيام التمديد الإضافية', 'Additional Trial Days')}
                  </label>
                  <select
                    value={extendDays}
                    onChange={(e) => setExtendDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                  >
                    <option value={7}>+7 {tr('أيام', 'Days')}</option>
                    <option value={14}>+14 {tr('يوماً', 'Days')}</option>
                    <option value={30}>+30 {tr('يوماً', 'Days')}</option>
                  </select>
                </div>
              )}

              {actionType === 'change_plan' && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    {tr('الباقة الجديدة', 'Target Subscription Plan')}
                  </label>
                  <select
                    value={newPlanCode}
                    onChange={(e) => setNewPlanCode(e.target.value as PlanDefinition['code'])}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                  >
                    {plans.map((p) => (
                      <option key={p.code} value={p.code}>
                        {locale === 'ar' ? p.nameAr : p.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {actionType === 'apply_credit' && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    {tr('قيمة الرصيد المضاف لحساب التاجر (ج.م)', 'Account Credit Amount (EGP)')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={creditEgp}
                    onChange={(e) => setCreditEgp(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                  />
                </div>
              )}

              {/* Mandatory Written Reason Input */}
              <div>
                <label className="block text-xs font-extrabold text-amber-300 mb-1">
                  {tr(
                    'السبب الإداري المكتوب (إلزامي للتوثيق في سجل المراجعة غير القابل للتعديل) *',
                    'Mandatory Written Administrative Reason (Appended to Immutable Audit Log) *',
                  )}
                </label>
                <textarea
                  rows={2}
                  value={mandatoryReason}
                  onChange={(e) => {
                    setMandatoryReason(e.target.value);
                    if (reasonError) setReasonError(null);
                  }}
                  placeholder={tr(
                    'اكتب رقم التذكرة أو المبرر الرسمي للإجراء...',
                    'Enter support ticket # or compliance justification...',
                  )}
                  className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
                {reasonError && (
                  <p className="text-xs font-bold text-rose-400 mt-1">{reasonError}</p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTenantId(null)}
                  className="px-4 py-2 rounded-xl border border-slate-700 text-xs font-bold text-slate-300"
                >
                  {tr('إغلاق', 'Close')}
                </button>
                <button
                  type="button"
                  disabled={!isCurrentActionPermitted}
                  onClick={executeTenantAction}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-extrabold"
                >
                  {tr('تنفيذ وتوثيق في سجل المراجعة', 'Execute & Append to Audit Log')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
