import { useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Download,
  FileJson,
  MessageCircle,
  Search,
  ShieldAlert,
  UserPlus,
  X,
} from 'lucide-react';
import { formatCairoDateTime, t } from '@matjary/i18n';
import { formatEgp, piastersToEgp } from '@matjary/money';
import {
  EGYPTIAN_GOVERNORATES,
  fuzzyArabicMatch,
  getGovernorateById,
  isValidEgyptianPhone,
} from '@matjary/eg-geo';
import { useDashboard } from '../state/DashboardContext';
import type { DashboardCustomer } from '../state/types';
import { downloadCsvFile, downloadJsonFile } from '../utils/csv';

export function CustomersView() {
  const {
    locale,
    tr,
    customers,
    setCustomers,
    upsertCustomerByPhone,
    orders,
    showToast,
    appendAuditLog,
  } = useDashboard();

  const [searchQuery, setSearchQuery] = useState('');
  const [segmentFilter, setSegmentFilter] = useState<'all' | 'vip' | 'cod_blocked' | 'whatsapp_optin'>('all');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [newTagInput, setNewTagInput] = useState('');

  // Add / Deduplicate Customer Modal (FR-CRM-001)
  const [addOpen, setAddOpen] = useState(false);
  const [newPhone, setNewPhone] = useState('٠١٠١٢٣٤٥٦٧٨');
  const [newName, setNewName] = useState('سارة أحمد عبد الرحمن');
  const [newEmail, setNewEmail] = useState('');
  const [newGov, setNewGov] = useState('eg-cai');

  const customerStatsMap = useMemo(() => {
    const map = new Map<
      string,
      { ordersCount: number; totalSpentPiasters: number; aovPiasters: number }
    >();
    customers.forEach((c) => {
      const custOrders = orders.filter(
        (o) => o.customerPhone === c.phoneE164 && o.status !== 'cancelled',
      );
      const count = custOrders.length;
      const spent = custOrders.reduce((s, o) => s + o.totalPiasters, 0);
      map.set(c.phoneE164, {
        ordersCount: count,
        totalSpentPiasters: spent,
        aovPiasters: count > 0 ? Math.round(spent / count) : 0,
      });
    });
    return map;
  }, [customers, orders]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim();
    const normDigits = q.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/\D/g, '');
    return customers.filter((c) => {
      if (segmentFilter === 'cod_blocked' && !c.codBlocked) return false;
      if (segmentFilter === 'whatsapp_optin' && !c.whatsappConsent) return false;
      if (segmentFilter === 'vip' && !c.tags.includes('VIP')) return false;
      if (!q) return true;
      if (normDigits.length >= 3 && c.phoneE164.includes(normDigits)) return true;
      if (c.tags.some((tg) => fuzzyArabicMatch(tg, q))) return true;
      return fuzzyArabicMatch(c.fullName, q);
    });
  }, [customers, searchQuery, segmentFilter]);

  const activeCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) ?? null,
    [customers, selectedCustomerId],
  );

  const handleExportCustomersCsv = () => {
    downloadCsvFile(
      `matjary-customers-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Phone E.164',
        'Full Name',
        'Governorate',
        'Orders Count',
        'Total Spent EGP',
        'AOV EGP',
        'WhatsApp Opt-In',
        'COD Blocked',
        'Tags',
      ],
      filteredCustomers.map((c) => {
        const st = customerStatsMap.get(c.phoneE164) ?? {
          ordersCount: 0,
          totalSpentPiasters: 0,
          aovPiasters: 0,
        };
        return [
          c.phoneE164,
          c.fullName,
          getGovernorateById(c.governorateId)?.nameEn ?? c.governorateId,
          st.ordersCount,
          piastersToEgp(st.totalSpentPiasters).toFixed(2),
          piastersToEgp(st.aovPiasters).toFixed(2),
          c.whatsappConsent ? 'YES' : 'NO',
          c.codBlocked ? 'BLOCKED' : 'ALLOWED',
          c.tags.join('; '),
        ];
      }),
    );
    showToast('تم تصدير قائمة العملاء بصيغة CSV (FR-CRM-003)', 'Exported customers CSV');
  };

  const handleUpsertCustomer = () => {
    if (!isValidEgyptianPhone(newPhone) || newName.trim().length < 2) {
      showToast('أدخل اسماً ورقم موبايل مصرياً صالحاً', 'Enter valid name and Egyptian phone');
      return;
    }
    const govObj = getGovernorateById(newGov);
    const res = upsertCustomerByPhone({
      rawPhone: newPhone,
      fullName: newName.trim(),
      email: newEmail.trim() || undefined,
      governorateId: newGov,
      cityId: govObj?.cities[0]?.id ?? 'cai-maadi',
      whatsappConsent: true,
    });
    if (!res) return;
    setAddOpen(false);
    if (res.deduplicated) {
      showToast(
        `تم منع التكرار ودمج البيانات مع العميل المسجل برقم ${res.customer.phoneE164} (FR-CRM-001)`,
        `Deduplicated & merged into existing E.164 record ${res.customer.phoneE164} (FR-CRM-001)`,
      );
    } else {
      showToast(`تم تسجيل عميل جديد برقم ${res.customer.phoneE164}`, `Created customer ${res.customer.phoneE164}`);
    }
  };

  const updateCustomer = (id: string, patch: Partial<DashboardCustomer>) => {
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  // PDPL Right to Access / Portability (FR-CRM-007)
  const handlePdplDataExport = (cust: DashboardCustomer) => {
    const custOrders = orders.filter((o) => o.customerPhone === cust.phoneE164);
    downloadJsonFile(`pdpl-subject-export-${cust.phoneE164.replace('+', '')}.json`, {
      lawCompliance: 'Egypt Personal Data Protection Law No. 151 of 2020 (FR-CRM-007)',
      exportedAtCairo: formatCairoDateTime(new Date(), 'en'),
      customerProfile: cust,
      ordersHistory: custOrders,
    });
    appendAuditLog(
      `تصدير ملف البيانات الشخصية للعميل ${cust.phoneE164} وفق قانون حماية البيانات الشخصية PDPL`,
      `Exported PDPL data-subject portable archive for ${cust.phoneE164}`,
      'customers',
    );
    showToast('تم تصدير كامل بيانات العميل بصيغة JSON (PDPL 151/2020)', 'Exported PDPL personal data package');
  };

  // PDPL Right to Erasure / Anonymization (FR-CRM-007)
  const handlePdplErasure = (cust: DashboardCustomer) => {
    const maskedTail = cust.phoneE164.slice(-3);
    updateCustomer(cust.id, {
      fullName: `عميل محذوف البيانات (PDPL #${maskedTail})`,
      phoneE164: `+200000000${maskedTail}`,
      email: undefined,
      notes: 'تم إخفاء البيانات الشخصية بناءً على طلب العميل (قانون 151 لسنة 2020) مع الاحتفاظ بالإجماليات الضريبية.',
      tags: ['PDPL-Anonymized'],
      whatsappConsent: false,
      anonymized: true,
    });
    appendAuditLog(
      `حذف وإخفاء هوية بيانات العميل (${cust.id}) تنفيذاً لحق المحو في قانون حماية البيانات الشخصية المصري`,
      `Anonymized PII for customer (${cust.id}) under Egypt PDPL Right to Erasure`,
      'customers',
    );
    showToast('تم إخفاء ومحو البيانات الشخصية للعميل مع حفظ السجلات الضريبية', 'Customer PII anonymized per Egypt PDPL');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {tr('قاعدة بيانات العملاء الموحدة (E.164 & PDPL)', 'Customers CRM & PDPL Compliance')}
          </h2>
          <p className="text-xs text-slate-500">
            {tr(
              'منع تكرار الأرقام بصيغة E.164، حظر COD للمرتجعات المتكررة، وحقوق قانون حماية البيانات ١٥١/٢٠٢٠',
              'E.164 phone deduplication, COD risk blocking & Egypt PDPL data export/erasure',
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCustomersCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            <Download size={14} />
            <span>{t(locale, 'common.exportCsv')}</span>
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
          >
            <UserPlus size={15} />
            <span>{tr('إضافة / اختبار دمج رقم E.164', 'Add / Test E.164 Deduplication')}</span>
          </button>
        </div>
      </div>

      {/* Search & Segment Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute top-3 start-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr('ابحث باسم العميل، رقم الموبايل (+201 / ٠١٠)، أو الوسم...', 'Search name, E.164 phone, or tag...')}
            className="w-full ps-10 pe-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', ar: 'الكل', en: 'All' },
              { id: 'vip', ar: 'عملاء VIP', en: 'VIP' },
              { id: 'whatsapp_optin', ar: 'موافقة واتساب', en: 'WhatsApp Opt-In' },
              { id: 'cod_blocked', ar: 'محظور COD', en: 'COD Blocked' },
            ] as const
          ).map((seg) => (
            <button
              key={seg.id}
              type="button"
              onClick={() => setSegmentFilter(seg.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border ${
                segmentFilter === seg.id
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {locale === 'ar' ? seg.ar : seg.en}
            </button>
          ))}
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="p-3.5 text-start">{tr('العميل ورقم E.164 الموحد', 'Customer & E.164 Phone')}</th>
                <th className="p-3.5 text-start">{tr('المحافظة', 'Governorate')}</th>
                <th className="p-3.5 text-start">{tr('عدد الطلبات', 'Orders')}</th>
                <th className="p-3.5 text-start">{tr('إجمالي الإنفاق / AOV', 'Total Spent / AOV')}</th>
                <th className="p-3.5 text-start">{tr('حالة COD وواتساب', 'COD & WhatsApp')}</th>
                <th className="p-3.5 text-end">{tr('الملف', 'Profile')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.map((cust) => {
                const st = customerStatsMap.get(cust.phoneE164) ?? {
                  ordersCount: 0,
                  totalSpentPiasters: 0,
                  aovPiasters: 0,
                };
                const gov = getGovernorateById(cust.governorateId);
                return (
                  <tr key={cust.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5">
                      <p className="font-bold text-slate-900">{cust.fullName}</p>
                      <p className="text-xs font-mono text-slate-500">{cust.phoneE164}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {cust.tags.map((tg) => (
                          <span
                            key={tg}
                            className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700"
                          >
                            {tg}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-3.5 text-xs font-semibold text-slate-700">
                      {gov ? (locale === 'ar' ? gov.nameAr : gov.nameEn) : cust.governorateId}
                    </td>
                    <td className="p-3.5 font-bold text-slate-900">{st.ordersCount}</td>
                    <td className="p-3.5">
                      <p className="font-extrabold text-slate-900">
                        {formatEgp(st.totalSpentPiasters, locale)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        AOV: {formatEgp(st.aovPiasters, locale)}
                      </p>
                    </td>
                    <td className="p-3.5 space-y-1">
                      {cust.codBlocked ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                          <Ban size={11} />
                          {tr('محظور COD', 'COD Blocked')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          <CheckCircle2 size={11} />
                          COD OK
                        </span>
                      )}
                      {cust.whatsappConsent && (
                        <span className="block text-[10px] text-emerald-700 font-semibold">
                          <MessageCircle size={10} className="inline me-1" />
                          WhatsApp Opt-In
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-end">
                      <button
                        type="button"
                        onClick={() => setSelectedCustomerId(cust.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold"
                      >
                        {tr('عرض وإدارة', 'Details')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* CUSTOMER DETAIL MODAL (Orders, AOV, Notes, Tags, Block COD FR-CRM-005 & PDPL FR-CRM-007) */}
      {activeCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">{activeCustomer.fullName}</h3>
                <p className="text-xs font-mono text-slate-500">
                  {activeCustomer.phoneE164} {activeCustomer.email ? `• ${activeCustomer.email}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomerId(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* Summary KPIs */}
            {(() => {
              const st = customerStatsMap.get(activeCustomer.phoneE164) ?? {
                ordersCount: 0,
                totalSpentPiasters: 0,
                aovPiasters: 0,
              };
              return (
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[11px] text-slate-500">{tr('عدد الطلبات', 'Orders Count')}</span>
                    <p className="text-lg font-extrabold text-slate-900">{st.ordersCount}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[11px] text-slate-500">{tr('إجمالي المشتريات', 'Total Spent')}</span>
                    <p className="text-lg font-extrabold text-emerald-700">
                      {formatEgp(st.totalSpentPiasters, locale)}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[11px] text-slate-500">{tr('متوسط الطلب AOV', 'Average Order')}</span>
                    <p className="text-lg font-extrabold text-slate-900">
                      {formatEgp(st.aovPiasters, locale)}
                    </p>
                  </div>
                </div>
              );
            })()}

            {/* WhatsApp Consent Timestamp */}
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs flex items-center justify-between">
              <div>
                <p className="font-bold text-emerald-950">
                  {tr('حالة موافقة رسائل واتساب التسويقية', 'WhatsApp Marketing Opt-In Consent')}
                </p>
                <p className="text-emerald-800 mt-0.5">
                  {activeCustomer.whatsappConsent
                    ? `${tr('موافق بتاريخ:', 'Opted-in at:')} ${formatCairoDateTime(
                        activeCustomer.whatsappConsentAt ?? activeCustomer.createdAt,
                        locale,
                      )}`
                    : tr('غير مشترك / ألغى الاشتراك (STOP / إيقاف)', 'Opted out of marketing messages')}
                </p>
              </div>
              <input
                type="checkbox"
                checked={activeCustomer.whatsappConsent}
                onChange={(e) =>
                  updateCustomer(activeCustomer.id, {
                    whatsappConsent: e.target.checked,
                    whatsappConsentAt: e.target.checked ? new Date().toISOString() : undefined,
                  })
                }
                className="w-4 h-4 rounded text-emerald-600"
              />
            </div>

            {/* Block COD Toggle (FR-CRM-005) */}
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/60 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-extrabold text-xs text-amber-950">
                    {tr('حظر الدفع عند الاستلام لهذا العميل (Block COD — FR-CRM-005)', 'Block Cash on Delivery (COD) for Customer (FR-CRM-005)')}
                  </p>
                  <p className="text-[11px] text-amber-800">
                    {tr(
                      'عند التفعيل سيُطلب من العميل الدفع إلكترونياً فقط (بطاقة / محفظة / إنستاباي) عند إتمام الشراء',
                      'Forces prepaid checkout only (Card / Wallet / InstaPay) to prevent repeat RTO losses',
                    )}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={activeCustomer.codBlocked}
                  onChange={(e) =>
                    updateCustomer(activeCustomer.id, {
                      codBlocked: e.target.checked,
                      codBlockReason: e.target.checked
                        ? activeCustomer.codBlockReason || 'مرتجع متكرر بدون استلام'
                        : undefined,
                    })
                  }
                  className="w-5 h-5 rounded text-rose-600"
                />
              </div>
              {activeCustomer.codBlocked && (
                <input
                  type="text"
                  value={activeCustomer.codBlockReason ?? ''}
                  onChange={(e) =>
                    updateCustomer(activeCustomer.id, { codBlockReason: e.target.value })
                  }
                  placeholder={tr('سبب حظر COD الداخلي...', 'Internal COD block reason...')}
                  className="w-full px-3 py-1.5 rounded-lg border border-amber-300 text-xs bg-white"
                />
              )}
            </div>

            {/* Tags & Notes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('وسوم العميل (Tags)', 'Customer Tags')}
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {activeCustomer.tags.map((tg) => (
                    <span
                      key={tg}
                      className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800"
                    >
                      {tg}
                      <button
                        type="button"
                        onClick={() =>
                          updateCustomer(activeCustomer.id, {
                            tags: activeCustomer.tags.filter((x) => x !== tg),
                          })
                        }
                        className="text-slate-400 hover:text-rose-600"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    placeholder="VIP"
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newTagInput.trim()) return;
                      updateCustomer(activeCustomer.id, {
                        tags: [...new Set([...activeCustomer.tags, newTagInput.trim()])],
                      });
                      setNewTagInput('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('ملاحظات التاجر الداخلية', 'Internal Merchant Notes')}
                </label>
                <textarea
                  rows={3}
                  value={activeCustomer.notes}
                  onChange={(e) => updateCustomer(activeCustomer.id, { notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>

            {/* Customer Order History */}
            <div className="border border-slate-200 rounded-xl p-3.5 space-y-2">
              <h4 className="font-bold text-xs text-slate-800">
                {tr('سجل طلبات العميل السابقة', 'Customer Order History')}
              </h4>
              {orders.filter((o) => o.customerPhone === activeCustomer.phoneE164).length === 0 ? (
                <p className="text-xs text-slate-500">{tr('لا توجد طلبات مسجلة بعد', 'No orders yet')}</p>
              ) : (
                orders
                  .filter((o) => o.customerPhone === activeCustomer.phoneE164)
                  .map((ord) => (
                    <div
                      key={ord.id}
                      className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50"
                    >
                      <span className="font-bold">
                        #{ord.orderNumber} • {formatCairoDateTime(ord.createdAt, locale)}
                      </span>
                      <span className="font-extrabold text-emerald-700">
                        {formatEgp(ord.totalPiasters, locale)} ({t(locale, `common.status.${ord.status}`)})
                      </span>
                    </div>
                  ))
              )}
            </div>

            {/* Egypt PDPL Law 151/2020 Data-Subject Access & Erasure (FR-CRM-007) */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                <ShieldAlert size={16} className="text-indigo-600" />
                <span>
                  {tr(
                    'حقوق صاحب البيانات — قانون حماية البيانات الشخصية المصري ١٥١ لسنة ٢٠٢٠ (FR-CRM-007)',
                    'Egypt PDPL (Law 151/2020) Data-Subject Access & Right to Erasure (FR-CRM-007)',
                  )}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handlePdplDataExport(activeCustomer)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                >
                  <FileJson size={14} />
                  <span>{tr('تصدير البيانات الشخصية للعميل (JSON)', 'Export Personal Data (JSON)')}</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(activeCustomer.anonymized)}
                  onClick={() => handlePdplErasure(activeCustomer)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold disabled:opacity-40"
                >
                  <span>{tr('محو وإخفاء الهوية الشخصية (Right to Erasure)', 'Anonymize / Erase PII')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD / TEST E.164 DEDUPLICATION MODAL (FR-CRM-001) */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-sm text-slate-900">
                {tr('إضافة عميل / اختبار توحيد رقم E.164 (FR-CRM-001)', 'Add Customer & E.164 Deduplication (FR-CRM-001)')}
              </h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-slate-600 bg-emerald-50 p-3 rounded-xl border border-emerald-200">
              {tr(
                'جرّب إدخال رقم العميلة الحالية بأرقام عربية (٠١٠١٢٣٤٥٦٧٨) لترى كيف يحوّله النظام إلى +201012345678 ويدمجه بدون تكرار!',
                'Try entering an existing phone in Eastern Arabic numerals (٠١٠١٢٣٤٥٦٧٨) to verify automatic E.164 deduplication!',
              )}
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('رقم الموبايل المصري *', 'Egyptian Mobile Phone *')}
              </label>
              <input
                type="text"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('الاسم بالكامل *', 'Full Name *')}
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('البريد الإلكتروني (اختياري)', 'Email (Optional)')}
              </label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('المحافظة', 'Governorate')}
              </label>
              <select
                value={newGov}
                onChange={(e) => setNewGov(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              >
                {EGYPTIAN_GOVERNORATES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {locale === 'ar' ? g.nameAr : g.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              >
                {t(locale, 'common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleUpsertCustomer}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                {tr('حفظ / دمج السجل', 'Save / Deduplicate')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
