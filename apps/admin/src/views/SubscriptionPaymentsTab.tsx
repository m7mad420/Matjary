import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Download,
  FileText,
  Lock,
  Printer,
  RotateCcw,
  Search,
  Send,
  X,
} from 'lucide-react';
import { formatCairoDateTime } from '@matjary/i18n';
import {
  calculateVatPiasters,
  egpToPiasters,
  formatEgp,
  piastersToEgp,
} from '@matjary/money';
import { fuzzyArabicMatch } from '@matjary/eg-geo';
import { useAdmin } from '../state/AdminContext';
import type { SubscriptionLedgerEntry } from '../state/adminTypes';

export function SubscriptionPaymentsTab() {
  const {
    locale,
    tr,
    subscriptionLedger,
    setSubscriptionLedger,
    permissions,
    adminRole,
    recordAdminAudit,
    showToast,
  } = useAdmin();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'paid' | 'failed_grace' | 'refunded'
  >('all');

  // Manual Refund Modal State
  const [refundTargetId, setRefundTargetId] = useState<string | null>(null);
  const [refundAmountEgp, setRefundAmountEgp] = useState<string>('');
  const [refundReason, setRefundReason] = useState<string>('');
  const [refundError, setRefundError] = useState<string | null>(null);

  // Printable 14% VAT Invoice Modal State
  const [invoiceTargetId, setInvoiceTargetId] = useState<string | null>(null);

  const graceEntries = useMemo(
    () => subscriptionLedger.filter((e) => e.status === 'failed_grace'),
    [subscriptionLedger],
  );

  const ledgerStats = useMemo(() => {
    let grossCollected = 0;
    let vatCollected = 0;
    let totalRefunded = 0;

    for (const item of subscriptionLedger) {
      if (item.status === 'paid') {
        grossCollected += item.grossPiasters;
        vatCollected += item.vatPiasters;
      } else if (item.status === 'refunded') {
        const refunded = item.refundedPiasters ?? item.grossPiasters;
        totalRefunded += refunded;
        const retained = Math.max(0, item.grossPiasters - refunded);
        grossCollected += retained;
        vatCollected += calculateVatPiasters(retained, 14, true).vatPiasters;
      }
    }

    return {
      grossCollected,
      vatCollected,
      totalRefunded,
      graceCount: graceEntries.length,
    };
  }, [graceEntries.length, subscriptionLedger]);

  const filteredLedger = useMemo(() => {
    const q = searchQuery.trim();
    return subscriptionLedger.filter((entry) => {
      if (statusFilter !== 'all' && entry.status !== statusFilter) return false;
      if (!q) return true;
      return (
        entry.invoiceNumber.toLowerCase().includes(q.toLowerCase()) ||
        entry.paymobTxnId.toLowerCase().includes(q.toLowerCase()) ||
        entry.subdomain.toLowerCase().includes(q.toLowerCase()) ||
        fuzzyArabicMatch(entry.storeNameAr, q)
      );
    });
  }, [searchQuery, statusFilter, subscriptionLedger]);

  const refundTarget = useMemo(
    () => subscriptionLedger.find((e) => e.id === refundTargetId) ?? null,
    [refundTargetId, subscriptionLedger],
  );

  const invoiceTarget = useMemo(
    () => subscriptionLedger.find((e) => e.id === invoiceTargetId) ?? null,
    [invoiceTargetId, subscriptionLedger],
  );

  const openRefundModal = (entry: SubscriptionLedgerEntry) => {
    setRefundTargetId(entry.id);
    setRefundAmountEgp(String(piastersToEgp(entry.grossPiasters)));
    setRefundReason('');
    setRefundError(null);
  };

  const executeManualRefund = () => {
    if (!refundTarget) return;

    if (!permissions.canCreditOrRefund) {
      showToast(
        `مقيد بصلاحيات RBAC: دور (${adminRole}) لا يملك صلاحية استرداد مدفوعات الاشتراكات (FR-ADM-010)`,
        `RBAC Restricted: Role (${adminRole}) cannot issue subscription refunds (FR-ADM-010)`,
      );
      return;
    }

    const parsedEgp = Number(refundAmountEgp);
    if (!Number.isFinite(parsedEgp) || parsedEgp <= 0) {
      setRefundError(
        tr('أدخل مبلغ استرداد صحيح أكبر من صفر', 'Enter a valid refund amount greater than 0'),
      );
      return;
    }

    const requestedPiasters = egpToPiasters(parsedEgp);
    if (requestedPiasters > refundTarget.grossPiasters) {
      setRefundError(
        tr(
          'لا يمكن أن يتجاوز مبلغ الاسترداد إجمالي الفاتورة المدفوعة',
          'Refund amount cannot exceed original gross invoice total',
        ),
      );
      return;
    }

    const cleanReason = refundReason.trim();
    if (cleanReason.length < 5) {
      setRefundError(
        tr(
          'إلزامي: يجب كتابة سبب الاسترداد المالي (٥ أحرف على الأقل) لسجل المراجعة الدائم',
          'Mandatory: Provide a written financial refund reason (min 5 chars) for the Audit Log',
        ),
      );
      return;
    }

    setSubscriptionLedger((prev) =>
      prev.map((item) =>
        item.id === refundTarget.id
          ? {
              ...item,
              status: 'refunded',
              refundedPiasters: requestedPiasters,
              refundReason: cleanReason,
            }
          : item,
      ),
    );

    recordAdminAudit({
      actionType: 'SUBSCRIPTION_REFUND',
      targetLabel: `${refundTarget.invoiceNumber} (${refundTarget.subdomain}.matjary.com)`,
      summaryAr: `استرداد يدوي بقيمة ${formatEgp(requestedPiasters, 'ar')} للفاتورة ${refundTarget.invoiceNumber} عبر Paymob`,
      summaryEn: `Issued manual Paymob refund of ${formatEgp(requestedPiasters, 'en')} on invoice ${refundTarget.invoiceNumber}`,
      reason: cleanReason,
    });

    showToast(
      `تم تنفيذ استرداد ${formatEgp(requestedPiasters, 'ar')} وتوثيقه في سجل المراجعة`,
      `Refund of ${formatEgp(requestedPiasters, 'en')} processed & logged`,
    );
    setRefundTargetId(null);
  };

  const triggerDunningReminder = (entry: SubscriptionLedgerEntry) => {
    recordAdminAudit({
      actionType: 'DUNNING_RETRY_NOTICE',
      targetLabel: `${entry.subdomain}.matjary.com (${entry.invoiceNumber})`,
      summaryAr: `إرسال رابط تجديد الدفع العاجل للتاجر (${entry.storeNameAr}) خلال مهلة السماح (${entry.graceDaysRemaining ?? 5} أيام متبقية)`,
      summaryEn: `Sent Paymob renewal dunning link to ${entry.subdomain} (${entry.graceDaysRemaining ?? 5} grace days left)`,
      reason: 'تذكير يدوي من فريق تحصيل الاشتراكات قبل انتهاء مهلة السماح (٧ أيام)',
    });
    showToast(
      `تم إرسال رابط إعادة الدفع الفوري لمتجر ${entry.storeNameAr} عبر البريد وواتساب`,
      `Sent instant Paymob retry link to ${entry.subdomain}.matjary.com`,
    );
  };

  const downloadVatInvoiceFile = (entry: SubscriptionLedgerEntry) => {
    const vatCalc = calculateVatPiasters(entry.grossPiasters, 14, true);
    const content = [
      'MATJARY PLATFORM SAE — EGYPTIAN 14% VAT TAX INVOICE',
      '====================================================',
      `Invoice Number : ${entry.invoiceNumber}`,
      'Tax Reg. No.   : 714-892-305 (Egyptian Tax Authority)',
      `Issue Date     : ${formatCairoDateTime(entry.createdAt, 'en')} (Africa/Cairo)`,
      `Merchant Store : ${entry.storeNameAr} (${entry.subdomain}.matjary.com)`,
      `Plan & Cycle   : ${entry.planCode.toUpperCase()} (${entry.billingCycle})`,
      `Payment Method : ${entry.paymentMethod} (${entry.paymobTxnId})`,
      '----------------------------------------------------',
      `Net Subtotal   : ${formatEgp(vatCalc.netAmountPiasters, 'en')}`,
      `VAT (14%)      : ${formatEgp(vatCalc.vatPiasters, 'en')}`,
      `Gross Total    : ${formatEgp(vatCalc.grossAmountPiasters, 'en')}`,
      `Status         : ${entry.status.toUpperCase()}`,
      entry.refundedPiasters
        ? `Refunded       : ${formatEgp(entry.refundedPiasters, 'en')} (${entry.refundReason ?? ''})`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${entry.invoiceNumber}-VAT.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
    showToast(
      `تم تنزيل الفاتورة الضريبية ${entry.invoiceNumber}`,
      `Downloaded VAT Tax Invoice ${entry.invoiceNumber}`,
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white">
            {tr(
              'سجل مدفوعات الاشتراكات، مهلة السماح والاسترداد المالي (FR-ADM-011)',
              'Subscription Payments Ledger, 7-Day Grace Tracker & Manual Refunds (FR-ADM-011)',
            )}
          </h2>
          <p className="text-xs text-slate-400">
            {tr(
              'متابعة تحصيلات Paymob، الحسابات المتعثرة خلال مهلة ٧ أيام، الاسترداد اليدوي الموثق، وفواتير ضريبة القيمة المضافة ١٤٪',
              'Track Paymob subscription collections, failed-payment 7-day grace accounts, RBAC refunds & 14% VAT invoices',
            )}
          </p>
        </div>

        {!permissions.canCreditOrRefund && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-950/80 border border-amber-800 text-amber-300 text-xs font-bold">
            <Lock size={13} />
            <span>
              {tr(
                `الاسترداد المالي متاح فقط لـ Finance أو Super Admin (الدور الحالي: ${adminRole})`,
                `Refund actions restricted to Finance or Super Admin (Current: ${adminRole})`,
              )}
            </span>
          </div>
        )}
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-4">
          <span className="text-xs text-slate-400 block">
            {tr('صافي الاشتراكات المحصلة (شامل الضريبة)', 'Net Collected Gross Revenue')}
          </span>
          <span className="text-xl font-extrabold text-emerald-400 mt-1 block">
            {formatEgp(ledgerStats.grossCollected, locale)}
          </span>
        </div>

        <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-4">
          <span className="text-xs text-slate-400 block">
            {tr('ضريبة القيمة المضافة المحصلة (١٤٪ VAT)', '14% Egyptian VAT Portion')}
          </span>
          <span className="text-xl font-extrabold text-indigo-300 mt-1 block">
            {formatEgp(ledgerStats.vatCollected, locale)}
          </span>
        </div>

        <div className="bg-slate-800/70 border border-amber-700/60 rounded-2xl p-4">
          <span className="text-xs text-amber-300 block font-bold">
            {tr('متاجر في مهلة السماح (٧ أيام)', 'Failed Payments in 7-Day Grace')}
          </span>
          <span className="text-xl font-extrabold text-amber-400 mt-1 block">
            {ledgerStats.graceCount} {tr('متجر', 'stores')}
          </span>
        </div>

        <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-4">
          <span className="text-xs text-slate-400 block">
            {tr('إجمالي المبالغ المستردة', 'Total Manual Refunds')}
          </span>
          <span className="text-xl font-extrabold text-rose-400 mt-1 block">
            {formatEgp(ledgerStats.totalRefunded, locale)}
          </span>
        </div>
      </div>

      {/* FAILED PAYMENT 7-DAY GRACE-PERIOD TRACKER */}
      {graceEntries.length > 0 && (
        <div className="bg-amber-950/30 border border-amber-700/70 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-amber-300">
            <AlertCircle size={17} />
            <h3 className="text-sm font-extrabold">
              {tr(
                'متابعة المتاجر المتعثرة في تجديد الاشتراك (مهلة السماح ٧ أيام قبل تقييد لوحة التحكم — FR-SUB-008)',
                'Failed Renewal 7-Day Grace-Period Tracker (Dunning Queue — FR-SUB-008)',
              )}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {graceEntries.map((entry) => {
              const daysLeft = entry.graceDaysRemaining ?? 5;
              const pct = Math.round(((7 - daysLeft) / 7) * 100);
              return (
                <div
                  key={entry.id}
                  className="bg-slate-900/90 border border-amber-800/70 rounded-xl p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-extrabold text-sm text-white">{entry.storeNameAr}</p>
                      <p className="text-xs font-mono text-indigo-400">
                        {entry.subdomain}.matjary.com • {entry.invoiceNumber}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-950 text-amber-300 border border-amber-700">
                      {tr(`متبقي ${daysLeft} من ٧ أيام`, `${daysLeft} / 7 Grace Days Left`)}
                    </span>
                  </div>

                  <p className="text-xs text-rose-300 font-mono">
                    {entry.failureReason ?? 'Paymob Renewal Declined'}
                  </p>

                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-extrabold text-white">
                      {formatEgp(entry.grossPiasters, locale)} ({entry.planCode.toUpperCase()})
                    </span>
                    <button
                      type="button"
                      onClick={() => triggerDunningReminder(entry)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-extrabold"
                    >
                      <Send size={12} />
                      <span>{tr('إرسال رابط سداد فوري', 'Send Paymob Retry Link')}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute top-2.5 start-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr(
              'ابحث برقم الفاتورة الضريبية، رقم عملية Paymob، أو اسم المتجر...',
              'Search by VAT invoice #, Paymob TXN ID, or store name...',
            )}
            className="w-full ps-9 pe-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(
              e.target.value as 'all' | 'paid' | 'failed_grace' | 'refunded',
            )
          }
          className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200"
        >
          <option value="all">{tr('كل حالات الدفع', 'All Ledger Statuses')}</option>
          <option value="paid">{tr('مدفوعة (Paid)', 'Paid')}</option>
          <option value="failed_grace">{tr('متعثرة في مهلة السماح (Grace)', 'Failed — 7d Grace')}</option>
          <option value="refunded">{tr('مستردة (Refunded)', 'Refunded')}</option>
        </select>
      </div>

      {/* Subscription Payment Ledger Table */}
      <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl overflow-hidden shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-700">
              <tr>
                <th className="p-3.5 text-start">{tr('رقم الفاتورة والتاريخ', 'VAT Invoice & Date')}</th>
                <th className="p-3.5 text-start">{tr('المتجر والباقة', 'Store & Plan')}</th>
                <th className="p-3.5 text-start">{tr('الصافي + ١٤٪ VAT = الإجمالي', 'Net + 14% VAT = Gross')}</th>
                <th className="p-3.5 text-start">{tr('وسيلة الدفع ومرجع Paymob', 'Method & Paymob TXN')}</th>
                <th className="p-3.5 text-start">{tr('الحالة', 'Status')}</th>
                <th className="p-3.5 text-end">{tr('إجراءات وفواتير', 'Invoice & Refund')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/60">
              {filteredLedger.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-700/25">
                  <td className="p-3.5">
                    <span className="font-mono font-extrabold text-white block">
                      {entry.invoiceNumber}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {formatCairoDateTime(entry.createdAt, locale)}
                    </span>
                  </td>

                  <td className="p-3.5">
                    <p className="font-bold text-white">{entry.storeNameAr}</p>
                    <p className="font-mono text-[11px] text-indigo-400">
                      {entry.subdomain}.matjary.com • {entry.planCode.toUpperCase()} (
                      {entry.billingCycle})
                    </p>
                  </td>

                  <td className="p-3.5">
                    <p className="font-extrabold text-white text-sm">
                      {formatEgp(entry.grossPiasters, locale)}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {tr('الصافي:', 'Net:')} {formatEgp(entry.netPiasters, locale)} • VAT 14%:{' '}
                      {formatEgp(entry.vatPiasters, locale)}
                    </p>
                  </td>

                  <td className="p-3.5">
                    <span className="font-bold text-slate-200 block">{entry.paymentMethod}</span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {entry.paymobTxnId}
                    </span>
                  </td>

                  <td className="p-3.5">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border inline-block ${
                        entry.status === 'paid'
                          ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                          : entry.status === 'failed_grace'
                            ? 'bg-amber-950 text-amber-300 border-amber-800'
                            : 'bg-rose-950 text-rose-300 border-rose-800'
                      }`}
                    >
                      {entry.status === 'paid'
                        ? tr('مدفوعة', 'PAID')
                        : entry.status === 'failed_grace'
                          ? tr('مهلة سماح ٧ أيام', 'FAILED (GRACE)')
                          : tr('مستردة', 'REFUNDED')}
                    </span>
                    {entry.refundedPiasters !== undefined && (
                      <span className="block text-[10px] text-rose-300 mt-1">
                        {tr('مسترد:', 'Refunded:')} {formatEgp(entry.refundedPiasters, locale)}
                      </span>
                    )}
                  </td>

                  <td className="p-3.5 text-end">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setInvoiceTargetId(entry.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold"
                      >
                        <FileText size={13} className="text-indigo-400" />
                        <span>{tr('فاتورة ١٤٪ VAT', 'VAT Invoice')}</span>
                      </button>

                      {entry.status === 'paid' && (
                        <button
                          type="button"
                          onClick={() => openRefundModal(entry)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-200 font-bold"
                        >
                          <RotateCcw size={13} />
                          <span>{tr('استرداد يدوي', 'Refund')}</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MANUAL REFUND MODAL (RBAC GATED + MANDATORY REASON) */}
      {refundTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 overflow-y-auto no-print">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-slate-100">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-white">
                  {tr(
                    'استرداد مالي يدوي لاشتراك تاجر عبر Paymob (FR-ADM-011)',
                    'Manual Subscription Refund via Paymob (FR-ADM-011)',
                  )}
                </h3>
                <p className="text-xs font-mono text-indigo-400">
                  {refundTarget.invoiceNumber} • {refundTarget.paymobTxnId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRefundTargetId(null)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X size={18} />
              </button>
            </div>

            {!permissions.canCreditOrRefund && (
              <div className="p-3 rounded-xl bg-amber-950/70 border border-amber-800 text-amber-300 text-xs flex items-center gap-2 font-bold">
                <Lock size={14} />
                <span>
                  {tr(
                    `مقيد بصلاحيات RBAC: دور (${adminRole}) لا يملك صلاحية تنفيذ الاسترداد. بدّل إلى Finance أو Super Admin.`,
                    `RBAC Restricted: Role (${adminRole}) cannot issue refunds. Switch to Finance or Super Admin.`,
                  )}
                </span>
              </div>
            )}

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs flex items-center justify-between">
              <span className="text-slate-400">{tr('المبلغ الأصلي المدفوع:', 'Original Gross Paid:')}</span>
              <span className="font-extrabold text-emerald-400 text-sm">
                {formatEgp(refundTarget.grossPiasters, locale)}
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                {tr('مبلغ الاسترداد بالجنيه المصري (كلي أو جزئي)', 'Refund Amount in EGP (Full or Partial)')}
              </label>
              <input
                type="number"
                min={1}
                max={piastersToEgp(refundTarget.grossPiasters)}
                step="0.01"
                value={refundAmountEgp}
                onChange={(e) => {
                  setRefundAmountEgp(e.target.value);
                  if (refundError) setRefundError(null);
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-extrabold text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-amber-300 mb-1">
                {tr(
                  'سبب الاسترداد المالي المكتوب (إلزامي لسجل المراجعة الإداري) *',
                  'Mandatory Written Refund Justification (Appended to Audit Log) *',
                )}
              </label>
              <textarea
                rows={2}
                value={refundReason}
                onChange={(e) => {
                  setRefundReason(e.target.value);
                  if (refundError) setRefundError(null);
                }}
                placeholder={tr(
                  'مثال: خصم مزدوج بالخطأ أو إلغاء خلال ٤٨ ساعة بناءً على طلب التذكرة #...',
                  'e.g. Duplicate charge reversal or approved billing dispute ticket #...',
                )}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
              {refundError && (
                <p className="text-xs font-bold text-rose-400 mt-1">{refundError}</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRefundTargetId(null)}
                className="px-4 py-2 rounded-xl border border-slate-700 text-xs font-bold text-slate-300"
              >
                {tr('إلغاء', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={!permissions.canCreditOrRefund}
                onClick={executeManualRefund}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-extrabold"
              >
                {tr('تأكيد الاسترداد وتوثيقه', 'Confirm Paymob Refund & Log')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 14% EGYPTIAN VAT TAX INVOICE PREVIEW & PRINT/DOWNLOAD MODAL */}
      {invoiceTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 no-print">
              <h3 className="font-extrabold text-sm text-white">
                {tr(
                  'معاينة وتحميل فاتورة الاشتراك الضريبية (١٤٪ ضريبة القيمة المضافة)',
                  '14% Egyptian VAT Subscription Tax Invoice',
                )}
              </h3>
              <button
                type="button"
                onClick={() => setInvoiceTargetId(null)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X size={18} />
              </button>
            </div>

            {/* Printable Invoice Card */}
            <div
              id="admin-printable-invoice"
              className="bg-white text-slate-900 rounded-xl p-6 space-y-4 text-xs"
            >
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <h4 className="text-base font-extrabold text-slate-900">
                    {tr('شركة متجري لتقنية التجارة الإلكترونية ش.م.م', 'Matjary Commerce Technologies S.A.E.')}
                  </h4>
                  <p className="text-slate-600">
                    {tr('رقم التسجيل الضريبي: 714-892-305', 'Egyptian Tax Reg. No.: 714-892-305')}
                  </p>
                  <p className="text-slate-500">
                    {tr('القاهرة الجديدة، جمهورية مصر العربية', 'New Cairo, Cairo Governorate, Egypt')}
                  </p>
                </div>
                <div className="text-end">
                  <span className="px-2.5 py-1 rounded bg-slate-900 text-white font-mono font-bold text-[11px]">
                    {invoiceTarget.invoiceNumber}
                  </span>
                  <p className="text-slate-500 mt-1">
                    {formatCairoDateTime(invoiceTarget.createdAt, locale)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-500 block">{tr('صدرت إلى المتجر:', 'Billed To Merchant:')}</span>
                  <strong className="text-slate-900 text-sm">{invoiceTarget.storeNameAr}</strong>
                  <span className="block font-mono text-slate-600">
                    {invoiceTarget.subdomain}.matjary.com
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">{tr('وسيلة الدفع والمرجع:', 'Payment & Reference:')}</span>
                  <strong className="text-slate-900">{invoiceTarget.paymentMethod}</strong>
                  <span className="block font-mono text-slate-600">
                    {invoiceTarget.paymobTxnId}
                  </span>
                </div>
              </div>

              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-slate-300 text-slate-600">
                    <th className="py-2 text-start">{tr('البيان', 'Description')}</th>
                    <th className="py-2 text-end">{tr('القيمة', 'Amount')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="py-2.5 font-bold">
                      {tr(
                        `اشتراك باقة (${invoiceTarget.planCode.toUpperCase()}) — دورة (${invoiceTarget.billingCycle === 'annual' ? 'سنوية' : 'شهرية'})`,
                        `Matjary SaaS Plan (${invoiceTarget.planCode.toUpperCase()}) — ${invoiceTarget.billingCycle} cycle`,
                      )}
                    </td>
                    <td className="py-2.5 text-end font-semibold">
                      {formatEgp(invoiceTarget.netPiasters, locale)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-600">
                      {tr('ضريبة القيمة المضافة المصرية (١٤٪ VAT)', 'Egyptian Value Added Tax (14% VAT)')}
                    </td>
                    <td className="py-2 text-end font-semibold">
                      {formatEgp(invoiceTarget.vatPiasters, locale)}
                    </td>
                  </tr>
                  <tr className="bg-slate-100 font-extrabold text-sm">
                    <td className="py-2.5 px-2">
                      {tr('الإجمالي شامل الضريبة', 'Total Gross (VAT Inclusive)')}
                    </td>
                    <td className="py-2.5 px-2 text-end">
                      {formatEgp(invoiceTarget.grossPiasters, locale)}
                    </td>
                  </tr>
                </tbody>
              </table>

              {invoiceTarget.refundedPiasters !== undefined && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 font-bold">
                  {tr('إشعار دائن / مسترد:', 'Credit Note / Refunded:')}{' '}
                  {formatEgp(invoiceTarget.refundedPiasters, locale)} — "{invoiceTarget.refundReason}"
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 no-print">
              <button
                type="button"
                onClick={() => downloadVatInvoiceFile(invoiceTarget)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-extrabold border border-slate-700"
              >
                <Download size={14} />
                <span>{tr('تنزيل ملف الفاتورة', 'Download Invoice File')}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold"
              >
                <Printer size={14} />
                <span>{tr('طباعة / حفظ PDF', 'Print / Save PDF')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
