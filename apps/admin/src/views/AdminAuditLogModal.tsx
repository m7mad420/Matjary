import { History, Lock, X } from 'lucide-react';
import { formatCairoDateTime } from '@matjary/i18n';
import { useAdmin } from '../state/AdminContext';

export function AdminAuditLogModal() {
  const { locale, tr, auditLog, auditModalOpen, setAuditModalOpen } = useAdmin();

  if (!auditModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 overflow-y-auto no-print">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-4xl w-full max-h-[88vh] overflow-y-auto p-6 shadow-2xl space-y-4 text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <History size={20} className="text-indigo-400" />
            <div>
              <h3 className="font-extrabold text-base">
                {tr(
                  'سجل المراجعة الإداري المركزي غير القابل للتعديل (Immutable Admin Audit Log)',
                  'Immutable Platform Admin Audit Log',
                )}
              </h3>
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <Lock size={11} />
                <span>
                  {tr(
                    'جميع الإجراءات الإدارية موثقة بالدور وعنوان IP والسبب الإلزامي المكتوب',
                    'Append-only ledger recording Admin Role, IP, Cairo Timestamp & Mandatory Written Reason',
                  )}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAuditModalOpen(false)}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-400"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3 text-start">{tr('التوقيت (القاهرة)', 'Cairo Timestamp')}</th>
                <th className="p-3 text-start">{tr('المسؤول والدور', 'Admin & Role')}</th>
                <th className="p-3 text-start">{tr('نوع الإجراء والهدف', 'Action & Target')}</th>
                <th className="p-3 text-start">{tr('التفاصيل', 'Summary')}</th>
                <th className="p-3 text-start">{tr('السبب المكتوب الإلزامي', 'Written Reason')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {auditLog.map((item) => (
                <tr key={item.id} className="hover:bg-slate-800/40">
                  <td className="p-3 text-slate-400 whitespace-nowrap">
                    {formatCairoDateTime(item.timestamp, locale)}
                    <span className="block font-mono text-[10px] text-slate-500">
                      IP: {item.ipAddress}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className="font-bold text-amber-300">{item.adminRole}</span>
                    <span className="block text-[11px] font-mono text-slate-400">
                      {item.adminEmail}
                    </span>
                  </td>
                  <td className="p-3 font-mono">
                    <span className="px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800 font-bold">
                      {item.actionType}
                    </span>
                    <span className="block text-slate-300 mt-1">{item.targetLabel}</span>
                  </td>
                  <td className="p-3 text-slate-200 font-semibold">
                    {locale === 'ar' ? item.summaryAr : item.summaryEn}
                  </td>
                  <td className="p-3 text-emerald-300 font-medium">"{item.reason}"</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
