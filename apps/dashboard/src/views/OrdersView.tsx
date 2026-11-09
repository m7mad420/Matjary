import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { formatCairoDateTime, t } from '@matjary/i18n';
import { calculateVatPiasters, egpToPiasters, formatEgp, piastersToEgp } from '@matjary/money';
import {
  EGYPTIAN_GOVERNORATES,
  fuzzyArabicMatch,
  getCityById,
  getGovernorateById,
  isValidEgyptianPhone,
  normalizeEgyptianPhone,
} from '@matjary/eg-geo';
import {
  ALLOWED_ORDER_TRANSITIONS,
  OrderStatuses,
  canTransitionOrderStatus,
  type OrderStatus,
} from '@matjary/schemas';
import { useDashboard } from '../state/DashboardContext';
import type { DashboardOrder, OrderLineItem, OrderSource, PaymentMethodType } from '../state/types';
import { downloadCsvFile } from '../utils/csv';

export function OrdersView() {
  const {
    locale,
    tr,
    orders,
    setOrders,
    products,
    adjustVariantStock,
    upsertCustomerByPhone,
    storeSettings,
    showToast,
    appendAuditLog,
    updateOrderStatusInApi,
  } = useDashboard();

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [govFilter, setGovFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Active drawer / modals
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [printOrders, setPrintOrders] = useState<DashboardOrder[] | null>(null);
  const [printFormat, setPrintFormat] = useState<'a4' | 'thermal80' | 'packing_slip'>('a4');

  // Pre-shipment edit state inside Order Detail Drawer (FR-ORD-006)
  const [isEditingOrder, setIsEditingOrder] = useState(false);
  const [editItems, setEditItems] = useState<OrderLineItem[]>([]);
  const [editGovId, setEditGovId] = useState('eg-cai');
  const [editCityId, setEditCityId] = useState('cai-maadi');
  const [editStreet, setEditStreet] = useState('');
  const [editShippingEgp, setEditShippingEgp] = useState('55');
  const [editDiscountEgp, setEditDiscountEgp] = useState('0');

  // Cancel modal inside Drawer (FR-ORD-008)
  const [cancelReason, setCancelReason] = useState('');
  const [cancelRestock, setCancelRestock] = useState(true);
  const [showCancelBox, setShowCancelBox] = useState(false);

  // Manual Order form state (FR-ORD-007)
  const [moSource, setMoSource] = useState<OrderSource>('whatsapp');
  const [moName, setMoName] = useState('');
  const [moPhone, setMoPhone] = useState('');
  const [moGov, setMoGov] = useState('eg-cai');
  const [moCity, setMoCity] = useState('cai-nasr-city');
  const [moStreet, setMoStreet] = useState('');
  const [moPayment, setMoPayment] = useState<PaymentMethodType>('cod');
  const [moShippingEgp, setMoShippingEgp] = useState('55');
  const [moDiscountEgp, setMoDiscountEgp] = useState('0');
  const [moItems, setMoItems] = useState<Array<{ variantId: string; quantity: number }>>(() => {
    const firstVar = products[0]?.variants[0]?.id ?? 'var-101';
    return [{ variantId: firstVar, quantity: 1 }];
  });

  const allVariantCatalog = useMemo(
    () =>
      products.flatMap((p) =>
        p.variants.map((v) => ({
          variant: v,
          product: p,
          labelAr: `${p.titleAr} (${Object.values(v.options).join(' / ') || v.sku})`,
          labelEn: `${p.titleEn || p.titleAr} (${Object.values(v.options).join(' / ') || v.sku})`,
        })),
      ),
    [products],
  );

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim();
    const normPhoneQuery = q.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/\D/g, '');
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (paymentFilter !== 'all' && o.paymentMethod !== paymentFilter) return false;
      if (govFilter !== 'all' && o.governorateId !== govFilter) return false;
      if (sourceFilter !== 'all' && o.source !== sourceFilter) return false;
      if (!q) return true;
      if (o.orderNumber.includes(q)) return true;
      if (normPhoneQuery.length >= 3 && o.customerPhone.includes(normPhoneQuery)) return true;
      return fuzzyArabicMatch(o.customerName, q);
    });
  }, [govFilter, orders, paymentFilter, searchQuery, sourceFilter, statusFilter]);

  const activeOrder = useMemo(
    () => orders.find((o) => o.id === activeOrderId) ?? null,
    [activeOrderId, orders],
  );

  const preShipmentEditableStatuses: OrderStatus[] = [
    'pending_payment',
    'pending_confirmation',
    'new',
    'confirmed',
    'processing',
    'ready_to_ship',
  ];

  const openOrderDrawer = (order: DashboardOrder) => {
    setActiveOrderId(order.id);
    setIsEditingOrder(false);
    setShowCancelBox(false);
    setCancelReason('');
  };

  const startPreShipmentEdit = (order: DashboardOrder) => {
    setEditItems(order.items.map((it) => ({ ...it })));
    setEditGovId(order.governorateId);
    setEditCityId(order.cityId);
    setEditStreet(order.streetAddress);
    setEditShippingEgp(String(piastersToEgp(order.shippingPiasters)));
    setEditDiscountEgp(String(piastersToEgp(order.discountPiasters)));
    setIsEditingOrder(true);
  };

  const savePreShipmentEdit = () => {
    if (!activeOrder || editItems.length === 0) return;
    const subtotal = editItems.reduce((s, it) => s + it.unitPricePiasters * it.quantity, 0);
    const shipping = egpToPiasters(Math.max(0, Number(editShippingEgp) || 0));
    const discount = Math.min(subtotal + shipping, egpToPiasters(Math.max(0, Number(editDiscountEgp) || 0)));
    const rawTotal = Math.max(0, subtotal + shipping - discount);
    const vatCalc = calculateVatPiasters(
      rawTotal,
      storeSettings.vatRatePercent,
      storeSettings.pricesIncludeVat,
    );
    const finalTotal = storeSettings.pricesIncludeVat ? rawTotal : vatCalc.grossAmountPiasters;

    setOrders((prev) =>
      prev.map((o) =>
        o.id === activeOrder.id
          ? {
              ...o,
              items: editItems,
              governorateId: editGovId,
              cityId: editCityId,
              streetAddress: editStreet,
              subtotalPiasters: subtotal,
              shippingPiasters: shipping,
              discountPiasters: discount,
              vatPiasters: vatCalc.vatPiasters,
              totalPiasters: finalTotal,
              timeline: [
                ...o.timeline,
                {
                  id: `ev-edit-${Date.now()}`,
                  timestamp: new Date().toISOString(),
                  actor: 'أحمد محمود (المالك)',
                  titleAr: `تعديل بيانات الطلب قبل الشحن — الإجمالي الجديد ${formatEgp(finalTotal, 'ar')}`,
                  titleEn: `Edited order pre-shipment — New total ${formatEgp(finalTotal, 'en')}`,
                },
              ],
            }
          : o,
      ),
    );
    setIsEditingOrder(false);
    showToast('تم حفظ تعديلات الطلب وإعادة حساب الإجمالي والضريبة', 'Order updated & totals recalculated');
  };

  const transitionOrderStatus = (order: DashboardOrder, nextStatus: OrderStatus) => {
    if (!canTransitionOrderStatus(order.status, nextStatus)) {
      showToast('انتقال الحالة غير مسموح وفق دورة حياة الطلب', 'Invalid order status transition');
      return;
    }
    if (nextStatus === 'cancelled') {
      setShowCancelBox(true);
      return;
    }

    const autoAwb =
      nextStatus === 'shipped' && !order.bostaAwb ? `BST-884${order.orderNumber}` : order.bostaAwb;

    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              status: nextStatus,
              bostaAwb: autoAwb,
              paymentStatus:
                nextStatus === 'delivered' && o.paymentMethod === 'cod'
                  ? 'cod_collected'
                  : o.paymentStatus,
              timeline: [
                ...o.timeline,
                {
                  id: `ev-st-${Date.now()}`,
                  timestamp: new Date().toISOString(),
                  actor: 'أحمد محمود (المالك)',
                  titleAr: `تغيير حالة الطلب إلى: ${t('ar', `common.status.${nextStatus}`)}`,
                  titleEn: `Status transitioned to: ${t('en', `common.status.${nextStatus}`)}`,
                },
              ],
            }
          : o,
      ),
    );
    // Sync order transition with database API
    updateOrderStatusInApi(order.id, nextStatus);
    showToast(
      `تم تحديث حالة الطلب #${order.orderNumber} إلى ${t('ar', `common.status.${nextStatus}`)}`,
      `Order #${order.orderNumber} updated to ${t('en', `common.status.${nextStatus}`)}`,
    );
  };

  const confirmCancelOrder = () => {
    if (!activeOrder) return;
    if (cancelReason.trim().length < 3) {
      showToast('يرجى إدخال سبب الإلغاء', 'Please provide a cancellation reason');
      return;
    }

    if (cancelRestock) {
      activeOrder.items.forEach((it) => {
        adjustVariantStock(
          it.variantId,
          it.quantity,
          'order_restocked',
          `إرجاع مخزون لإلغاء الطلب #${activeOrder.orderNumber}`,
        );
      });
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === activeOrder.id
          ? {
              ...o,
              status: 'cancelled',
              cancellationReason: cancelReason.trim(),
              timeline: [
                ...o.timeline,
                {
                  id: `ev-cnl-${Date.now()}`,
                  timestamp: new Date().toISOString(),
                  actor: 'أحمد محمود (المالك)',
                  titleAr: `تم إلغاء الطلب — السبب: ${cancelReason.trim()} ${
                    cancelRestock ? '(تمت إعادة الكميات للمخزون)' : ''
                  }`,
                  titleEn: `Order cancelled — Reason: ${cancelReason.trim()} ${
                    cancelRestock ? '(Items restocked)' : ''
                  }`,
                },
              ],
            }
          : o,
      ),
    );
    appendAuditLog(
      `إلغاء الطلب #${activeOrder.orderNumber} (${cancelReason.trim()})`,
      `Cancelled order #${activeOrder.orderNumber} (${cancelReason.trim()})`,
      'orders',
    );
    setShowCancelBox(false);
    showToast('تم إلغاء الطلب وتحديث سجل المخزون', 'Order cancelled and stock updated');
  };

  // InstaPay Manual Verification (FR-PAY-008)
  const handleInstapayVerify = (order: DashboardOrder, approved: boolean) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              paymentStatus: approved ? 'paid' : 'failed',
              status: approved && o.status === 'pending_payment' ? 'confirmed' : o.status,
              timeline: [
                ...o.timeline,
                {
                  id: `ev-ipa-${Date.now()}`,
                  timestamp: new Date().toISOString(),
                  actor: 'أحمد محمود (المالك)',
                  titleAr: approved
                    ? `تمت مطابقة وتأكيد إيصال إنستاباي (${o.instapayReference ?? 'IPA'})`
                    : 'تم رفض إيصال إنستاباي ومطالبة العميل بإعادة الإرفاق',
                  titleEn: approved
                    ? `Verified InstaPay transfer receipt (${o.instapayReference ?? 'IPA'})`
                    : 'Rejected InstaPay receipt — customer notified',
                },
              ],
            }
          : o,
      ),
    );
    showToast(
      approved ? 'تم اعتماد دفعة إنستاباي وتأكيد الطلب!' : 'تم رفض إيصال إنستاباي',
      approved ? 'InstaPay payment verified & order confirmed!' : 'InstaPay receipt rejected',
    );
  };

  // Bulk Actions (Confirm, Create Bosta AWB, Print, Export CSV FR-ORD-014)
  const handleBulkConfirm = () => {
    let count = 0;
    setOrders((prev) =>
      prev.map((o) => {
        if (!selectedIds.includes(o.id) || !canTransitionOrderStatus(o.status, 'confirmed')) return o;
        count += 1;
        return {
          ...o,
          status: 'confirmed',
          timeline: [
            ...o.timeline,
            {
              id: `ev-blk-${Date.now()}-${o.id}`,
              timestamp: new Date().toISOString(),
              actor: 'إجراء جماعي',
              titleAr: 'تم تأكيد الطلب ضمن إجراء جماعي',
              titleEn: 'Bulk confirmed order',
            },
          ],
        };
      }),
    );
    setSelectedIds([]);
    showToast(`تم تأكيد ${count} طلبات بنجاح`, `Bulk confirmed ${count} orders`);
  };

  const handleBulkBostaShipment = () => {
    let count = 0;
    setOrders((prev) =>
      prev.map((o) => {
        if (!selectedIds.includes(o.id) || o.status === 'cancelled') return o;
        count += 1;
        const awb = o.bostaAwb ?? `BST-884${o.orderNumber}`;
        const nextSt = canTransitionOrderStatus(o.status, 'shipped') ? 'shipped' : o.status;
        return {
          ...o,
          status: nextSt,
          bostaAwb: awb,
          bostaCourierState: 'Pickup Requested — Bosta API',
          timeline: [
            ...o.timeline,
            {
              id: `ev-bst-${Date.now()}-${o.id}`,
              timestamp: new Date().toISOString(),
              actor: 'Bosta Integration',
              titleAr: `تم إصدار بوليصة شحن بوسطة رقم ${awb}`,
              titleEn: `Generated Bosta AWB ${awb}`,
            },
          ],
        };
      }),
    );
    setSelectedIds([]);
    showToast(`تم إصدار ${count} بوليصة شحن بوسطة`, `Created ${count} Bosta AWB shipments`);
  };

  const handleExportCsv = () => {
    const targetList =
      selectedIds.length > 0 ? orders.filter((o) => selectedIds.includes(o.id)) : filteredOrders;
    downloadCsvFile(
      `matjary-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Order #',
        'Cairo Timestamp',
        'Customer Name',
        'Phone E.164',
        'Governorate',
        'Source',
        'Status',
        'Payment Method',
        'Payment Status',
        'Total EGP',
        'Bosta AWB',
      ],
      targetList.map((o) => [
        o.orderNumber,
        formatCairoDateTime(o.createdAt, 'en'),
        o.customerName,
        o.customerPhone,
        getGovernorateById(o.governorateId)?.nameEn ?? o.governorateId,
        o.source,
        o.status,
        o.paymentMethod,
        o.paymentStatus,
        piastersToEgp(o.totalPiasters).toFixed(2),
        o.bostaAwb ?? '',
      ]),
    );
    showToast('تم تصدير ملف الطلبات CSV بتوقيت القاهرة', 'Exported Orders CSV (Africa/Cairo)');
  };

  // Submit Create Manual Order (FR-ORD-007)
  const handleCreateManualOrder = () => {
    if (moName.trim().length < 2 || !isValidEgyptianPhone(moPhone) || moStreet.trim().length < 4) {
      showToast(
        'يرجى إدخال اسم العميل ورقم موبايل مصري صحيح والعنوان بالتفصيل',
        'Enter valid customer name, Egyptian phone, and street address',
      );
      return;
    }
    const e164 = normalizeEgyptianPhone(moPhone)!;
    const builtItems: OrderLineItem[] = moItems
      .map((row) => {
        const found = allVariantCatalog.find((c) => c.variant.id === row.variantId);
        if (!found) return null;
        return {
          variantId: found.variant.id,
          productId: found.product.id,
          titleAr: found.product.titleAr,
          titleEn: found.product.titleEn,
          variantLabel: Object.values(found.variant.options).join(' / ') || found.variant.sku,
          sku: found.variant.sku,
          quantity: Math.max(1, row.quantity),
          unitPricePiasters: found.variant.pricePiasters,
          weightGrams: found.variant.weightGrams,
        };
      })
      .filter((x): x is OrderLineItem => x !== null);

    if (builtItems.length === 0) return;

    const subtotal = builtItems.reduce((s, it) => s + it.unitPricePiasters * it.quantity, 0);
    const shipping = egpToPiasters(Math.max(0, Number(moShippingEgp) || 0));
    const discount = egpToPiasters(Math.max(0, Number(moDiscountEgp) || 0));
    const rawTotal = Math.max(0, subtotal + shipping - discount);
    const vatCalc = calculateVatPiasters(
      rawTotal,
      storeSettings.vatRatePercent,
      storeSettings.pricesIncludeVat,
    );
    const total = storeSettings.pricesIncludeVat ? rawTotal : vatCalc.grossAmountPiasters;

    const nextNum = String(1045 + orders.length);
    const now = new Date().toISOString();

    const created: DashboardOrder = {
      id: `ord-man-${Date.now()}`,
      orderNumber: nextNum,
      createdAt: now,
      source: moSource,
      status: moPayment === 'instapay_manual' ? 'pending_payment' : 'confirmed',
      paymentMethod: moPayment,
      paymentStatus:
        moPayment === 'cod'
          ? 'cod_pending'
          : moPayment === 'instapay_manual'
            ? 'awaiting_manual_verification'
            : 'paid',
      customerName: moName.trim(),
      customerPhone: e164,
      governorateId: moGov,
      cityId: moCity,
      streetAddress: moStreet.trim(),
      items: builtItems,
      subtotalPiasters: subtotal,
      shippingPiasters: shipping,
      discountPiasters: discount,
      vatPiasters: vatCalc.vatPiasters,
      totalPiasters: total,
      instapaySenderHandle: moPayment === 'instapay_manual' ? 'customer@instapay' : undefined,
      instapayReference: moPayment === 'instapay_manual' ? `IPN-${nextNum}` : undefined,
      timeline: [
        {
          id: `ev-man-${Date.now()}`,
          timestamp: now,
          actor: 'أحمد محمود (المالك)',
          titleAr: `تم إنشاء طلب يدوي من قناة (${moSource.toUpperCase()})`,
          titleEn: `Manual order created from ${moSource.toUpperCase()} channel`,
        },
      ],
    };

    setOrders((prev) => [created, ...prev]);
    builtItems.forEach((it) => {
      adjustVariantStock(it.variantId, -it.quantity, 'order_placed', `حجز للطلب اليدوي #${nextNum}`);
    });
    upsertCustomerByPhone({
      rawPhone: e164,
      fullName: moName.trim(),
      governorateId: moGov,
      cityId: moCity,
    });

    setManualModalOpen(false);
    setMoName('');
    setMoPhone('');
    setMoStreet('');
    showToast(`تم تسجيل الطلب اليدوي #${nextNum} بنجاح!`, `Manual Order #${nextNum} created!`);
  };

  return (
    <div className="space-y-5">
      {/* Header & Primary Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {tr('إدارة الطلبات والفواتير والشحنات', 'Orders & Fulfilment Management')}
          </h2>
          <p className="text-xs text-slate-500">
            {tr(
              'بحث ذكي، طلبات السوشيال ميديا اليدوية، مطابقة إنستاباي، وطباعة فواتير A4 و 80mm حرارية',
              'Search, manual social orders, InstaPay verification, state transitions & A4/80mm thermal printing',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            <Download size={15} />
            <span>{t(locale, 'common.exportCsv')}</span>
          </button>
          <button
            type="button"
            onClick={() => setManualModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
          >
            <Plus size={16} />
            <span>{tr('إنشاء طلب يدوي (واتساب/إنستجرام)', 'Create Manual Order')}</span>
          </button>
        </div>
      </div>

      {/* Search & Multi-Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="relative">
          <Search size={17} className="absolute top-3 start-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr(
              'ابحث برقم الطلب (#1044)، اسم العميل، أو رقم الموبايل (010 / ٠١٠)...',
              'Search by order #, customer name, or phone...',
            )}
            className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
          >
            <option value="all">{tr('كل الحالات', 'All Statuses')}</option>
            {OrderStatuses.map((st) => (
              <option key={st} value={st}>
                {t(locale, `common.status.${st}`)}
              </option>
            ))}
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
          >
            <option value="all">{tr('كل طرق الدفع', 'All Payment Methods')}</option>
            <option value="cod">COD (الدفع عند الاستلام)</option>
            <option value="instapay_manual">InstaPay (إنستاباي)</option>
            <option value="card">Card / Meeza (بطاقة وميزة)</option>
            <option value="wallet">Mobile Wallet (فودافون كاش)</option>
            <option value="fawry">Fawry (فوري)</option>
          </select>

          <select
            value={govFilter}
            onChange={(e) => setGovFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
          >
            <option value="all">{tr('كل المحافظات (٢٧)', 'All 27 Governorates')}</option>
            {EGYPTIAN_GOVERNORATES.map((g) => (
              <option key={g.id} value={g.id}>
                {locale === 'ar' ? g.nameAr : g.nameEn}
              </option>
            ))}
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
          >
            <option value="all">{tr('كل قنوات البيع', 'All Channels')}</option>
            <option value="storefront">{tr('المتجر الإلكتروني', 'Storefront')}</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
            <option value="phone">{tr('مكالمة هاتفية', 'Phone Call')}</option>
          </select>
        </div>
      </div>

      {/* Bulk Actions Toolbar */}
      {selectedIds.length > 0 && (
        <div className="bg-slate-900 text-white px-4 py-3 rounded-xl flex flex-wrap items-center justify-between gap-2 shadow-md">
          <span className="text-xs font-bold">
            {tr(`تم تحديد ${selectedIds.length} طلبات`, `${selectedIds.length} orders selected`)}
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleBulkConfirm}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold"
            >
              {tr('تأكيد الطلبات', 'Confirm Selected')}
            </button>
            <button
              type="button"
              onClick={handleBulkBostaShipment}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-bold inline-flex items-center gap-1"
            >
              <Truck size={13} />
              <span>{tr('إصدار بوالص بوسطة', 'Create Bosta AWBs')}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setPrintOrders(orders.filter((o) => selectedIds.includes(o.id)))
              }
              className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-bold inline-flex items-center gap-1"
            >
              <Printer size={13} />
              <span>{tr('طباعة الفواتير', 'Print Invoices')}</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-bold"
            >
              CSV
            </button>
          </div>
        </div>
      )}

      {/* Orders Table / Responsive Cards */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="p-3.5 w-10">
                  <input
                    type="checkbox"
                    checked={
                      filteredOrders.length > 0 && selectedIds.length === filteredOrders.length
                    }
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? filteredOrders.map((o) => o.id) : [])
                    }
                    className="rounded border-slate-300 text-emerald-600"
                  />
                </th>
                <th className="p-3.5 text-start">{tr('رقم الطلب', 'Order #')}</th>
                <th className="p-3.5 text-start">{tr('العميل والمحافظة', 'Customer & Gov')}</th>
                <th className="p-3.5 text-start">{tr('القناة', 'Source')}</th>
                <th className="p-3.5 text-start">{tr('الحالة', 'Status')}</th>
                <th className="p-3.5 text-start">{tr('الدفع', 'Payment')}</th>
                <th className="p-3.5 text-start">{tr('الإجمالي', 'Total')}</th>
                <th className="p-3.5 text-end">{tr('إجراءات', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <p className="font-bold text-sm text-slate-700">{tr('لا توجد طلبات حتى الآن', 'No orders found')}</p>
                    <p className="text-xs text-slate-400 mt-1">{tr('ستظهر هنا كافة طلبات العملاء بمجرد إتمام الشراء من متجرك', 'Customer orders will appear here once placed')}</p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                const gov = getGovernorateById(order.governorateId || (order as any).shippingAddress?.governorateId);
                const selected = selectedIds.includes(order.id);
                return (
                  <tr key={order.id} className="hover:bg-slate-50/80 transition">
                    <td className="p-3.5">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked
                              ? [...prev, order.id]
                              : prev.filter((id) => id !== order.id),
                          )
                        }
                        className="rounded border-slate-300 text-emerald-600"
                      />
                    </td>
                    <td className="p-3.5">
                      <button
                        type="button"
                        onClick={() => openOrderDrawer(order)}
                        className="font-extrabold text-emerald-700 hover:underline"
                      >
                        #{order.orderNumber}
                      </button>
                      <span className="block text-[11px] text-slate-400">
                        {formatCairoDateTime(order.createdAt, locale)}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <p className="font-bold text-slate-900 text-xs sm:text-sm">{order.customerName}</p>
                      <p className="text-[11px] text-slate-500">
                        {order.customerPhone} • {gov ? (locale === 'ar' ? gov.nameAr : gov.nameEn) : ''}
                      </p>
                    </td>
                    <td className="p-3.5">
                      <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                        {order.source}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                          order.status === 'cancelled'
                            ? 'bg-rose-100 text-rose-700'
                            : order.status === 'pending_payment' || order.status === 'pending_confirmation'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {t(locale, `common.status.${order.status}`)}
                      </span>
                      {order.bostaAwb && (
                        <span className="block text-[10px] font-mono text-indigo-600 mt-1">
                          {order.bostaAwb}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <span className="text-xs font-bold text-slate-800 uppercase block">
                        {order.paymentMethod.replace('_manual', '')}
                      </span>
                      <span
                        className={`text-[10px] font-bold ${
                          order.paymentStatus === 'paid' || order.paymentStatus === 'cod_collected'
                            ? 'text-emerald-600'
                            : order.paymentStatus === 'awaiting_manual_verification'
                              ? 'text-amber-600'
                              : 'text-slate-500'
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="p-3.5 font-extrabold text-slate-900">
                      {formatEgp(order.totalPiasters, locale)}
                    </td>
                    <td className="p-3.5 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPrintFormat('a4');
                            setPrintOrders([order]);
                          }}
                          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                          title={tr('طباعة الفاتورة', 'Print Invoice')}
                        >
                          <Printer size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openOrderDrawer(order)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold"
                        >
                          {tr('التفاصيل', 'Manage')}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ORDER DETAIL DRAWER */}
      {activeOrder && (
        <div className="fixed inset-0 z-50 flex justify-end no-print">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setActiveOrderId(null)} />
          <div className="relative w-full max-w-2xl bg-white h-full shadow-2xl overflow-y-auto z-10 p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {tr(`تفاصيل الطلب #${activeOrder.orderNumber}`, `Order #${activeOrder.orderNumber}`)}
                  </h3>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {t(locale, `common.status.${activeOrder.status}`)}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {formatCairoDateTime(activeOrder.createdAt, locale)} • {(activeOrder.source || 'online').toUpperCase()}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPrintFormat('a4');
                    setPrintOrders([activeOrder]);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
                >
                  <Printer size={15} />
                  <span>{tr('فاتورة A4 / 80mm', 'Print A4 / 80mm')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveOrderId(null)}
                  className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Allowed Order Lifecycle Transitions (canTransitionOrderStatus) */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2.5">
              <p className="text-xs font-bold text-slate-700">
                {tr(
                  'الانتقالات المسموحة لحالة الطلب (canTransitionOrderStatus):',
                  'Allowed Lifecycle Status Transitions:',
                )}
              </p>
              <div className="flex flex-wrap gap-2">
                {(ALLOWED_ORDER_TRANSITIONS[activeOrder.status] ?? []).length === 0 ? (
                  <span className="text-xs text-slate-500">
                    {tr('الطلب في حالة نهائية مغلقة', 'Terminal order state — no further transitions')}
                  </span>
                ) : (
                  ALLOWED_ORDER_TRANSITIONS[activeOrder.status].map((nextSt) => (
                    <button
                      key={nextSt}
                      type="button"
                      onClick={() => transitionOrderStatus(activeOrder, nextSt)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                        nextSt === 'cancelled'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      → {t(locale, `common.status.${nextSt}`)}
                    </button>
                  ))
                )}
              </div>

              {/* Cancellation Reason & Automatic Restock Box (FR-ORD-008) */}
              {showCancelBox && (
                <div className="mt-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 space-y-3">
                  <p className="text-xs font-extrabold text-rose-900">
                    {tr('إلغاء الطلب مع تسجيل السبب وإعادة المخزون (FR-ORD-008)', 'Cancel Order & Restock (FR-ORD-008)')}
                  </p>
                  <input
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder={tr(
                      'سبب الإلغاء (مثال: العميل طلب الإلغاء / عدم الرد على تأكيد COD)...',
                      'Cancellation reason (required)...',
                    )}
                    className="w-full px-3 py-2 rounded-lg border border-rose-300 text-xs bg-white"
                  />
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-rose-900">
                    <input
                      type="checkbox"
                      checked={cancelRestock}
                      onChange={(e) => setCancelRestock(e.target.checked)}
                      className="rounded text-rose-600"
                    />
                    <span>{tr('إعادة الكميات المحجوزة إلى المخزون تلقائياً', 'Automatically restock reserved items')}</span>
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={confirmCancelOrder}
                      className="px-3.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold"
                    >
                      {tr('تأكيد الإلغاء النهائي', 'Confirm Cancellation')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCancelBox(false)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold"
                    >
                      {tr('تراجع', 'Dismiss')}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* InstaPay Receipt Manual Verification Card (FR-PAY-008) */}
            {activeOrder.paymentMethod === 'instapay_manual' && (
              <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/70 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-extrabold text-indigo-950">
                      {tr('مراجعة إيصال تحويل إنستاباي (FR-PAY-008)', 'InstaPay Transfer Receipt Verification (FR-PAY-008)')}
                    </p>
                    <p className="text-xs text-indigo-800 mt-0.5 font-mono">
                      IPA: {activeOrder.instapaySenderHandle ?? 'customer@instapay'} • Ref:{' '}
                      {activeOrder.instapayReference ?? 'IPN-REF'}
                    </p>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white text-indigo-800 border border-indigo-200">
                    {activeOrder.paymentStatus}
                  </span>
                </div>

                {activeOrder.paymentStatus === 'awaiting_manual_verification' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleInstapayVerify(activeOrder, true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      <CheckCircle2 size={14} />
                      <span>{tr('اعتماد التحويل وتأكيد الدفع', 'Approve Receipt & Mark Paid')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInstapayVerify(activeOrder, false)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-rose-300 text-rose-700 text-xs font-bold"
                    >
                      <XCircle size={14} />
                      <span>{tr('رفض الإيصال', 'Reject Receipt')}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Customer Card + WhatsApp Quick-Contact Link */}
            <div className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="font-bold text-sm text-slate-900">{activeOrder.customerName}</p>
                <p className="text-xs text-slate-600 font-mono">{activeOrder.customerPhone}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {getGovernorateById(activeOrder.governorateId)?.[locale === 'ar' ? 'nameAr' : 'nameEn']} —{' '}
                  {getCityById(activeOrder.governorateId, activeOrder.cityId)?.[
                    locale === 'ar' ? 'nameAr' : 'nameEn'
                  ] ?? activeOrder.cityId}{' '}
                  • {activeOrder.streetAddress}
                </p>
              </div>
              <a
                href={`https://wa.me/${activeOrder.customerPhone.replace('+', '')}?text=${encodeURIComponent(
                  `مرحباً ${activeOrder.customerName}، بخصوص طلبك رقم #${activeOrder.orderNumber} من ${storeSettings.storeNameAr}`,
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#128C7E] text-white text-xs font-bold shrink-0"
              >
                <MessageCircle size={15} />
                <span>{tr('تواصل عبر واتساب', 'WhatsApp Customer')}</span>
                <ExternalLink size={12} />
              </a>
            </div>

            {/* Items & Pre-Shipment Editing (FR-ORD-006) */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-slate-900">
                  {tr('المنتجات والملخص المالي', 'Order Items & Financial Summary')}
                </h4>
                {preShipmentEditableStatuses.includes(activeOrder.status) && !isEditingOrder && (
                  <button
                    type="button"
                    onClick={() => startPreShipmentEdit(activeOrder)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                  >
                    <Edit3 size={13} />
                    <span>{tr('تعديل قبل الشحن (FR-ORD-006)', 'Edit Pre-Shipment (FR-ORD-006)')}</span>
                  </button>
                )}
              </div>

              {!isEditingOrder ? (
                <>
                  <div className="divide-y divide-slate-100">
                    {activeOrder.items.map((it) => (
                      <div key={it.variantId} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-bold text-slate-900">
                            {locale === 'ar' ? it.titleAr : it.titleEn}
                          </p>
                          <p className="text-slate-500">
                            {it.variantLabel} • SKU: {it.sku} × {it.quantity}
                          </p>
                        </div>
                        <span className="font-bold text-slate-900">
                          {formatEgp(it.unitPricePiasters * it.quantity, locale)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-1 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>{tr('المجموع الفرعي', 'Subtotal')}</span>
                      <span>{formatEgp(activeOrder.subtotalPiasters, locale)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>{tr('الشحن والتوصيل', 'Shipping')}</span>
                      <span>{formatEgp(activeOrder.shippingPiasters, locale)}</span>
                    </div>
                    {activeOrder.discountPiasters > 0 && (
                      <div className="flex justify-between text-emerald-700 font-semibold">
                        <span>{tr('الخصم', 'Discount')}</span>
                        <span>- {formatEgp(activeOrder.discountPiasters, locale)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-500">
                      <span>
                        {tr(
                          `ضريبة القيمة المضافة (${storeSettings.vatRatePercent}% ${
                            storeSettings.pricesIncludeVat ? 'مضمنة' : 'مضافة'
                          })`,
                          `VAT (${storeSettings.vatRatePercent}% ${
                            storeSettings.pricesIncludeVat ? 'inclusive' : 'exclusive'
                          })`,
                        )}
                      </span>
                      <span>{formatEgp(activeOrder.vatPiasters, locale)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                      <span>{tr('الإجمالي النهائي', 'Grand Total')}</span>
                      <span>{formatEgp(activeOrder.totalPiasters, locale)}</span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-3 bg-slate-50 p-3.5 rounded-xl">
                  {editItems.map((it, idx) => (
                    <div key={it.variantId} className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold truncate flex-1">
                        {locale === 'ar' ? it.titleAr : it.titleEn} ({it.variantLabel})
                      </span>
                      <input
                        type="number"
                        min={1}
                        value={it.quantity}
                        onChange={(e) => {
                          const q = Math.max(1, Number(e.target.value) || 1);
                          setEditItems((prev) =>
                            prev.map((row, i) => (i === idx ? { ...row, quantity: q } : row)),
                          );
                        }}
                        className="w-20 px-2 py-1 rounded-lg border border-slate-300 text-center font-bold bg-white"
                      />
                    </div>
                  ))}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        {tr('المحافظة', 'Governorate')}
                      </label>
                      <select
                        value={editGovId}
                        onChange={(e) => {
                          const g = getGovernorateById(e.target.value);
                          setEditGovId(e.target.value);
                          if (g?.cities[0]) setEditCityId(g.cities[0].id);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        {EGYPTIAN_GOVERNORATES.map((g) => (
                          <option key={g.id} value={g.id}>
                            {locale === 'ar' ? g.nameAr : g.nameEn}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        {tr('المدينة', 'City')}
                      </label>
                      <select
                        value={editCityId}
                        onChange={(e) => setEditCityId(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        {(getGovernorateById(editGovId)?.cities ?? []).map((c) => (
                          <option key={c.id} value={c.id}>
                            {locale === 'ar' ? c.nameAr : c.nameEn}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={editStreet}
                    onChange={(e) => setEditStreet(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    placeholder={tr('العنوان التفصيلي', 'Street address')}
                  />

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        {tr('رسوم الشحن (ج.م)', 'Shipping (EGP)')}
                      </label>
                      <input
                        type="number"
                        value={editShippingEgp}
                        onChange={(e) => setEditShippingEgp(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        {tr('قيمة الخصم (ج.م)', 'Discount (EGP)')}
                      </label>
                      <input
                        type="number"
                        value={editDiscountEgp}
                        onChange={(e) => setEditDiscountEgp(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={savePreShipmentEdit}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                    >
                      {tr('حفظ وإعادة حساب الإجمالي', 'Save & Recalculate')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingOrder(false)}
                      className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold"
                    >
                      {t(locale, 'common.cancel')}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Immutable Order Audit Timeline (FR-ORD-011) */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <h4 className="font-bold text-sm text-slate-900">
                {tr('السجل الزمني للطلب غير القابل للتعديل (FR-ORD-011)', 'Immutable Order Timeline (FR-ORD-011)')}
              </h4>
              <div className="space-y-3">
                {activeOrder.timeline.map((ev) => (
                  <div key={ev.id} className="flex items-start gap-3 text-xs">
                    <span className="mt-1 w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-800">
                        {locale === 'ar' ? ev.titleAr : ev.titleEn}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {ev.actor} • {formatCairoDateTime(ev.timestamp, locale)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE MANUAL ORDER MODAL (FR-ORD-007) */}
      {manualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 no-print">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-base text-slate-900">
                {tr('إنشاء طلب يدوي (واتساب / إنستجرام / هاتف — FR-ORD-007)', 'Create Manual Order (FR-ORD-007)')}
              </h3>
              <button
                type="button"
                onClick={() => setManualModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('مصدر الطلب', 'Order Channel Source')}
                </label>
                <select
                  value={moSource}
                  onChange={(e) => setMoSource(e.target.value as OrderSource)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
                >
                  <option value="whatsapp">WhatsApp (واتساب)</option>
                  <option value="instagram">Instagram DM (إنستجرام)</option>
                  <option value="facebook">Facebook Messenger</option>
                  <option value="phone">Phone Call (هاتف)</option>
                  <option value="manual">POS / Manual</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('طريقة الدفع', 'Payment Method')}
                </label>
                <select
                  value={moPayment}
                  onChange={(e) => setMoPayment(e.target.value as PaymentMethodType)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
                >
                  <option value="cod">COD (الدفع عند الاستلام)</option>
                  <option value="instapay_manual">InstaPay (تحويل إنستاباي)</option>
                  <option value="wallet">Mobile Wallet</option>
                  <option value="card">Card / Paid Link</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('اسم العميل *', 'Customer Full Name *')}
                </label>
                <input
                  type="text"
                  value={moName}
                  onChange={(e) => setMoName(e.target.value)}
                  placeholder="أحمد سمير"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('موبايل العميل *', 'Egyptian Mobile *')}
                </label>
                <input
                  type="text"
                  value={moPhone}
                  onChange={(e) => setMoPhone(e.target.value)}
                  placeholder="01012345678"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('المحافظة', 'Governorate')}
                </label>
                <select
                  value={moGov}
                  onChange={(e) => {
                    const g = getGovernorateById(e.target.value);
                    setMoGov(e.target.value);
                    if (g?.cities[0]) setMoCity(g.cities[0].id);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                >
                  {EGYPTIAN_GOVERNORATES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {locale === 'ar' ? g.nameAr : g.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('المدينة / المنطقة', 'City / District')}
                </label>
                <select
                  value={moCity}
                  onChange={(e) => setMoCity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                >
                  {(getGovernorateById(moGov)?.cities ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {locale === 'ar' ? c.nameAr : c.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('العنوان التفصيلي *', 'Street Address *')}
              </label>
              <input
                type="text"
                value={moStreet}
                onChange={(e) => setMoStreet(e.target.value)}
                placeholder="١٢ شارع عباس العقاد، الدور ٤ شقة ٨"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            {/* Line Items Picker */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">
                  {tr('الأصناف المطلوبة', 'Line Items')}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const first = allVariantCatalog[0]?.variant.id;
                    if (first) setMoItems((prev) => [...prev, { variantId: first, quantity: 1 }]);
                  }}
                  className="text-xs font-bold text-emerald-600 hover:underline"
                >
                  + {tr('إضافة صنف', 'Add Item')}
                </button>
              </div>
              {moItems.map((row, idx) => (
                <div key={idx} className="flex gap-2">
                  <select
                    value={row.variantId}
                    onChange={(e) =>
                      setMoItems((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, variantId: e.target.value } : r)),
                      )
                    }
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    {allVariantCatalog.map((c) => (
                      <option key={c.variant.id} value={c.variant.id}>
                        {locale === 'ar' ? c.labelAr : c.labelEn} —{' '}
                        {formatEgp(c.variant.pricePiasters, locale)}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={row.quantity}
                    onChange={(e) =>
                      setMoItems((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, quantity: Math.max(1, Number(e.target.value) || 1) } : r,
                        ),
                      )
                    }
                    className="w-20 px-2 py-2 rounded-xl border border-slate-300 text-xs text-center font-bold"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('الشحن (ج.م)', 'Shipping (EGP)')}
                </label>
                <input
                  type="number"
                  value={moShippingEgp}
                  onChange={(e) => setMoShippingEgp(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('خصم خاص (ج.م)', 'Discount (EGP)')}
                </label>
                <input
                  type="number"
                  value={moDiscountEgp}
                  onChange={(e) => setMoDiscountEgp(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setManualModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold"
              >
                {t(locale, 'common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleCreateManualOrder}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                {tr('تسجيل الطلب وحجز المخزون', 'Create Order & Reserve Stock')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINTABLE A4 & 80MM THERMAL INVOICE / PACKING SLIP MODAL (FR-ORD-009, HW-001) */}
      {printOrders && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 no-print">
              <div className="flex items-center gap-2">
                <FileText size={18} className="text-emerald-600" />
                <h3 className="font-extrabold text-sm text-slate-900">
                  {tr('معاينة الطباعة (A4 / إيصال حراري 80mm / بوليصة تحضير)', 'Print Preview (A4 / 80mm Thermal / Packing Slip)')}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setPrintFormat('a4')}
                    className={`px-2.5 py-1 rounded-lg ${printFormat === 'a4' ? 'bg-white shadow-xs' : ''}`}
                  >
                    A4 Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintFormat('thermal80')}
                    className={`px-2.5 py-1 rounded-lg ${printFormat === 'thermal80' ? 'bg-white shadow-xs' : ''}`}
                  >
                    80mm Thermal
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintFormat('packing_slip')}
                    className={`px-2.5 py-1 rounded-lg ${printFormat === 'packing_slip' ? 'bg-white shadow-xs' : ''}`}
                  >
                    Packing Slip
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  <Printer size={14} />
                  <span>{tr('طباعة الآن', 'Print Now')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintOrders(null)}
                  className="p-2 rounded-lg hover:bg-slate-100"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Printable Container */}
            <div
              id="matjary-printable-area"
              className={`mx-auto bg-white text-slate-900 ${
                printFormat === 'thermal80'
                  ? 'max-w-[302px] border border-dashed border-slate-400 p-3 font-mono text-xs'
                  : 'w-full border border-slate-200 p-6 text-sm'
              } space-y-6`}
            >
              {printOrders.map((ord) => {
                const gov = getGovernorateById(ord.governorateId);
                return (
                  <div key={ord.id} className="space-y-4 border-b last:border-b-0 border-slate-200 pb-6 last:pb-0">
                    <div className="flex justify-between items-start border-b border-slate-300 pb-3">
                      <div>
                        <h4 className="font-extrabold text-base">
                          {locale === 'ar' ? storeSettings.storeNameAr : storeSettings.storeNameEn}
                        </h4>
                        <p className="text-[11px] text-slate-600">
                          {storeSettings.subdomain}.matjary.com • {storeSettings.supportPhone}
                        </p>
                        {storeSettings.taxRegistrationNumber && (
                          <p className="text-[11px] text-slate-600">
                            {tr('رقم التسجيل الضريبي:', 'Tax Reg #:')} {storeSettings.taxRegistrationNumber}
                          </p>
                        )}
                      </div>
                      <div className="text-end">
                        <p className="font-extrabold text-sm">
                          {printFormat === 'packing_slip'
                            ? tr('إذن تحضير وتعبئة', 'PACKING SLIP')
                            : tr('فاتورة ضريبية مبسطة', 'TAX INVOICE')}
                        </p>
                        <p className="text-xs font-bold">#{ord.orderNumber}</p>
                        <p className="text-[10px] text-slate-500">
                          {formatCairoDateTime(ord.createdAt, locale)}
                        </p>
                      </div>
                    </div>

                    <div className="text-xs space-y-0.5">
                      <p className="font-bold">{ord.customerName} ({ord.customerPhone})</p>
                      <p>
                        {gov ? (locale === 'ar' ? gov.nameAr : gov.nameEn) : ''} — {ord.streetAddress}
                      </p>
                      {ord.bostaAwb && <p className="font-mono font-bold">AWB: {ord.bostaAwb}</p>}
                    </div>

                    <table className="w-full text-xs border-t border-b border-slate-300">
                      <thead>
                        <tr className="border-b border-slate-200">
                          <th className="py-1.5 text-start">{tr('الصنف', 'Item')}</th>
                          <th className="py-1.5 text-center">{tr('الكمية', 'Qty')}</th>
                          {printFormat !== 'packing_slip' && (
                            <th className="py-1.5 text-end">{tr('القيمة', 'Total')}</th>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {ord.items.map((it) => (
                          <tr key={it.variantId} className="border-b border-slate-100">
                            <td className="py-1.5">
                              {locale === 'ar' ? it.titleAr : it.titleEn} ({it.variantLabel})
                            </td>
                            <td className="py-1.5 text-center font-bold">{it.quantity}</td>
                            {printFormat !== 'packing_slip' && (
                              <td className="py-1.5 text-end">
                                {formatEgp(it.unitPricePiasters * it.quantity, locale)}
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {printFormat !== 'packing_slip' && (
                      <div className="text-xs space-y-1">
                        <div className="flex justify-between">
                          <span>{tr('المجموع الفرعي:', 'Subtotal:')}</span>
                          <span>{formatEgp(ord.subtotalPiasters, locale)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>{tr('الشحن:', 'Shipping:')}</span>
                          <span>{formatEgp(ord.shippingPiasters, locale)}</span>
                        </div>
                        {ord.discountPiasters > 0 && (
                          <div className="flex justify-between">
                            <span>{tr('الخصم:', 'Discount:')}</span>
                            <span>- {formatEgp(ord.discountPiasters, locale)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-[11px] text-slate-600">
                          <span>VAT ({storeSettings.vatRatePercent}%):</span>
                          <span>{formatEgp(ord.vatPiasters, locale)}</span>
                        </div>
                        <div className="flex justify-between font-extrabold text-sm pt-1 border-t border-slate-300">
                          <span>
                            {ord.paymentMethod === 'cod'
                              ? tr('المطلوب تحصيله نقداً (COD):', 'COD Amount Due:')
                              : tr('الإجمالي المدفوع:', 'Total Paid:')}
                          </span>
                          <span>{formatEgp(ord.totalPiasters, locale)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
