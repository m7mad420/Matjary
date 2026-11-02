import { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  MapPin,
  PackageCheck,
  Plus,
  Printer,
  RefreshCw,
  Truck,
  X,
} from 'lucide-react';
import { t } from '@matjary/i18n';
import { egpToPiasters, formatEgp, piastersToEgp } from '@matjary/money';
import { EGYPTIAN_GOVERNORATES, getGovernorateById } from '@matjary/eg-geo';
import { canTransitionOrderStatus, type OrderStatus } from '@matjary/schemas';
import { useDashboard } from '../state/DashboardContext';
import type { DashboardOrder, ShippingZoneRule } from '../state/types';

export function ShippingView() {
  const {
    locale,
    tr,
    shippingZones,
    setShippingZones,
    orders,
    setOrders,
    storeSettings,
    updateStoreSettings,
    showToast,
  } = useDashboard();

  // Add / Edit Zone Modal (FR-SHP-001–003)
  const [zoneModalOpen, setZoneModalOpen] = useState(false);
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [zNameAr, setZNameAr] = useState('');
  const [zNameEn, setZNameEn] = useState('');
  const [zGovIds, setZGovIds] = useState<string[]>(['eg-cai', 'eg-giz']);
  const [zFlatEgp, setZFlatEgp] = useState('55');
  const [zFreeAboveEgp, setZFreeAboveEgp] = useState('1000');
  const [zExtraKgEgp, setZExtraKgEgp] = useState('10');
  const [zPerItemEgp, setZPerItemEgp] = useState('0');
  const [zEstAr, setZEstAr] = useState('١-٢ يوم عمل');
  const [zEstEn, setZEstEn] = useState('1-2 business days');
  const [zCod, setZCod] = useState(true);

  // Live Shipping Rate Simulator
  const [simGovId, setSimGovId] = useState('eg-cai');
  const [simSubtotalEgp, setSimSubtotalEgp] = useState('650');
  const [simWeightKg, setSimWeightKg] = useState('2.5');
  const [simItemCount, setSimItemCount] = useState('2');

  // Bosta AWB Label Print Modal (FR-SHP-007)
  const [labelOrder, setLabelOrder] = useState<DashboardOrder | null>(null);

  const simulatedFee = useMemo(() => {
    const zone =
      shippingZones.find((z) => z.governorateIds.includes(simGovId)) ?? shippingZones[0];
    if (!zone) return { feePiasters: 0, zoneName: '-', freeApplied: false };
    const subPiasters = egpToPiasters(Number(simSubtotalEgp) || 0);
    if (zone.freeShippingAbovePiasters && subPiasters >= zone.freeShippingAbovePiasters) {
      return {
        feePiasters: 0,
        zoneName: locale === 'ar' ? zone.nameAr : zone.nameEn,
        freeApplied: true,
      };
    }
    const extraKg = Math.max(0, Math.ceil((Number(simWeightKg) || 1) - 1));
    const items = Math.max(1, Math.round(Number(simItemCount) || 1));
    const total =
      zone.flatRatePiasters +
      extraKg * zone.extraKgRatePiasters +
      items * zone.perItemSurchargePiasters;
    return {
      feePiasters: total,
      zoneName: locale === 'ar' ? zone.nameAr : zone.nameEn,
      freeApplied: false,
    };
  }, [locale, shippingZones, simGovId, simItemCount, simSubtotalEgp, simWeightKg]);

  const openZoneModal = (zone?: ShippingZoneRule) => {
    if (zone) {
      setEditingZoneId(zone.id);
      setZNameAr(zone.nameAr);
      setZNameEn(zone.nameEn);
      setZGovIds(zone.governorateIds);
      setZFlatEgp(String(piastersToEgp(zone.flatRatePiasters)));
      setZFreeAboveEgp(
        zone.freeShippingAbovePiasters ? String(piastersToEgp(zone.freeShippingAbovePiasters)) : '',
      );
      setZExtraKgEgp(String(piastersToEgp(zone.extraKgRatePiasters)));
      setZPerItemEgp(String(piastersToEgp(zone.perItemSurchargePiasters)));
      setZEstAr(zone.estimatedDeliveryAr);
      setZEstEn(zone.estimatedDeliveryEn);
      setZCod(zone.codAvailable);
    } else {
      setEditingZoneId(null);
      setZNameAr('منطقة الساحل الشمالي الصيفية');
      setZNameEn('North Coast Summer Express');
      setZGovIds(['eg-mat']);
      setZFlatEgp('90');
      setZFreeAboveEgp('1500');
      setZExtraKgEgp('15');
      setZPerItemEgp('5');
      setZEstAr('٢-٣ أيام عمل');
      setZEstEn('2-3 business days');
      setZCod(true);
    }
    setZoneModalOpen(true);
  };

  const saveZoneRule = () => {
    if (zNameAr.trim().length < 2 || zGovIds.length === 0) {
      showToast('أدخل اسم المنطقة واختر محافظة واحدة على الأقل', 'Enter zone name & pick at least 1 governorate');
      return;
    }
    const rule: ShippingZoneRule = {
      id: editingZoneId ?? `zone-${Date.now()}`,
      nameAr: zNameAr.trim(),
      nameEn: zNameEn.trim() || zNameAr.trim(),
      governorateIds: zGovIds,
      flatRatePiasters: egpToPiasters(Math.max(0, Number(zFlatEgp) || 0)),
      freeShippingAbovePiasters: zFreeAboveEgp
        ? egpToPiasters(Math.max(1, Number(zFreeAboveEgp) || 0))
        : undefined,
      extraKgRatePiasters: egpToPiasters(Math.max(0, Number(zExtraKgEgp) || 0)),
      perItemSurchargePiasters: egpToPiasters(Math.max(0, Number(zPerItemEgp) || 0)),
      estimatedDeliveryAr: zEstAr,
      estimatedDeliveryEn: zEstEn,
      codAvailable: zCod,
    };

    if (editingZoneId) {
      setShippingZones((prev) => prev.map((z) => (z.id === editingZoneId ? rule : z)));
    } else {
      setShippingZones((prev) => [...prev, rule]);
    }
    setZoneModalOpen(false);
    showToast('تم حفظ قواعد تسعير منطقة الشحن', 'Shipping zone rate rule saved');
  };

  // Single / Bulk Bosta AWB Creation & Live Webhook Simulator (FR-SHP-005–008)
  const createBostaAwb = (order: DashboardOrder) => {
    const awb = order.bostaAwb ?? `BST-884${order.orderNumber}`;
    const nextSt: OrderStatus = canTransitionOrderStatus(order.status, 'shipped')
      ? 'shipped'
      : order.status;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              bostaAwb: awb,
              bostaCourierState: 'Pickup Scheduled (Bosta)',
              status: nextSt,
              timeline: [
                ...o.timeline,
                {
                  id: `ev-awb-${Date.now()}`,
                  timestamp: new Date().toISOString(),
                  actor: 'Bosta API',
                  titleAr: `إصدار بوليصة شحن بوسطة رقم ${awb}`,
                  titleEn: `Created Bosta AWB ${awb}`,
                },
              ],
            }
          : o,
      ),
    );
    showToast(`تم إصدار بوليصة بوسطة ${awb}`, `Generated Bosta AWB ${awb}`);
  };

  const createBulkAwbsForConfirmed = () => {
    let created = 0;
    setOrders((prev) =>
      prev.map((o) => {
        if (o.bostaAwb || !['confirmed', 'processing', 'ready_to_ship'].includes(o.status)) {
          return o;
        }
        created += 1;
        const awb = `BST-884${o.orderNumber}`;
        return {
          ...o,
          bostaAwb: awb,
          bostaCourierState: 'Pickup Scheduled (Bulk)',
          status: 'shipped',
          timeline: [
            ...o.timeline,
            {
              id: `ev-bblk-${Date.now()}-${o.id}`,
              timestamp: new Date().toISOString(),
              actor: 'Bosta Bulk AWB',
              titleAr: `إصدار جماعي لبوليصة بوسطة ${awb}`,
              titleEn: `Bulk generated Bosta AWB ${awb}`,
            },
          ],
        };
      }),
    );
    showToast(`تم إصدار ${created} بوالص شحن جماعية`, `Bulk created ${created} Bosta AWBs`);
  };

  const simulateBostaCourierWebhook = (
    order: DashboardOrder,
    webhookStage: 'out_for_delivery' | 'delivered' | 'failed_attempt',
  ) => {
    const stageLabels = {
      out_for_delivery: 'Out for Delivery — Courier En Route',
      delivered: 'Delivered & COD Collected',
      failed_attempt: 'Failed Delivery Attempt — Customer Unreachable',
    };
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              status: canTransitionOrderStatus(o.status, webhookStage) ? webhookStage : o.status,
              bostaCourierState: stageLabels[webhookStage],
              paymentStatus:
                webhookStage === 'delivered' && o.paymentMethod === 'cod'
                  ? 'cod_collected'
                  : o.paymentStatus,
              timeline: [
                ...o.timeline,
                {
                  id: `ev-wh-${Date.now()}`,
                  timestamp: new Date().toISOString(),
                  actor: 'Bosta Webhook',
                  titleAr: `تحديث تلقائي من بوسطة: ${t('ar', `common.status.${webhookStage}`)}`,
                  titleEn: `Bosta Webhook Update: ${stageLabels[webhookStage]}`,
                },
              ],
            }
          : o,
      ),
    );
    showToast(
      `تحديث بوسطة للطلب #${order.orderNumber}: ${t('ar', `common.status.${webhookStage}`)}`,
      `Bosta webhook simulated: ${stageLabels[webhookStage]}`,
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {tr('الشحن للمحافظات الـ ٢٧ والربط مع بوسطة (FR-SHP-001–008)', 'Shipping Zones & Bosta Courier Integration')}
          </h2>
          <p className="text-xs text-slate-500">
            {tr(
              'تسعير بالمحافظة والوزن والشحن المجاني، استلام من الفرع، وإصدار وطباعة بوالص بوسطة',
              '27-governorate zone rates, weight/item surcharges, pickup toggles & Bosta AWB labels',
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openZoneModal()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold w-fit"
        >
          <Plus size={15} />
          <span>{tr('إضافة نطاق شحن جديد', 'Add Shipping Zone')}</span>
        </button>
      </div>

      {/* Shipping Zones Grid + Live Rate Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-3">
          {shippingZones.map((zone) => (
            <div
              key={zone.id}
              className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <MapPin size={16} className="text-emerald-600" />
                  <h3 className="font-bold text-sm text-slate-900">
                    {locale === 'ar' ? zone.nameAr : zone.nameEn}
                  </h3>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {zone.governorateIds.length} {tr('محافظات', 'Govs')}
                  </span>
                  {zone.codAvailable ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      COD ✓
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      {tr('دفع مسبق فقط', 'Prepaid Only')}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600">
                  {tr('أساسي:', 'Flat:')} <strong>{formatEgp(zone.flatRatePiasters, locale)}</strong>
                  {zone.freeShippingAbovePiasters && (
                    <>
                      {' '}
                      • {tr('شحن مجاني فوق:', 'Free above:')}{' '}
                      <strong className="text-emerald-700">
                        {formatEgp(zone.freeShippingAbovePiasters, locale)}
                      </strong>
                    </>
                  )}
                  {' '}
                  • +{formatEgp(zone.extraKgRatePiasters, locale)}/{tr('كجم إضافي', 'extra kg')}
                  {zone.perItemSurchargePiasters > 0 && (
                    <>
                      {' '}
                      • +{formatEgp(zone.perItemSurchargePiasters, locale)}/{tr('قطعة', 'item')}
                    </>
                  )}
                </p>

                <p className="text-[11px] text-slate-400">
                  {tr('مدة التوصيل:', 'ETA:')}{' '}
                  {locale === 'ar' ? zone.estimatedDeliveryAr : zone.estimatedDeliveryEn}
                </p>
              </div>

              <button
                type="button"
                onClick={() => openZoneModal(zone)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 shrink-0"
              >
                {t(locale, 'common.edit')}
              </button>
            </div>
          ))}
        </div>

        {/* Live Shipping Calculator + Self-Delivery & Pickup Toggles (FR-SHP-004) */}
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
              <Calculator size={17} className="text-emerald-600" />
              <h3>{tr('حاسبة تكلفة الشحن الفورية', 'Live Shipping Rate Simulator')}</h3>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {tr('المحافظة', 'Governorate')}
              </label>
              <select
                value={simGovId}
                onChange={(e) => setSimGovId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              >
                {EGYPTIAN_GOVERNORATES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {locale === 'ar' ? g.nameAr : g.nameEn} ({g.bostaZoneCode})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  {tr('السلة (ج.م)', 'Cart EGP')}
                </label>
                <input
                  type="number"
                  value={simSubtotalEgp}
                  onChange={(e) => setSimSubtotalEgp(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  {tr('الوزن (كجم)', 'Weight kg')}
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={simWeightKg}
                  onChange={(e) => setSimWeightKg(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  {tr('القطع', 'Items')}
                </label>
                <input
                  type="number"
                  value={simItemCount}
                  onChange={(e) => setSimItemCount(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-emerald-800 block">{simulatedFee.zoneName}</span>
                {simulatedFee.freeApplied && (
                  <span className="text-[10px] font-bold text-emerald-700">
                    🎉 {tr('تجاوز حد الشحن المجاني!', 'Free shipping threshold met!')}
                  </span>
                )}
              </div>
              <span className="text-lg font-extrabold text-emerald-900">
                {simulatedFee.feePiasters === 0
                  ? tr('مجاناً', 'FREE')
                  : formatEgp(simulatedFee.feePiasters, locale)}
              </span>
            </div>
          </div>

          {/* Self-Delivery & Store Pickup (FR-SHP-004) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="font-bold text-sm text-slate-900">
              {tr('التوصيل الذاتي والاستلام من الفرع (FR-SHP-004)', 'Self-Delivery & In-Store Pickup (FR-SHP-004)')}
            </h3>

            <label className="flex items-center justify-between text-xs font-bold text-slate-800 cursor-pointer">
              <span>{tr('تفعيل مناديب التوصيل الخاصين بالمتجر', 'Merchant Self-Delivery Fleet')}</span>
              <input
                type="checkbox"
                checked={storeSettings.selfDeliveryEnabled}
                onChange={(e) => updateStoreSettings({ selfDeliveryEnabled: e.target.checked })}
                className="w-4 h-4 rounded text-emerald-600"
              />
            </label>

            <label className="flex items-center justify-between text-xs font-bold text-slate-800 cursor-pointer">
              <span>{tr('تفعيل الاستلام المجاني من الفرع', 'Free In-Store Pickup')}</span>
              <input
                type="checkbox"
                checked={storeSettings.storePickupEnabled}
                onChange={(e) => updateStoreSettings({ storePickupEnabled: e.target.checked })}
                className="w-4 h-4 rounded text-emerald-600"
              />
            </label>

            {storeSettings.storePickupEnabled && (
              <input
                type="text"
                value={
                  locale === 'ar' ? storeSettings.pickupAddressAr : storeSettings.pickupAddressEn
                }
                onChange={(e) =>
                  updateStoreSettings(
                    locale === 'ar'
                      ? { pickupAddressAr: e.target.value }
                      : { pickupAddressEn: e.target.value },
                  )
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            )}
          </div>
        </div>
      </div>

      {/* BOSTA COURIER INTEGRATION CARD (FR-SHP-005–008) */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-red-600 text-white flex items-center justify-center font-extrabold text-sm">
              Bosta
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base text-slate-900">
                  {tr('ربط شركة الشحن بوسطة (Bosta Egypt API — FR-SHP-005–008)', 'Bosta Egypt Courier Adapter (FR-SHP-005–008)')}
                </h3>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    storeSettings.bostaConnected
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {storeSettings.bostaConnected ? tr('متصل • Webhooks نشطة', 'Connected • Live') : 'Disconnected'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {tr(
                  'إصدار بوالص AWB فردية وجماعية، تحصيل COD وتسوية بنكية، وتحديث لحظي لحالة الشحنة',
                  'Single/bulk AWB generation, COD cash collection & live status webhook sync',
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={createBulkAwbsForConfirmed}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
          >
            <Truck size={15} />
            <span>{tr('إصدار جماعي لبوالص الطلبات المؤكدة', 'Bulk Create AWBs for Confirmed Orders')}</span>
          </button>
        </div>

        {/* Bosta API Credentials Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Bosta API Key</label>
            <input
              type="password"
              value={storeSettings.bostaApiKey}
              onChange={(e) => updateStoreSettings({ bostaApiKey: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Business ID</label>
            <input
              type="text"
              value={storeSettings.bostaBusinessId}
              onChange={(e) => updateStoreSettings({ bostaBusinessId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                updateStoreSettings({ bostaConnected: true });
                showToast('تم التحقق من اتصال Bosta API بنجاح!', 'Bosta API credentials verified!');
              }}
              className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 size={14} />
              <span>{tr('حفظ واختبار الربط', 'Verify & Save Bosta Key')}</span>
            </button>
          </div>
        </div>

        {/* Orders Shipments & Live Courier Simulation Table */}
        <div className="overflow-x-auto pt-2">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="p-3 text-start">{tr('الطلب والعميل', 'Order & Recipient')}</th>
                <th className="p-3 text-start">{tr('منطقة بوسطة', 'Bosta Zone')}</th>
                <th className="p-3 text-start">{tr('تحصيل COD', 'COD Amount')}</th>
                <th className="p-3 text-start">{tr('رقم البوليصة وحالة المندوب', 'AWB & Courier State')}</th>
                <th className="p-3 text-end">{tr('إصدار / طباعة / محاكاة التتبع', 'AWB / Label / Webhook Sim')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders
                .filter((o) => o.status !== 'cancelled')
                .map((ord) => {
                  const gov = getGovernorateById(ord.governorateId);
                  return (
                    <tr key={ord.id} className="hover:bg-slate-50/70">
                      <td className="p-3">
                        <span className="font-extrabold text-slate-900">#{ord.orderNumber}</span> •{' '}
                        <span className="font-semibold">{ord.customerName}</span>
                      </td>
                      <td className="p-3 font-mono">
                        {gov?.bostaZoneCode ?? 'EG-01'} ({gov ? (locale === 'ar' ? gov.nameAr : gov.nameEn) : ''})
                      </td>
                      <td className="p-3 font-bold">
                        {ord.paymentMethod === 'cod'
                          ? formatEgp(ord.totalPiasters, locale)
                          : tr('مدفوع مسبقاً (0 ج.م)', 'Prepaid (0 EGP)')}
                      </td>
                      <td className="p-3">
                        {ord.bostaAwb ? (
                          <div>
                            <span className="font-mono font-extrabold text-indigo-700">{ord.bostaAwb}</span>
                            <span className="block text-[11px] text-slate-500">
                              {ord.bostaCourierState ?? t(locale, `common.status.${ord.status}`)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400">{tr('لم تصدر بوليصة بعد', 'No AWB yet')}</span>
                        )}
                      </td>
                      <td className="p-3 text-end">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {!ord.bostaAwb ? (
                            <button
                              type="button"
                              onClick={() => createBostaAwb(ord)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-bold"
                            >
                              {tr('إصدار AWB', 'Create AWB')}
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => setLabelOrder(ord)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold inline-flex items-center gap-1"
                              >
                                <Printer size={12} />
                                <span>{tr('بوليصة', 'Label')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => simulateBostaCourierWebhook(ord, 'out_for_delivery')}
                                className="px-2 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold inline-flex items-center gap-1"
                                title="Simulate Out for Delivery"
                              >
                                <RefreshCw size={11} />
                                <span>{tr('خرج للتوصيل', 'Out')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => simulateBostaCourierWebhook(ord, 'delivered')}
                                className="px-2 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold inline-flex items-center gap-1"
                                title="Simulate Delivered"
                              >
                                <PackageCheck size={12} />
                                <span>{tr('تم التسليم', 'Delivered')}</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </section>

      {/* SHIPPING ZONE EDITOR MODAL */}
      {zoneModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-sm text-slate-900">
                {tr('إعداد نطاق وقواعد تسعير الشحن (FR-SHP-001–003)', 'Configure Governorate Shipping Zone')}
              </h3>
              <button
                type="button"
                onClick={() => setZoneModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('اسم النطاق (عربي) *', 'Zone Name (Arabic) *')}
                </label>
                <input
                  type="text"
                  value={zNameAr}
                  onChange={(e) => setZNameAr(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('اسم النطاق (إنجليزي)', 'Zone Name (English)')}
                </label>
                <input
                  type="text"
                  value={zNameEn}
                  onChange={(e) => setZNameEn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {tr('المحافظات المشمولة في هذا النطاق:', 'Governorates in Zone:')}
              </label>
              <div className="max-h-36 overflow-y-auto p-2.5 rounded-xl border border-slate-200 grid grid-cols-2 sm:grid-cols-3 gap-1.5 bg-slate-50">
                {EGYPTIAN_GOVERNORATES.map((g) => {
                  const checked = zGovIds.includes(g.id);
                  return (
                    <label key={g.id} className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setZGovIds((prev) =>
                            e.target.checked ? [...prev, g.id] : prev.filter((id) => id !== g.id),
                          )
                        }
                        className="rounded text-emerald-600"
                      />
                      <span>{locale === 'ar' ? g.nameAr : g.nameEn}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {tr('سعر ثابت (ج.م)', 'Flat Rate EGP')}
                </label>
                <input
                  type="number"
                  value={zFlatEgp}
                  onChange={(e) => setZFlatEgp(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {tr('مجاني فوق (ج.م)', 'Free Above EGP')}
                </label>
                <input
                  type="number"
                  value={zFreeAboveEgp}
                  onChange={(e) => setZFreeAboveEgp(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {tr('كجم إضافي (ج.م)', 'Extra KG EGP')}
                </label>
                <input
                  type="number"
                  value={zExtraKgEgp}
                  onChange={(e) => setZExtraKgEgp(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {tr('لكل قطعة (ج.م)', 'Per Item EGP')}
                </label>
                <input
                  type="number"
                  value={zPerItemEgp}
                  onChange={(e) => setZPerItemEgp(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
              <input
                type="checkbox"
                checked={zCod}
                onChange={(e) => setZCod(e.target.checked)}
                className="rounded text-emerald-600"
              />
              <span>{tr('تفعيل الدفع عند الاستلام (COD) لهذه المحافظات', 'Allow Cash on Delivery (COD) in this zone')}</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setZoneModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              >
                {t(locale, 'common.cancel')}
              </button>
              <button
                type="button"
                onClick={saveZoneRule}
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                {t(locale, 'common.save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINTABLE BOSTA AWB SHIPPING LABEL MODAL (FR-SHP-007) */}
      {labelOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between no-print">
              <h3 className="font-extrabold text-sm text-slate-900">
                {tr('طباعة بوليصة شحن بوسطة (AWB Label)', 'Print Bosta AWB Shipping Label')}
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                >
                  <Printer size={13} />
                  <span>{t(locale, 'common.print')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLabelOrder(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div
              id="matjary-printable-area"
              className="border-2 border-slate-900 p-4 rounded-xl space-y-3 text-slate-900 font-mono text-xs"
            >
              <div className="flex justify-between items-center border-b-2 border-slate-900 pb-2">
                <span className="font-extrabold text-base">BOSTA EGYPT</span>
                <span className="font-extrabold text-sm bg-slate-900 text-white px-2 py-0.5">
                  {getGovernorateById(labelOrder.governorateId)?.bostaZoneCode ?? 'EG-01'}
                </span>
              </div>

              <div className="text-center py-2 border-b border-slate-300">
                <div className="tracking-[0.25em] font-extrabold text-lg">|||| |||| || |||| ||||</div>
                <p className="font-extrabold text-sm mt-1">{labelOrder.bostaAwb}</p>
              </div>

              <div className="space-y-1 font-sans">
                <p className="font-bold text-xs text-slate-500">{tr('المرسل إليه:', 'RECIPIENT:')}</p>
                <p className="font-extrabold text-sm">{labelOrder.customerName}</p>
                <p className="font-mono font-bold">{labelOrder.customerPhone}</p>
                <p>
                  {getGovernorateById(labelOrder.governorateId)?.nameAr} — {labelOrder.streetAddress}
                </p>
              </div>

              <div className="p-2.5 bg-slate-100 border border-slate-400 flex justify-between items-center font-sans">
                <span className="font-extrabold">{tr('المطلوب تحصيله COD:', 'COD TO COLLECT:')}</span>
                <span className="font-extrabold text-base">
                  {labelOrder.paymentMethod === 'cod'
                    ? formatEgp(labelOrder.totalPiasters, locale)
                    : '0.00 EGP (PREPAID)'}
                </span>
              </div>

              <p className="text-[10px] text-slate-500 font-sans">
                Sender: {storeSettings.storeNameAr} • Order #{labelOrder.orderNumber}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
