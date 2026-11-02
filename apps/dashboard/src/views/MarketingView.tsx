import { useMemo, useState } from 'react';
import { Activity, CheckCircle2, Code2, Percent, Plus, Trash2 } from 'lucide-react';
import { t } from '@matjary/i18n';
import {
  calculateDiscountPiasters,
  egpToPiasters,
  formatEgp,
} from '@matjary/money';
import { useDashboard } from '../state/DashboardContext';
import type { DiscountCodeItem } from '../state/types';

export function MarketingView() {
  const { locale, tr, discounts, setDiscounts, pixels, setPixels, showToast, appendAuditLog } =
    useDashboard();

  // New Discount Code Form (FR-MKT-001)
  const [code, setCode] = useState('RAMADAN20');
  const [type, setType] = useState<'percentage' | 'fixed_amount' | 'free_shipping'>('percentage');
  const [valueInput, setValueInput] = useState('20');
  const [minOrderEgp, setMinOrderEgp] = useState('500');
  const [maxTotalUses, setMaxTotalUses] = useState('150');
  const [maxPerCustomer, setMaxPerCustomer] = useState('1');
  const [expiresAt, setExpiresAt] = useState('2026-12-31');

  // Live Discount Simulator
  const [simCartEgp, setSimCartEgp] = useState('800');
  const [simShipEgp, setSimShipEgp] = useState('60');

  const simPreview = useMemo(() => {
    const sub = egpToPiasters(Number(simCartEgp) || 0);
    const ship = egpToPiasters(Number(simShipEgp) || 0);
    const val =
      type === 'fixed_amount' ? egpToPiasters(Number(valueInput) || 0) : Number(valueInput) || 0;
    return calculateDiscountPiasters(sub, ship, type, val);
  }, [simCartEgp, simShipEgp, type, valueInput]);

  const handleCreateDiscount = () => {
    const cleanCode = code.trim().toUpperCase();
    if (cleanCode.length < 3) {
      showToast('كود الخصم يجب ألا يقل عن ٣ أحرف', 'Promo code must be at least 3 characters');
      return;
    }
    const created: DiscountCodeItem = {
      id: `dsc-${Date.now()}`,
      code: cleanCode,
      type,
      value:
        type === 'free_shipping'
          ? 0
          : type === 'fixed_amount'
            ? egpToPiasters(Math.max(1, Number(valueInput) || 0))
            : Math.min(100, Math.max(1, Math.round(Number(valueInput) || 0))),
      minOrderPiasters: egpToPiasters(Math.max(0, Number(minOrderEgp) || 0)),
      maxTotalUses: maxTotalUses ? Math.max(1, Number(maxTotalUses)) : undefined,
      maxUsesPerCustomer: Math.max(1, Number(maxPerCustomer) || 1),
      usedCount: 0,
      expiresAt,
      active: true,
    };

    setDiscounts((prev) => [created, ...prev]);
    setCode('');
    showToast(`تم إنشاء كود الخصم ${cleanCode} بنجاح!`, `Created promo code ${cleanCode}!`);
  };

  const handleSavePixels = () => {
    appendAuditLog(
      'تحديث إعدادات بيكسل الإعلانات و Meta Conversions API',
      'Updated Marketing Tracking Pixels & Meta CAPI configuration',
      'marketing',
    );
    showToast(
      'تم حفظ أكواد التتبع وتفعيل مطابقة الأحداث (Meta CAPI + GA4 + TikTok)',
      'Saved Tracking Pixels & Meta CAPI settings!',
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">
          {tr('التسويق وأكواد الخصم وبيكسل الإعلانات (FR-MKT-001, FR-MKT-004)', 'Marketing, Promo Codes & Ad Pixels')}
        </h2>
        <p className="text-xs text-slate-500">
          {tr(
            'كوبونات نسبة مئوية أو مبلغ ثابت أو شحن مجاني، وربط Meta Pixel + CAPI و GA4 و TikTok و Snapchat',
            'Percentage, fixed EGP & free-shipping coupons + Meta CAPI, GA4, Google Ads, TikTok & Snapchat pixels',
          )}
        </p>
      </div>

      {/* Discount Codes Creator & Table (FR-MKT-001) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3.5">
          <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
            <Percent size={17} className="text-emerald-600" />
            <h3>{tr('إنشاء كود خصم جديد (FR-MKT-001)', 'Create Discount Code (FR-MKT-001)')}</h3>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {tr('كود الكوبون *', 'Promo Code *')}
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="EID2026"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold uppercase"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('نوع الخصم', 'Discount Type')}
              </label>
              <select
                value={type}
                onChange={(e) =>
                  setType(e.target.value as 'percentage' | 'fixed_amount' | 'free_shipping')
                }
                className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
              >
                <option value="percentage">{tr('نسبة مئوية (%)', 'Percentage (%)')}</option>
                <option value="fixed_amount">{tr('مبلغ ثابت (ج.م)', 'Fixed EGP')}</option>
                <option value="free_shipping">{tr('شحن مجاني', 'Free Shipping')}</option>
              </select>
            </div>

            {type !== 'free_shipping' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {type === 'percentage' ? tr('النسبة %', 'Percent %') : tr('القيمة (ج.م)', 'Amount EGP')}
                </label>
                <input
                  type="number"
                  value={valueInput}
                  onChange={(e) => setValueInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('حد أدنى للطلب (ج.م)', 'Min Order EGP')}
              </label>
              <input
                type="number"
                value={minOrderEgp}
                onChange={(e) => setMinOrderEgp(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('تاريخ الانتهاء', 'Expiry Date')}
              </label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('إجمالي مرات الاستخدام', 'Max Total Uses')}
              </label>
              <input
                type="number"
                value={maxTotalUses}
                onChange={(e) => setMaxTotalUses(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('لكل عميل', 'Per Customer')}
              </label>
              <input
                type="number"
                value={maxPerCustomer}
                onChange={(e) => setMaxPerCustomer(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          </div>

          {/* Live calculateDiscountPiasters Preview */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
            <span className="font-bold text-slate-700 block">
              {tr('معاينة حاسبة الخصم (سلة 800 ج.م + شحن 60 ج.م):', 'Live Discount Preview (800 EGP cart + 60 EGP ship):')}
            </span>
            <div className="flex gap-2">
              <input
                type="number"
                value={simCartEgp}
                onChange={(e) => setSimCartEgp(e.target.value)}
                className="w-20 px-2 py-1 rounded border border-slate-300 text-xs bg-white"
              />
              <input
                type="number"
                value={simShipEgp}
                onChange={(e) => setSimShipEgp(e.target.value)}
                className="w-20 px-2 py-1 rounded border border-slate-300 text-xs bg-white"
              />
              <span className="font-extrabold text-emerald-700 self-center">
                -{' '}
                {formatEgp(
                  simPreview.itemDiscountPiasters + simPreview.shippingDiscountPiasters,
                  locale,
                )}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCreateDiscount}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Plus size={15} />
            <span>{tr('تفعيل كود الخصم', 'Create Promo Code')}</span>
          </button>
        </div>

        {/* Active Discounts Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 font-extrabold text-sm text-slate-900">
            {tr('كوبونات الخصم الحالية', 'Active & Scheduled Discount Codes')}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="p-3.5 text-start">{tr('الكود', 'Code')}</th>
                  <th className="p-3.5 text-start">{tr('القيمة والنوع', 'Benefit')}</th>
                  <th className="p-3.5 text-start">{tr('الحد الأدنى', 'Min Order')}</th>
                  <th className="p-3.5 text-start">{tr('الاستخدام', 'Usage')}</th>
                  <th className="p-3.5 text-start">{tr('الانتهاء', 'Expires')}</th>
                  <th className="p-3.5 text-end">{tr('الحالة', 'Status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {discounts.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5 font-mono font-extrabold text-sm text-emerald-700">
                      {d.code}
                    </td>
                    <td className="p-3.5 font-bold text-slate-800">
                      {d.type === 'percentage'
                        ? `${d.value}% OFF`
                        : d.type === 'fixed_amount'
                          ? formatEgp(d.value, locale)
                          : tr('شحن مجاني', 'Free Shipping')}
                    </td>
                    <td className="p-3.5 text-slate-600">
                      {formatEgp(d.minOrderPiasters, locale)}
                    </td>
                    <td className="p-3.5 font-semibold">
                      {d.usedCount} / {d.maxTotalUses ?? '∞'}
                    </td>
                    <td className="p-3.5 text-slate-500 font-mono">{d.expiresAt}</td>
                    <td className="p-3.5 text-end">
                      <div className="inline-flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={d.active}
                          onChange={(e) =>
                            setDiscounts((prev) =>
                              prev.map((x) =>
                                x.id === d.id ? { ...x, active: e.target.checked } : x,
                              ),
                            )
                          }
                          className="w-4 h-4 rounded text-emerald-600"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDiscounts((prev) => prev.filter((x) => x.id !== d.id))
                          }
                          className="text-rose-500 hover:text-rose-700"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Tracking Pixels & Server-Side CAPI Configuration (FR-MKT-004) */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Code2 size={18} className="text-indigo-600" />
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                {tr(
                  'ربط بيكسل منصات الإعلانات و Meta Conversions API (FR-MKT-004)',
                  'Ad Tracking Pixels & Server-Side Meta CAPI (FR-MKT-004)',
                )}
              </h3>
              <p className="text-xs text-slate-500">
                {tr(
                  'إرسال تلقائي لأحداث PageView, AddToCart, InitiateCheckout, Purchase مع منع ازدواجية event_id',
                  'Automatic PageView, AddToCart, InitiateCheckout & Purchase events with event_id deduplication',
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              showToast(
                '✅ تم إرسال حدث Purchase تجريبي بنجاح إلى Meta CAPI و GA4 و TikTok!',
                '✅ Dispatched test Purchase event to Meta CAPI, GA4 & TikTok!',
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold"
          >
            <Activity size={14} />
            <span>{tr('إرسال حدث اختباري', 'Send Test Event')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Meta (Facebook / Instagram) Pixel ID
            </label>
            <input
              type="text"
              value={pixels.metaPixelId}
              onChange={(e) => setPixels({ ...pixels, metaPixelId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Meta Conversions API (CAPI) Access Token
            </label>
            <input
              type="password"
              value={pixels.metaCapiAccessToken}
              onChange={(e) => setPixels({ ...pixels, metaCapiAccessToken: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Google Analytics 4 (GA4 Measurement ID)
            </label>
            <input
              type="text"
              value={pixels.ga4MeasurementId}
              onChange={(e) => setPixels({ ...pixels, ga4MeasurementId: e.target.value })}
              placeholder="G-XXXXXXXXXX"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Google Ads Conversion ID
            </label>
            <input
              type="text"
              value={pixels.googleAdsId}
              onChange={(e) => setPixels({ ...pixels, googleAdsId: e.target.value })}
              placeholder="AW-XXXXXXXXX"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">TikTok Pixel ID</label>
            <input
              type="text"
              value={pixels.tiktokPixelId}
              onChange={(e) => setPixels({ ...pixels, tiktokPixelId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Snapchat Pixel ID</label>
            <input
              type="text"
              value={pixels.snapchatPixelId}
              onChange={(e) => setPixels({ ...pixels, snapchatPixelId: e.target.value })}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSavePixels}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
          >
            <CheckCircle2 size={15} />
            <span>{t(locale, 'common.save')}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
