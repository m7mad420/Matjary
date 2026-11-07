import {
  Activity,
  CreditCard,
  Globe,
  History,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  Rocket,
  Settings2,
  Shield,
  ShieldAlert,
  Store,
} from 'lucide-react';
import { useAdmin } from '../state/AdminContext';
import type { AdminRole, AdminTabId } from '../state/adminTypes';

export function AdminHeader() {
  const {
    connectionMode,
    operatorEmail,
    signOutOperator,
    locale,
    setLocale,
    tr,
    adminRole,
    setAdminRole,
    permissions,
    activeTab,
    setActiveTab,
    moderationQueue,
    feedbackTickets,
    auditLog,
    setAuditModalOpen,
  } = useAdmin();

  const pendingModCount = moderationQueue.filter((m) => m.status === 'pending_review').length;

  const tabs: Array<{
    id: AdminTabId;
    ar: string;
    en: string;
    icon: typeof Activity;
    badge?: number;
  }> = [
    { id: 'metrics', ar: 'مؤشرات المنصة', en: 'Platform Metrics', icon: Activity },
    { id: 'tenants', ar: 'إدارة المتاجر', en: 'Tenants Management', icon: Store },
    { id: 'plans_flags', ar: 'الباقات والميزات', en: 'Plans & Feature Flags', icon: Layers },
    {
      id: 'moderation',
      ar: 'مراجعة المحتوى والمخالفات',
      en: 'Moderation Queue',
      icon: ShieldAlert,
      badge: pendingModCount > 0 ? pendingModCount : undefined,
    },
    { id: 'global_config', ar: 'الإعدادات المركزية', en: 'Global Config & KMS', icon: Settings2 },
    {
      id: 'payments_refunds',
      ar: 'مدفوعات الاشتراكات والاسترداد',
      en: 'Payments & Refunds',
      icon: CreditCard,
    },
    {
      id: 'beta_launch',
      ar: 'برنامج البيتا والإطلاق',
      en: 'Beta & Launch (M5/M6)',
      icon: Rocket,
      badge: feedbackTickets.filter((f) => f.status === 'new').length || undefined,
    },
  ];

  return (
    <header className="border-b border-slate-800 bg-slate-950 sticky top-0 z-30 no-print">
      {/* Top Security & RBAC Bar (FR-ADM-010) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-lg">
            <Shield size={22} />
          </div>
          <div>
            <h1 className="font-extrabold text-sm sm:text-base text-white">
              {tr('لوحة الإدارة المركزية — متجري (Platform Admin)', 'Matjary Platform Admin Console')}
            </h1>
            <p className="text-[11px] text-slate-400">
              {tr(
                'الإشراف السيادي على المتاجر والاشتراكات والامتثال (FR-ADM-001–011)',
                'Multi-Tenant SaaS Governance, Billing & Trust Operations',
              )}
            </p>
          </div>
        </div>

        {/* Security Posture Badges + Admin Role Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Live API vs Sandbox Badge */}
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-1 rounded-full border ${
              connectionMode === 'live_api'
                ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                : 'bg-amber-950 text-amber-300 border-amber-700'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                connectionMode === 'live_api' ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            {connectionMode === 'live_api' ? 'Live API Connected' : 'Local Dev Sandbox'}
          </span>

          {/* 2FA Verified Badge */}
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800">
            <KeyRound size={12} />
            2FA Verified ({operatorEmail})
          </span>

          {/* IP Allow-list Indicator */}
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-slate-900 text-indigo-300 border border-slate-700">
            <Lock size={11} />
            IP Guard Active
          </span>

          {/* Admin RBAC Role Selector (locked to server-issued role when connected to Live API) */}
          <div className="flex items-center gap-1.5 bg-slate-900 border border-indigo-500/40 rounded-xl px-2.5 py-1">
            <span className="text-[11px] text-slate-400 font-bold">
              {tr('الدور:', 'RBAC Role:')}
            </span>
            {connectionMode === 'live_api' ? (
              <span className="text-xs font-extrabold text-amber-300">{adminRole}</span>
            ) : (
              <select
                value={adminRole}
                onChange={(e) => setAdminRole(e.target.value as AdminRole)}
                className="bg-transparent text-xs font-extrabold text-amber-300 focus:outline-none cursor-pointer"
              >
                <option value="Super Admin" className="bg-slate-900 text-white">
                  Super Admin
                </option>
                <option value="Support" className="bg-slate-900 text-white">
                  Support
                </option>
                <option value="Finance" className="bg-slate-900 text-white">
                  Finance
                </option>
                <option value="Compliance" className="bg-slate-900 text-white">
                  Compliance
                </option>
              </select>
            )}
          </div>

          {/* Immutable Audit Log Button */}
          <button
            type="button"
            onClick={() => setAuditModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700"
          >
            <History size={14} className="text-indigo-400" />
            <span>
              {tr('سجل المراجعة', 'Audit Log')} ({auditLog.length})
            </span>
          </button>

          {/* Language Switcher */}
          <button
            type="button"
            onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700"
          >
            <Globe size={14} />
            <span>{locale === 'ar' ? 'English' : 'العربية'}</span>
          </button>

          {/* Operator Sign-Out */}
          <button
            type="button"
            onClick={signOutOperator}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-950/70 hover:bg-rose-900 text-rose-200 text-xs font-bold border border-rose-800 cursor-pointer"
          >
            <LogOut size={14} />
            <span>{tr('خروج', 'Lock')}</span>
          </button>
        </div>
      </div>

      {/* Active Role RBAC Scope Indicator Strip */}
      <div className="bg-slate-900/90 border-t border-slate-800/80 px-4 sm:px-6 py-1.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
          <span className="font-bold text-slate-300">
            {tr(`صلاحيات الدور الحالي (${adminRole}):`, `Active RBAC Permissions (${adminRole}):`)}
          </span>
          <span className={permissions.canExtendTrialOrChangePlan ? 'text-emerald-400' : 'text-slate-600 line-through'}>
            {tr('تمديد التجربة / تغيير الباقة', 'Extend Trial / Change Plan')}
          </span>
          <span>•</span>
          <span className={permissions.canSuspendOrModerate ? 'text-emerald-400' : 'text-slate-600 line-through'}>
            {tr('إيقاف المتاجر ومراجعة المحتوى', 'Suspend & Content Takedown')}
          </span>
          <span>•</span>
          <span className={permissions.canCreditOrRefund ? 'text-emerald-400' : 'text-slate-600 line-through'}>
            {tr('إضافة رصيد واسترداد الاشتراكات', 'Account Credit & Refunds')}
          </span>
          <span>•</span>
          <span className={permissions.canEditGlobalPlansAndFlags ? 'text-emerald-400' : 'text-slate-600 line-through'}>
            {tr('تسعير الباقات و Feature Flags', 'Edit Global Plans & Flags')}
          </span>
        </div>
      </div>

      {/* Multi-Tab Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex overflow-x-auto gap-1 pt-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 border-b-2 text-xs font-extrabold whitespace-nowrap transition ${
                active
                  ? 'border-indigo-500 text-white bg-slate-900/70 rounded-t-xl'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon size={15} className={active ? 'text-indigo-400' : 'text-slate-500'} />
              <span>{locale === 'ar' ? tab.ar : tab.en}</span>
              {tab.badge !== undefined && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px]">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
}
