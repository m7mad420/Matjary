import { CheckCircle2 } from 'lucide-react';
import { AdminProvider, useAdmin } from './state/AdminContext';
import { AdminHeader } from './components/AdminHeader';
import { AdminAuditLogModal } from './views/AdminAuditLogModal';
import { AdminLoginGate } from './views/AdminLoginGate';
import { MetricsOverviewTab } from './views/MetricsOverviewTab';
import { TenantsManagementTab } from './views/TenantsManagementTab';
import { PlansAndFlagsTab } from './views/PlansAndFlagsTab';
import { ModerationQueueTab } from './views/ModerationQueueTab';
import { GlobalConfigTab } from './views/GlobalConfigTab';
import { SubscriptionPaymentsTab } from './views/SubscriptionPaymentsTab';
import { BetaLaunchTab } from './views/BetaLaunchTab';

function AdminConsoleWorkspace() {
  const { isAuthenticated, activeTab, toast, tr } = useAdmin();

  if (!isAuthenticated) {
    return <AdminLoginGate />;
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      <AdminHeader />

      {/* Toast Notification Banner */}
      {toast && (
        <div className="fixed bottom-5 end-5 z-50 max-w-md bg-emerald-950 border border-emerald-700 text-emerald-200 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-extrabold no-print">
          <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6">
        {activeTab === 'metrics' && <MetricsOverviewTab />}
        {activeTab === 'tenants' && <TenantsManagementTab />}
        {activeTab === 'plans_flags' && <PlansAndFlagsTab />}
        {activeTab === 'moderation' && <ModerationQueueTab />}
        {activeTab === 'global_config' && <GlobalConfigTab />}
        {activeTab === 'payments_refunds' && <SubscriptionPaymentsTab />}
        {activeTab === 'beta_launch' && <BetaLaunchTab />}
      </main>

      <footer className="border-t border-slate-800 bg-slate-950/80 py-3 px-4 sm:px-6 text-[11px] text-slate-500 no-print">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>
            {tr(
              'منصة متجري — لوحة الإدارة المركزية المؤمّنة (2FA + IP Allow-list + RBAC + Immutable Audit Log)',
              'Matjary Platform Admin Console — Secured via TOTP 2FA, IP Allow-list, RBAC & Append-Only Audit Log',
            )}
          </span>
          <span className="font-mono">Africa/Cairo (EET) • VAT Reg 714-892-305</span>
        </div>
      </footer>

      <AdminAuditLogModal />
    </div>
  );
}

export default function App() {
  return (
    <AdminProvider>
      <AdminConsoleWorkspace />
    </AdminProvider>
  );
}
