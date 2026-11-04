import { normalizeEgyptianPhone } from '@matjary/eg-geo';
import {
  buildFulfilmentTimeline,
  DEMO_CATEGORIES,
  DEMO_PRODUCTS,
  matchesTrackedOrder,
  type CheckoutPaymentMethod,
  type CheckoutShippingMethod,
  type MobileWalletProvider,
  type StoreCategory,
  type StoreProduct,
  type StoreProductImage,
  type StoreProductVariant,
  type TrackedOrder,
  type TrackedOrderLineItem,
} from './demo-catalog';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

const LOCAL_ORDERS_KEY = 'matjary_local_orders_v1';
const LOCAL_ORDER_SEQ_KEY = 'matjary_local_order_seq_v1';

export function getActiveSubdomain(): string {
  if (typeof window === 'undefined') return 'anaka-eg';
  try {
    const params = new URLSearchParams(window.location.search);
    const storeParam = params.get('store') || params.get('tenant') || params.get('subdomain');
    if (storeParam) {
      window.localStorage.setItem('matjary_active_subdomain', storeParam);
      return storeParam;
    }
    const host = window.location.hostname;
    if (host.endsWith('.matjary.com')) {
      const sub = host.slice(0, -'.matjary.com'.length);
      if (sub && !sub.includes('.')) {
        return sub;
      }
    }
    return window.localStorage.getItem('matjary_active_subdomain') || 'anaka-eg';
  } catch {
    return 'anaka-eg';
  }
}

async function fetchWithTimeout<T>(path: string, init?: RequestInit, timeoutMs = 2500): Promise<T | null> {
  if (typeof window !== 'undefined' && typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const activeSub = getActiveSubdomain();

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-store-subdomain': activeSub,
        'x-tenant-subdomain': activeSub,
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

export async function fetchStoreBootstrap(): Promise<any | null> {
  const sub = getActiveSubdomain();
  return fetchWithTimeout<any>(`/storefront/public/bootstrap?subdomain=${encodeURIComponent(sub)}`);
}

export async function fetchStoreCatalog(): Promise<{
  products: StoreProduct[];
  categories: StoreCategory[];
  source: 'api' | 'fallback';
}> {
  const sub = getActiveSubdomain();
  const remote = await fetchWithTimeout<{
    items?: any[];
    products?: any[];
    categories?: StoreCategory[];
  }>(`/storefront/public/products?subdomain=${encodeURIComponent(sub)}`);

  const rawItems = remote?.items ?? remote?.products;

  if (Array.isArray(rawItems) && rawItems.length > 0) {
    const mapped: StoreProduct[] = rawItems.map((p: any) => {
      const rawImages: any[] = Array.isArray(p.images) ? p.images : [];
      const images: StoreProductImage[] =
        rawImages.length > 0
          ? rawImages.map((img: any, idx: number) => ({
              id: img.id || `img-${idx}`,
              url:
                typeof img === 'string'
                  ? img
                  : img.url || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800',
              altAr: img.altText || p.titleAr,
              altEn: img.altText || p.titleEn || p.titleAr,
            }))
          : [
              {
                id: 'img-def',
                url: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800',
                altAr: p.titleAr,
                altEn: p.titleEn || p.titleAr,
              },
            ];

      const rawVariants: any[] = Array.isArray(p.variants) && p.variants.length > 0 ? p.variants : [];
      const variants: StoreProductVariant[] =
        rawVariants.length > 0
          ? rawVariants.map((v: any, vIdx: number) => ({
              id: v.id || `var-${p.id}-${vIdx}`,
              sku: v.sku || `SKU-${p.id.slice(-4)}-${vIdx}`,
              pricePiasters: Number(v.pricePiasters || 25000),
              compareAtPricePiasters: v.compareAtPricePiasters ? Number(v.compareAtPricePiasters) : undefined,
              stockQty: v.stockQty ?? 10,
              lowStockThreshold: v.lowStockThreshold ?? 3,
              trackInventory: v.trackInventory !== false,
              allowBackorder: Boolean(v.allowBackorder),
              weightGrams: v.weightGrams ?? 500,
              imageUrl: v.imageUrl,
              options: (v.options as Record<string, string>) || {},
              optionsAr: (v.optionsAr as Record<string, string>) || (v.options as Record<string, string>) || {},
            }))
          : [
              {
                id: `var-${p.id}`,
                sku: `SKU-${p.id.slice(-4)}`,
                pricePiasters: 25000,
                stockQty: 10,
                lowStockThreshold: 3,
                trackInventory: true,
                allowBackorder: false,
                weightGrams: 500,
                options: {},
                optionsAr: {},
              },
            ];

      return {
        id: p.id,
        slug: p.slug,
        titleAr: p.titleAr,
        titleEn: p.titleEn || p.titleAr,
        descriptionAr: p.descriptionAr || '',
        descriptionEn: p.descriptionEn || '',
        categoryId: p.categoryId || 'cat-1',
        collectionSlugs: Array.isArray(p.collectionSlugs) ? p.collectionSlugs : ['all'],
        tags: Array.isArray(p.tags) ? p.tags : [],
        industry: (p.industry as any) || 'fashion',
        status: p.status === 'draft' ? 'draft' : 'active',
        isFeatured: Boolean(p.isFeatured ?? true),
        soldCount: p.soldCount ?? 5,
        createdAt: p.createdAt || new Date().toISOString(),
        optionDefinitions: Array.isArray(p.optionDefinitions) ? p.optionDefinitions : [],
        images,
        variants,
        specs: Array.isArray(p.specs) ? p.specs : [],
      };
    });

    return {
      products: mapped,
      categories: DEMO_CATEGORIES,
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
    order?: { orderNumber?: number; id?: string };
    data?: { orderNumber?: string; awbNumber?: string; id?: string };
    orderNumber?: string | number;
    awbNumber?: string;
    id?: string;
  }>('/orders/checkout', {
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

  const rawRemoteNum =
    (apiResponse as any)?.order?.orderNumber != null
      ? String((apiResponse as any).order.orderNumber)
      : (apiResponse?.data?.orderNumber ?? (apiResponse?.orderNumber != null ? String(apiResponse.orderNumber) : null));
  const digits = rawRemoteNum
    ? rawRemoteNum.replace(/[^0-9]/g, '') || nextHumanOrderDigits()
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
    id: (apiResponse as any)?.order?.id ?? apiResponse?.data?.id ?? apiResponse?.id ?? `ord-${digits}`,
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
  const allLocal = getSavedLocalOrders();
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
