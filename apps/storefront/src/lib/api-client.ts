import { normalizeEgyptianPhone } from '@matjary/eg-geo';
import {
  buildFulfilmentTimeline,
  DEMO_CATEGORIES,
  DEMO_PRODUCTS,
  matchesTrackedOrder,
  PRE_SEEDED_ORDERS,
  type CheckoutPaymentMethod,
  type CheckoutShippingMethod,
  type MobileWalletProvider,
  type StoreCategory,
  type StoreProduct,
  type TrackedOrder,
  type TrackedOrderLineItem,
} from './demo-catalog';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

const LOCAL_ORDERS_KEY = 'matjary_local_orders_v1';
const LOCAL_ORDER_SEQ_KEY = 'matjary_local_order_seq_v1';

async function fetchWithTimeout<T>(path: string, init?: RequestInit, timeoutMs = 1800): Promise<T | null> {
  if (typeof window !== 'undefined' && typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-subdomain': 'anaka',
        ...(init?.headers ?? {}),
      },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as T;
    return json;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchStoreCatalog(): Promise<{
  products: StoreProduct[];
  categories: StoreCategory[];
  source: 'api' | 'fallback';
}> {
  const remote = await fetchWithTimeout<{
    data?: { products?: StoreProduct[]; categories?: StoreCategory[] };
    products?: StoreProduct[];
    categories?: StoreCategory[];
  }>('/storefront/catalog');

  const remoteProducts = remote?.data?.products ?? remote?.products;
  const remoteCategories = remote?.data?.categories ?? remote?.categories;

  if (Array.isArray(remoteProducts) && remoteProducts.length > 0) {
    return {
      products: remoteProducts,
      categories:
        Array.isArray(remoteCategories) && remoteCategories.length > 0
          ? remoteCategories
          : DEMO_CATEGORIES,
      source: 'api',
    };
  }

  return {
    products: DEMO_PRODUCTS,
    categories: DEMO_CATEGORIES,
    source: 'fallback',
  };
}

export function getSavedLocalOrders(): TrackedOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as TrackedOrder[]) : [];
  } catch {
    return [];
  }
}

function saveLocalOrder(order: TrackedOrder): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getSavedLocalOrders();
    const updated = [order, ...existing.filter((o) => o.orderNumber !== order.orderNumber)];
    window.localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
}

function nextHumanOrderDigits(): string {
  if (typeof window === 'undefined') return '1045';
  try {
    const currentRaw = window.localStorage.getItem(LOCAL_ORDER_SEQ_KEY);
    const current = currentRaw ? parseInt(currentRaw, 10) : 1044;
    const next = Number.isFinite(current) && current >= 1044 ? current + 1 : 1045;
    window.localStorage.setItem(LOCAL_ORDER_SEQ_KEY, String(next));
    return String(next);
  } catch {
    return '1045';
  }
}

export interface SubmitGuestOrderPayload {
  customerName: string;
  phone: string;
  email?: string;
  governorateId: string;
  cityId: string;
  streetAddress: string;
  building?: string;
  floor?: string;
  apartment?: string;
  landmark?: string;
  notes?: string;
  shippingMethod: CheckoutShippingMethod;
  paymentMethod: CheckoutPaymentMethod;
  walletProvider?: MobileWalletProvider;
  walletNumber?: string;
  instapayReference?: string;
  instapayReceiptName?: string;
  whatsappConsent: boolean;
  marketingConsent: boolean;
  discountCode?: string;
  subtotalPiasters: number;
  discountPiasters: number;
  shippingPiasters: number;
  codFeePiasters: number;
  vatPiasters: number;
  totalPiasters: number;
  estimatedDeliveryAr: string;
  estimatedDeliveryEn: string;
  language: 'ar' | 'en';
  items: TrackedOrderLineItem[];
}

export async function submitGuestOrder(payload: SubmitGuestOrderPayload): Promise<TrackedOrder> {
  const normalizedPhone = normalizeEgyptianPhone(payload.phone) ?? payload.phone;

  // Attempt online submission to backend API first
  const apiResponse = await fetchWithTimeout<{
    data?: { orderNumber?: string; awbNumber?: string; id?: string };
    orderNumber?: string;
    awbNumber?: string;
    id?: string;
  }>('/storefront/checkout', {
    method: 'POST',
    body: JSON.stringify({
      address: {
        fullName: payload.customerName,
        phone: normalizedPhone,
        email: payload.email || undefined,
        governorateId: payload.governorateId,
        cityId: payload.cityId,
        streetAddress: payload.streetAddress,
        building: payload.building || undefined,
        floor: payload.floor || undefined,
        apartment: payload.apartment || undefined,
        landmark: payload.landmark || undefined,
      },
      paymentMethod: payload.paymentMethod,
      shippingMethod: payload.shippingMethod,
      discountCode: payload.discountCode || undefined,
      notes: payload.notes || undefined,
      language: payload.language,
      whatsappConsent: payload.whatsappConsent,
      items: payload.items.map((item) => ({
        variantId: item.variantId,
        quantity: item.quantity,
      })),
    }),
  });

  const remoteNumber = apiResponse?.data?.orderNumber ?? apiResponse?.orderNumber;
  const digits = remoteNumber
    ? remoteNumber.replace(/[^0-9]/g, '') || nextHumanOrderDigits()
    : nextHumanOrderDigits();
  const orderNumber = `#${digits}`;
  const awbNumber =
    apiResponse?.data?.awbNumber ??
    apiResponse?.awbNumber ??
    `BST-8849${digits}`;
  const nowIso = new Date().toISOString();

  const paymentStatus =
    payload.paymentMethod === 'card' || payload.paymentMethod === 'wallet'
      ? 'paid'
      : payload.paymentMethod === 'instapay_manual'
        ? 'awaiting_manual_verification'
        : 'cod_pending';

  const status =
    payload.paymentMethod === 'card' || payload.paymentMethod === 'wallet'
      ? 'confirmed'
      : payload.paymentMethod === 'instapay_manual'
        ? 'pending_payment'
        : 'pending_confirmation';

  const timelineStage =
    payload.paymentMethod === 'card' || payload.paymentMethod === 'wallet'
      ? 'confirmed_whatsapp'
      : 'placed';

  const createdOrder: TrackedOrder = {
    id: apiResponse?.data?.id ?? apiResponse?.id ?? `ord-${digits}`,
    orderNumber,
    orderDigits: digits,
    customerName: payload.customerName,
    phone: payload.phone,
    normalizedPhone,
    email: payload.email,
    status,
    paymentMethod: payload.paymentMethod,
    paymentStatus,
    walletProvider: payload.walletProvider,
    walletNumber: payload.walletNumber,
    instapayReference: payload.instapayReference,
    instapayReceiptName: payload.instapayReceiptName,
    shippingMethod: payload.shippingMethod,
    governorateId: payload.governorateId,
    cityId: payload.cityId,
    streetAddress: payload.streetAddress,
    building: payload.building,
    floor: payload.floor,
    apartment: payload.apartment,
    landmark: payload.landmark,
    notes: payload.notes,
    whatsappConsent: payload.whatsappConsent,
    marketingConsent: payload.marketingConsent,
    discountCode: payload.discountCode,
    subtotalPiasters: payload.subtotalPiasters,
    discountPiasters: payload.discountPiasters,
    shippingPiasters: payload.shippingPiasters,
    codFeePiasters: payload.codFeePiasters,
    vatPiasters: payload.vatPiasters,
    totalPiasters: payload.totalPiasters,
    awbNumber,
    courierNameAr:
      payload.shippingMethod === 'pickup'
        ? 'استلام من الفرع'
        : payload.shippingMethod === 'self_delivery'
          ? 'مندوب المتجر السريع'
          : 'بوسطة للشحن السريع (Bosta)',
    courierNameEn:
      payload.shippingMethod === 'pickup'
        ? 'Store Branch Pickup'
        : payload.shippingMethod === 'self_delivery'
          ? 'Merchant Express Rider'
          : 'Bosta Express Courier',
    courierTrackingUrl: `https://bosta.co/tracking-shipments?track_num=${awbNumber}`,
    estimatedDeliveryAr: payload.estimatedDeliveryAr,
    estimatedDeliveryEn: payload.estimatedDeliveryEn,
    createdAt: nowIso,
    items: payload.items,
    timeline: buildFulfilmentTimeline(timelineStage, nowIso),
  };

  saveLocalOrder(createdOrder);
  return createdOrder;
}

export async function lookupTrackedOrder(
  orderNumberInput: string,
  phoneInput: string,
): Promise<TrackedOrder | null> {
  const allLocal = [...getSavedLocalOrders(), ...PRE_SEEDED_ORDERS];
  const localMatch = allLocal.find((ord) =>
    matchesTrackedOrder(ord, orderNumberInput, phoneInput),
  );
  if (localMatch) {
    return localMatch;
  }

  const cleanOrder = encodeURIComponent(orderNumberInput.trim());
  const cleanPhone = encodeURIComponent(phoneInput.trim());
  const remote = await fetchWithTimeout<{ data?: TrackedOrder; order?: TrackedOrder }>(
    `/storefront/orders/track?orderNumber=${cleanOrder}&phone=${cleanPhone}`,
  );

  return remote?.data ?? remote?.order ?? null;
}
