import { useMemo, useState } from 'react';
import { AlertTriangle, Check, History, SlidersHorizontal, X } from 'lucide-react';
import { formatCairoDateTime, t } from '@matjary/i18n';
import { StockAdjustmentReasons } from '@matjary/schemas';
import { useDashboard } from '../state/DashboardContext';

export function InventoryView() {
  const {
    locale,
    tr,
    products,
    setProducts,
    stockMovements,
    adjustVariantStock,
    showToast,
    appendAuditLog,
  } = useDashboard();

  const [filterMode, setFilterMode] = useState<'all' | 'low' | 'out'>('all');
  const [inlineDrafts, setInlineDrafts] = useState<Record<string, string>>({});

  // Manual Stock Adjustment Modal (FR-INV-005)
  const [modalVariantId, setModalVariantId] = useState<string | null>(null);
  const [adjDelta, setAdjDelta] = useState<string>('10');
  const [adjReason, setAdjReason] =
    useState<(typeof StockAdjustmentReasons)[number]>('received');
  const [adjNotes, setAdjNotes] = useState('');

  const variantRows = useMemo(
    () =>
      products.flatMap((prod) =>
        prod.variants.map((v) => ({
          product: prod,
          variant: v,
        })),
      ),
    [products],
  );

  const filteredRows = useMemo(() => {
    return variantRows.filter(({ variant }) => {
      if (filterMode === 'low') {
        return variant.trackInventory && variant.stockQty > 0 && variant.stockQty <= variant.lowStockThreshold;
      }
      if (filterMode === 'out') {
        return variant.trackInventory && variant.stockQty === 0;
      }
      return true;
    });
  }, [filterMode, variantRows]);

  const activeModalRow = useMemo(
    () => variantRows.find((r) => r.variant.id === modalVariantId) ?? null,
    [modalVariantId, variantRows],
  );

  const toggleVariantField = (
    variantId: string,
    field: 'trackInventory' | 'allowBackorder',
  ) => {
    setProducts((prev) =>
      prev.map((p) => ({
        ...p,
        variants: p.variants.map((v) =>
          v.id === variantId ? { ...v, [field]: !v[field] } : v,
        ),
      })),
    );
    showToast('تم تحديث إعداد تتبع المخزون للصنف', 'Updated variant inventory policy');
  };

  // Inline Stock Save (FR-INV-008)
  const handleInlineSave = (variantId: string, currentQty: number) => {
    const raw = inlineDrafts[variantId];
    if (raw === undefined) return;
    const targetQty = Math.max(0, Math.round(Number(raw) || 0));
    const delta = targetQty - currentQty;
    if (delta === 0) return;

    adjustVariantStock(
      variantId,
      delta,
      'correction',
      locale === 'ar' ? 'تعديل فوري مباشر من جدول المخزون' : 'Inline stock edit',
    );
    setInlineDrafts((prev) => {
      const copy = { ...prev };
      delete copy[variantId];
      return copy;
    });
    showToast('تم حفظ الكمية الجديدة وتسجيل الحركة المخزنية', 'Inline stock saved & logged');
  };

  // Manual Adjustment Submit with Mandatory Reason (FR-INV-005)
  const handleConfirmManualAdjustment = () => {
    if (!activeModalRow) return;
    const delta = Math.round(Number(adjDelta) || 0);
    if (delta === 0) {
      showToast('يجب أن تكون قيمة التعديل أكبر أو أقل من صفر', 'Adjustment delta cannot be zero');
      return;
    }

    adjustVariantStock(
      activeModalRow.variant.id,
      delta,
      adjReason,
      adjNotes.trim() || `Manual adjustment (${adjReason})`,
    );
    appendAuditLog(
      `تعديل مخزون ${activeModalRow.variant.sku} بمقدار (${delta > 0 ? `+${delta}` : delta}) — السبب: ${adjReason}`,
      `Adjusted stock ${activeModalRow.variant.sku} (${delta > 0 ? `+${delta}` : delta}) — Reason: ${adjReason}`,
      'inventory',
    );
    setModalVariantId(null);
    setAdjNotes('');
    showToast('تم تعديل المخزون وإضافته للسجل التاريخي الدائم', 'Stock adjusted & appended to immutable history');
  };

  const reasonLabels: Record<string, { ar: string; en: string }> = {
    received: { ar: 'استلام بضاعة جديدة', en: 'Stock Received' },
    damaged: { ar: 'تالف / هالك', en: 'Damaged' },
    correction: { ar: 'جرد وتصحيح مخزني', en: 'Inventory Count Correction' },
    returned: { ar: 'مرتجع عميل سليم', en: 'Customer Return' },
    other: { ar: 'سبب آخر', en: 'Other' },
    order_placed: { ar: 'حجز طلب عميل', en: 'Order Placed' },
    order_restocked: { ar: 'إلغاء طلب وإرجاع للمخزن', en: 'Cancelled Order Restock' },
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {tr('إدارة المخزون وسجل الحركات (FR-INV-001–008)', 'Inventory Control & Immutable Ledger')}
          </h2>
          <p className="text-xs text-slate-500">
            {tr(
              'تعديل فوري للكميات، البيع المسبق عند النفاد، وتوثيق كامل لكل حركة مخزنية',
              'Inline stock editing, track/backorder toggles, mandatory adjustment reasons & audit history',
            )}
          </p>
        </div>

        <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-slate-200 w-fit">
          {(
            [
              { id: 'all', ar: 'كل الأصناف', en: 'All SKUs' },
              { id: 'low', ar: 'مخزون منخفض', en: 'Low Stock' },
              { id: 'out', ar: 'نفدت الكمية', en: 'Out of Stock' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterMode(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                filterMode === f.id ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {locale === 'ar' ? f.ar : f.en}
            </button>
          ))}
        </div>
      </div>

      {/* Variant Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="p-3.5 text-start">{tr('المنتج / المتغير', 'Product & Variant')}</th>
                <th className="p-3.5 text-start">SKU</th>
                <th className="p-3.5 text-center">{tr('تتبع المخزون', 'Track Stock')}</th>
                <th className="p-3.5 text-center">{tr('البيع عند النفاد', 'Allow Backorder')}</th>
                <th className="p-3.5 text-start">{tr('الحالة', 'Badge')}</th>
                <th className="p-3.5 text-start">{tr('الكمية (تعديل مباشر)', 'Inline Stock Qty')}</th>
                <th className="p-3.5 text-end">{tr('تسوية مخزنية', 'Adjust')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.map(({ product, variant }) => {
                const draftVal = inlineDrafts[variant.id] ?? String(variant.stockQty);
                const isDirty =
                  inlineDrafts[variant.id] !== undefined &&
                  Number(inlineDrafts[variant.id]) !== variant.stockQty;
                const isOut = variant.trackInventory && variant.stockQty === 0;
                const isLow =
                  variant.trackInventory &&
                  variant.stockQty > 0 &&
                  variant.stockQty <= variant.lowStockThreshold;

                return (
                  <tr key={variant.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5">
                      <p className="font-bold text-slate-900 text-xs sm:text-sm">
                        {locale === 'ar' ? product.titleAr : product.titleEn}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {Object.values(variant.options).join(' / ') || tr('افتراضي', 'Default')}
                      </p>
                    </td>
                    <td className="p-3.5 font-mono text-xs text-slate-700">{variant.sku}</td>
                    <td className="p-3.5 text-center">
                      <input
                        type="checkbox"
                        checked={variant.trackInventory}
                        onChange={() => toggleVariantField(variant.id, 'trackInventory')}
                        className="w-4 h-4 rounded text-emerald-600"
                      />
                    </td>
                    <td className="p-3.5 text-center">
                      <input
                        type="checkbox"
                        checked={variant.allowBackorder}
                        onChange={() => toggleVariantField(variant.id, 'allowBackorder')}
                        className="w-4 h-4 rounded text-indigo-600"
                      />
                    </td>
                    <td className="p-3.5">
                      {isOut ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
                          <AlertTriangle size={11} />
                          {t(locale, 'catalog.outOfStock')}
                        </span>
                      ) : isLow ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          <AlertTriangle size={11} />
                          {t(locale, 'catalog.lowStock')} (≤{variant.lowStockThreshold})
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          {tr('متوفر', 'Healthy')}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          value={draftVal}
                          onChange={(e) =>
                            setInlineDrafts((prev) => ({ ...prev, [variant.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleInlineSave(variant.id, variant.stockQty);
                          }}
                          className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 text-center font-extrabold text-xs"
                        />
                        {isDirty && (
                          <button
                            type="button"
                            onClick={() => handleInlineSave(variant.id, variant.stockQty)}
                            className="p-1.5 rounded-lg bg-emerald-600 text-white"
                            title={t(locale, 'common.save')}
                          >
                            <Check size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="p-3.5 text-end">
                      <button
                        type="button"
                        onClick={() => {
                          setModalVariantId(variant.id);
                          setAdjDelta('10');
                          setAdjReason('received');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
                      >
                        <SlidersHorizontal size={13} />
                        <span>{tr('تعديل بسبب', 'Adjust')}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Immutable Stock-Movement History Table (FR-INV-006) */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
        <div className="flex items-center gap-2">
          <History size={18} className="text-emerald-600" />
          <h3 className="font-bold text-sm sm:text-base text-slate-900">
            {tr('سجل حركات المخزون غير القابل للتعديل (FR-INV-006)', 'Immutable Stock-Movement Audit Ledger (FR-INV-006)')}
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="p-3 text-start">{tr('التاريخ (القاهرة)', 'Cairo Time')}</th>
                <th className="p-3 text-start">SKU / {tr('المنتج', 'Product')}</th>
                <th className="p-3 text-start">{tr('التغيير', 'Delta')}</th>
                <th className="p-3 text-start">{tr('قبل ← بعد', 'Before → After')}</th>
                <th className="p-3 text-start">{tr('السبب', 'Reason')}</th>
                <th className="p-3 text-start">{tr('المسؤول والملاحظات', 'Actor & Notes')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stockMovements.map((sm) => (
                <tr key={sm.id} className="hover:bg-slate-50/50">
                  <td className="p-3 text-slate-500 whitespace-nowrap">
                    {formatCairoDateTime(sm.createdAt, locale)}
                  </td>
                  <td className="p-3">
                    <span className="font-mono font-bold text-slate-900">{sm.sku}</span>
                    <span className="block text-slate-500">
                      {locale === 'ar' ? sm.productTitleAr : sm.productTitleEn}
                    </span>
                  </td>
                  <td className="p-3">
                    <span
                      className={`font-extrabold px-2 py-0.5 rounded ${
                        sm.delta > 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {sm.delta > 0 ? `+${sm.delta}` : sm.delta}
                    </span>
                  </td>
                  <td className="p-3 font-mono font-semibold text-slate-700">
                    {sm.beforeQty} → {sm.afterQty}
                  </td>
                  <td className="p-3 font-bold text-slate-800">
                    {reasonLabels[sm.reason]?.[locale] ?? sm.reason}
                  </td>
                  <td className="p-3 text-slate-600">
                    <span className="font-semibold text-slate-800">{sm.actor}</span>
                    {sm.notes && <span className="block text-[11px] text-slate-500">{sm.notes}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* MANUAL STOCK ADJUSTMENT MODAL (FR-INV-005) */}
      {activeModalRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">
                  {tr('تسوية كمية المخزون مع سبب إلزامي (FR-INV-005)', 'Manual Stock Adjustment (FR-INV-005)')}
                </h3>
                <p className="text-xs text-slate-500 font-mono">{activeModalRow.variant.sku}</p>
              </div>
              <button
                type="button"
                onClick={() => setModalVariantId(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('الكمية المضافة أو المخصومة (+/-)', 'Quantity Delta (+/-)')}
                </label>
                <input
                  type="number"
                  value={adjDelta}
                  onChange={(e) => setAdjDelta(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-extrabold"
                />
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <span className="text-[11px] text-slate-500 block">
                  {tr('الرصيد بعد التسوية', 'Resulting Stock')}
                </span>
                <span className="text-lg font-extrabold text-emerald-700">
                  {Math.max(0, activeModalRow.variant.stockQty + (Math.round(Number(adjDelta)) || 0))}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('سبب التعديل الإلزامي *', 'Mandatory Adjustment Reason *')}
              </label>
              <select
                value={adjReason}
                onChange={(e) =>
                  setAdjReason(e.target.value as (typeof StockAdjustmentReasons)[number])
                }
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold bg-white"
              >
                {StockAdjustmentReasons.map((r) => (
                  <option key={r} value={r}>
                    {reasonLabels[r]?.[locale] ?? r} ({r})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('ملاحظات إضافية (رقم إذن الاستلام أو الفحص)', 'Reference / Notes')}
              </label>
              <input
                type="text"
                value={adjNotes}
                onChange={(e) => setAdjNotes(e.target.value)}
                placeholder={tr('مثال: دفعة مورد رقم #19', 'e.g., Supplier batch #19')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalVariantId(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              >
                {t(locale, 'common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirmManualAdjustment}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                {tr('تأكيد وحفظ الحركة', 'Apply Adjustment')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
