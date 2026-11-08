import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  FileWarning,
  Lock,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { formatCairoDateTime } from '@matjary/i18n';
import { useAdmin } from '../state/AdminContext';
import type { ModerationQueueItem } from '../state/adminTypes';

export function ModerationQueueTab() {
  const {
    locale,
    tr,
    moderationQueue,
    setModerationQueue,
    setTenants,
    permissions,
    adminRole,
    recordAdminAudit,
    showToast,
  } = useAdmin();

  const [statusFilter, setStatusFilter] = useState<
    'all' | 'pending_review' | 'approved' | 'taken_down'
  >('all');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [decisionReason, setDecisionReason] = useState<string>('');
  const [reasonError, setReasonError] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      all: moderationQueue.length,
      pending_review: moderationQueue.filter((m) => m.status === 'pending_review').length,
      approved: moderationQueue.filter((m) => m.status === 'approved').length,
      taken_down: moderationQueue.filter((m) => m.status === 'taken_down').length,
    };
  }, [moderationQueue]);

  const filteredItems = useMemo(() => {
    if (statusFilter === 'all') return moderationQueue;
    return moderationQueue.filter((m) => m.status === statusFilter);
  }, [moderationQueue, statusFilter]);

  const activeItem = useMemo(
    () => moderationQueue.find((m) => m.id === selectedItemId) ?? null,
    [moderationQueue, selectedItemId],
  );

  const openReviewModal = (item: ModerationQueueItem) => {
    setSelectedItemId(item.id);
    setDecisionReason('');
    setReasonError(null);
  };

  const handleDecision = (decision: 'approve' | 'takedown_suspend') => {
    if (!activeItem) return;

    if (!permissions.canSuspendOrModerate) {
      showToast(
        `مقيد بصلاحيات RBAC: دور (${adminRole}) لا يملك صلاحية الفصل في مخالفات المحتوى (FR-ADM-010)`,
        `RBAC Restricted: Role (${adminRole}) cannot execute content moderation decisions (FR-ADM-010)`,
      );
      return;
    }

    const cleanReason = decisionReason.trim();
    if (cleanReason.length < 5) {
      setReasonError(
        tr(
          'إلزامي: يجب كتابة حيثيات القرار (٥ أحرف على الأقل) لتوثيقها في سجل المراجعة الإداري',
          'Mandatory: Provide a written compliance justification (min 5 chars) for the Audit Log',
        ),
      );
      return;
    }
    setReasonError(null);

    if (decision === 'approve') {
      setModerationQueue((prev) =>
        prev.map((m) =>
          m.id === activeItem.id
            ? { ...m, status: 'approved', resolutionReason: cleanReason }
            : m,
        ),
      );
      recordAdminAudit({
        actionType: 'MODERATION_APPROVE',
        targetLabel: `${activeItem.subdomain}.matjary.com (${activeItem.id})`,
        summaryAr: `اعتماد المحتوى المبلّغ عنه وإغلاق البلاغ لمتجر (${activeItem.storeNameAr})`,
        summaryEn: `Approved flagged ${activeItem.flaggedEntityType} on ${activeItem.subdomain}.matjary.com`,
        reason: cleanReason,
      });
      showToast(
        'تم اعتماد المحتوى وإغلاق البلاغ مع التوثيق في سجل المراجعة',
        'Flagged item approved & recorded in Audit Log',
      );
    } else {
      setModerationQueue((prev) =>
        prev.map((m) =>
          m.id === activeItem.id
            ? { ...m, status: 'taken_down', resolutionReason: cleanReason }
            : m,
        ),
      );
      setTenants((prev) =>
        prev.map((t) =>
          t.id === activeItem.tenantId
            ? {
                ...t,
                status: 'suspended',
                suspensionReason: cleanReason,
              }
            : t,
        ),
      );
      recordAdminAudit({
        actionType: 'TAKEDOWN_AND_SUSPEND',
        targetLabel: `${activeItem.subdomain}.matjary.com (${activeItem.id})`,
        summaryAr: `حذف المحتوى المخالف وإيقاف متجر (${activeItem.storeNameAr}) لمخالفة سياسة الاستخدام المقبول`,
        summaryEn: `Took down violating ${activeItem.flaggedEntityType} & suspended store ${activeItem.subdomain}.matjary.com`,
        reason: cleanReason,
      });
      showToast(
        'تم حذف المحتوى المخالف وإيقاف المتجر فوراً وتوثيق القرار',
        'Content taken down & tenant store suspended immediately',
      );
    }

    setSelectedItemId(null);
    setDecisionReason('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white">
            {tr(
              'طابور مراجعة المحتوى ومخالفات سياسة الاستخدام المقبول (FR-ADM-006)',
              'Content Moderation & Acceptable Use Policy Takedown Queue (FR-ADM-006)',
            )}
          </h2>
          <p className="text-xs text-slate-400">
            {tr(
              'فحص المتاجر والمنتجات المبلّغ عنها من بوابات الدفع أو الفحص التلقائي أو بلاغات المشترين',
              'Review flagged stores & products against Egyptian Law 181/2018 & PSP Acceptable Use Policy',
            )}
          </p>
        </div>

        {!permissions.canSuspendOrModerate && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-950/80 border border-amber-800 text-amber-300 text-xs font-bold">
            <Lock size={13} />
            <span>
              {tr(
                `وضع القراءة فقط لدور (${adminRole}) — يتطلب Compliance أو Super Admin`,
                `Read-only for (${adminRole}) — requires Compliance or Super Admin`,
              )}
            </span>
          </div>
        )}
      </div>

      {/* Acceptable Use Policy Reference Banner */}
      <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-950 border border-rose-800 text-rose-400 flex items-center justify-center shrink-0">
            <ShieldAlert size={18} />
          </div>
          <div className="text-xs space-y-0.5">
            <p className="font-extrabold text-white">
              {tr(
                'معايير الامتثال الإلزامية (لوائح البنك المركزي وقانون حماية المستهلك ١٨١/٢٠١٨)',
                'Mandatory AUP Enforcement Standards (Central Bank Regulations & Consumer Protection Law 181/2018)',
              )}
            </p>
            <p className="text-slate-400">
              {tr(
                'يُحظر بيع السلع المقلدة للعلامات المسجلة، الأدوية البشرية بدون ترخيص هيئة الدواء، أو المنتجات المحظورة قانوناً. كل قرار يُسجل في سجل المراجعة غير القابل للتعديل.',
                'Counterfeit branded goods, unlicensed pharmaceuticals, and regulated contraband require immediate takedown & tenant suspension.',
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            {
              id: 'all',
              ar: `الكل (${counts.all})`,
              en: `All (${counts.all})`,
            },
            {
              id: 'pending_review',
              ar: `قيد المراجعة (${counts.pending_review})`,
              en: `Pending Review (${counts.pending_review})`,
            },
            {
              id: 'approved',
              ar: `تم الاعتماد (${counts.approved})`,
              en: `Approved (${counts.approved})`,
            },
            {
              id: 'taken_down',
              ar: `تم الحذف والإيقاف (${counts.taken_down})`,
              en: `Taken Down & Suspended (${counts.taken_down})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition ${
              statusFilter === tab.id
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {locale === 'ar' ? tab.ar : tab.en}
          </button>
        ))}
      </div>

      {/* Moderation Queue Cards */}
      <div className="grid grid-cols-1 gap-4">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow"
          >
            <div className="space-y-2.5 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase border ${
                    item.severity === 'high'
                      ? 'bg-rose-950 text-rose-300 border-rose-800'
                      : 'bg-amber-950 text-amber-300 border-amber-800'
                  }`}
                >
                  {item.severity === 'high'
                    ? tr('خطورة عالية (High)', 'High Severity')
                    : tr('خطورة متوسطة (Medium)', 'Medium Severity')}
                </span>

                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-900 text-indigo-300 border border-slate-700">
                  {item.reporterSource}
                </span>

                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-slate-950 text-slate-400">
                  {item.flaggedEntityType.toUpperCase()} • {item.id}
                </span>

                <span className="text-xs text-slate-400">
                  {formatCairoDateTime(item.reportedAt, locale)}
                </span>
              </div>

              <div>
                <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                  <FileWarning size={16} className="text-amber-400 shrink-0" />
                  <span>{locale === 'ar' ? item.flaggedTitleAr : item.flaggedTitleEn}</span>
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {tr('المتجر:', 'Store:')}{' '}
                  <strong className="text-white">{item.storeNameAr}</strong>{' '}
                  <span className="font-mono text-indigo-400">
                    ({item.subdomain}.matjary.com)
                  </span>
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-rose-200 flex items-start gap-2">
                <AlertTriangle size={15} className="text-rose-400 shrink-0 mt-0.5" />
                <span>{locale === 'ar' ? item.policyClauseAr : item.policyClauseEn}</span>
              </div>

              {item.resolutionReason && (
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-emerald-300">
                  <strong>{tr('قرار المراجعة المسجل:', 'Recorded Resolution:')}</strong> "
                  {item.resolutionReason}"
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between gap-2.5 shrink-0">
              <span
                className={`px-3 py-1 rounded-full text-xs font-extrabold text-center border ${
                  item.status === 'pending_review'
                    ? 'bg-amber-950 text-amber-300 border-amber-800'
                    : item.status === 'approved'
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                      : 'bg-rose-950 text-rose-300 border-rose-800'
                }`}
              >
                {item.status === 'pending_review'
                  ? tr('بانتظار القرار', 'Pending Review')
                  : item.status === 'approved'
                    ? tr('معتمد (لا مخالفة)', 'Approved (Cleared)')
                    : tr('محذوف ومتجر موقوف', 'Taken Down & Suspended')}
              </span>

              <button
                type="button"
                onClick={() => openReviewModal(item)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold"
              >
                {item.status === 'pending_review'
                  ? tr('فحص واتخاذ قرار', 'Review & Take Action')
                  : tr('تحديث القرار الإداري', 'Re-evaluate Decision')}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* MODERATION DECISION MODAL */}
      {activeItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 text-slate-100">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-white">
                  {tr(
                    'قرار مراجعة المحتوى والامتثال (FR-ADM-006)',
                    'Acceptable Use Policy Review Decision (FR-ADM-006)',
                  )}
                </h3>
                <p className="text-xs font-mono text-indigo-400">
                  {activeItem.subdomain}.matjary.com • {activeItem.reporterSource}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItemId(null)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs">
              <p className="font-extrabold text-white text-sm">
                {locale === 'ar' ? activeItem.flaggedTitleAr : activeItem.flaggedTitleEn}
              </p>
              <p className="text-rose-300">
                {locale === 'ar' ? activeItem.policyClauseAr : activeItem.policyClauseEn}
              </p>
            </div>

            {!permissions.canSuspendOrModerate && (
              <div className="p-3 rounded-xl bg-amber-950/70 border border-amber-800 text-amber-300 text-xs flex items-center gap-2 font-bold">
                <Lock size={14} />
                <span>
                  {tr(
                    `مقيد بصلاحيات RBAC: دور (${adminRole}) لا يملك صلاحية تنفيذ قرارات الامتثال. اختر Compliance أو Super Admin.`,
                    `RBAC Restricted: Role (${adminRole}) cannot execute moderation decisions. Switch to Compliance or Super Admin.`,
                  )}
                </span>
              </div>
            )}

            <div>
              <label className="block text-xs font-extrabold text-amber-300 mb-1">
                {tr(
                  'حيثيات القرار الإداري المكتوب (إلزامي لسجل المراجعة الدائم) *',
                  'Mandatory Written Compliance Justification (Appended to Audit Log) *',
                )}
              </label>
              <textarea
                rows={3}
                value={decisionReason}
                onChange={(e) => {
                  setDecisionReason(e.target.value);
                  if (reasonError) setReasonError(null);
                }}
                placeholder={tr(
                  'مثال: المنتج مستحضر تجميلي مصرح به من هيئة الدواء رقم ... / أو تأكيد مخالفة تقليد علامة تجارية مسجلة...',
                  'e.g. Verified EDA cosmetic notification #... OR Confirmed counterfeit trademark infringement...',
                )}
                className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
              {reasonError && (
                <p className="text-xs font-bold text-rose-400 mt-1">{reasonError}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                disabled={!permissions.canSuspendOrModerate}
                onClick={() => handleDecision('approve')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-extrabold"
              >
                <ShieldCheck size={15} />
                <span>{tr('اعتماد المحتوى (إغلاق البلاغ)', 'Approve & Clear Flag')}</span>
              </button>

              <button
                type="button"
                disabled={!permissions.canSuspendOrModerate}
                onClick={() => handleDecision('takedown_suspend')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-extrabold"
              >
                <Ban size={15} />
                <span>{tr('حذف المحتوى وإيقاف المتجر فوراً', 'Takedown & Suspend Store')}</span>
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span className="flex items-center gap-1">
                <CheckCircle2 size={12} className="text-indigo-400" />
                {tr(
                  'يُرسل إشعار تلقائي للتاجر بسبب القرار وحق التظلم',
                  'Automatically notifies merchant with appeal instructions',
                )}
              </span>
              <button
                type="button"
                onClick={() => setSelectedItemId(null)}
                className="text-slate-300 hover:text-white font-bold"
              >
                {tr('إلغاء', 'Cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
