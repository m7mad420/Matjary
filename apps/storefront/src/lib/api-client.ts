import { normalizeEgyptianPhone } from '@matjary/eg-geo';
import {
  buildFulfilmentTimeline,
  DEMO_CATEGORIES,
  DEMO_PRODUCTS,
  getScopedDemoCatalog,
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

export const DEFAULT_LIVE_API_URL = 'https://matjaryapi-production.up.railway.app/api/v1';

function normalizeStorefrontApiBase(raw?: string): string {
  if (typeof window !== 'undefined') {
    try {
      const q = new URLSearchParams(window.location.search).get('apiUrl');
      if (q) return q.trim().replace(/\/+$/, '').endsWith('/api/v1') ? q.trim() : `${q.trim()}/api/v1`;
      const stored = window.localStorage.getItem('matjary_storefront_api_override');
      if (stored && !stored.includes('api.matjary.com')) {
        return stored.trim().replace(/\/+$/, '').endsWith('/api/v1') ? stored.trim() : `${stored.trim()}/api/v1`;
      }
    } catch {}
  }

  const clean = raw?.trim();
  if (!clean || clean.includes('api.matjary.com')) {
    if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
      return 'http://localhost:4000/api/v1';
    }
    return DEFAULT_LIVE_API_URL;
  }

  if (
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1' &&
    clean.includes('localhost')
  ) {
    return DEFAULT_LIVE_API_URL;
  }

  const base = clean.replace(/\/+$/, '');
  return base.endsWith('/api/v1') ? base : `${base}/api/v1`;
}

export function getStorefrontApiBaseUrl(): string {
  return normalizeStorefrontApiBase(process.env.NEXT_PUBLIC_API_URL);
}

export const API_BASE_URL = getStorefrontApiBaseUrl();

const LOCAL_ORDERS_KEY = 'matjary_local_orders_v1';
const LOCAL_ORDER_SEQ_KEY = 'matjary_local_order_seq_v1';

export function getActiveSubdomain(): string {
  if (typeof window === 'undefined') return 'anaka';
  try {
    const params = new URLSearchParams(window.location.search);
    const storeParam = params.get('store') || params.get('tenant') || params.get('subdomain');
    if (storeParam) {
      const clean = storeParam.trim().toLowerCase();
      window.localStorage.setItem('matjary_active_subdomain', clean);
      try {
        document.cookie = `matjary_store=${encodeURIComponent(clean)}; path=/; max-age=2592000; SameSite=Lax`;
      } catch {}
      return clean === 'anaka-eg' ? 'anaka' : clean;
    }
    const host = window.location.hostname;
    if (host.endsWith('.matjary.com')) {
      const sub = host.slice(0, -'.matjary.com'.length);
      if (sub && !sub.includes('.')) {
        return sub;
      }
    }
    const cookieMatch = typeof document !== 'undefined' ? document.cookie.match(/(?:^|;\s*)matjary_store=([^;]+)/) : null;
    if (cookieMatch && cookieMatch[1]) {
      const c = decodeURIComponent(cookieMatch[1]);
      if (c === 'kitchensoso') {
        // Clear legacy demo fallback cookie
        try {
          document.cookie = 'matjary_store=; path=/; max-age=0;';
        } catch {}
      } else {
        return c === 'anaka-eg' ? 'anaka' : c;
      }
    }
    const stored = typeof window !== 'undefined' ? window.localStorage.getItem('matjary_active_subdomain') : null;
    if (stored) {
      if (stored === 'kitchensoso') {
        try {
          window.localStorage.removeItem('matjary_active_subdomain');
        } catch {}
      } else {
        return stored === 'anaka-eg' ? 'anaka' : stored;
      }
    }
    return 'anaka';
  } catch {
    return 'anaka';
  }
}

async function fetchWithTimeout<T>(path: string, init?: RequestInit, timeoutMs = 6000): Promise<T | null> {
  if (typeof window !== 'undefined' && typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const activeSub = getActiveSubdomain();

  try {
    const baseUrl = getStorefrontApiBaseUrl();
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-store-subdomain': activeSub,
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
  return fetchWithTimeout<any>(`/storefront/public/bootstrap?subdomain=${encodeURIComponent(sub)}&_t=${Date.now()}`, {
    cache: 'no-store',
  });
}

export async function fetchStoreCatalog(): Promise<{
  products: StoreProduct[];
  categories: StoreCategory[];
  source: 'api' | 'fallback';
}> {
  const sub = getActiveSubdomain();
  const remote = await fetchWithTimeout<any>(`/storefront/public/products?subdomain=${encodeURIComponent(sub)}`);

  const rawItems = Array.isArray(remote) ? remote : (remote?.items ?? remote?.products);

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

    const isDemoStore = sub === 'anaka' || sub === 'anaka-eg' || sub === 'kitchensoso';
    const scopedDemo = getScopedDemoCatalog(sub);
    return {
      products: mapped,
      categories: Array.isArray(remote?.categories)
        ? remote.categories
        : isDemoStore
          ? scopedDemo.categories
          : [],
      source: 'api',
    };
  }

  // If this is a registered merchant store that genuinely has 0 products yet
  if (Array.isArray(rawItems) && rawItems.length === 0 && sub !== 'anaka-eg' && sub !== 'anaka') {
    return {
      products: [],
      categories: [],
      source: 'api',
    };
  }

  const scopedDemo = getScopedDemoCatalog(sub);
  return {
    products: scopedDemo.products,
    categories: scopedDemo.categories,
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

export type SubmittedGuestOrder = TrackedOrder & {
  liveCheckoutUrl?: string;
  fawryReferenceCode?: string;
};

export async function submitGuestOrder(payload: SubmitGuestOrderPayload): Promise<SubmittedGuestOrder> {
  const normalizedPhone = normalizeEgyptianPhone(payload.phone) ?? payload.phone;
  const syntheticReceiptUrl =
    payload.paymentMethod === 'instapay_manual' && (payload.instapayReference || payload.instapayReceiptName)
      ? `https://receipts.matjary.com/instapay/${encodeURIComponent(
          (payload.instapayReference || payload.instapayReceiptName || 'transfer').trim(),
        )}`
      : undefined;

  // Attempt online submission to backend API first
  const apiResponse = await fetchWithTimeout<{
    order?: {
      orderNumber?: number;
      id?: string;
      status?: string;
      paymentStatus?: string;
      fawryReferenceCode?: string;
    };
    payment?: {
      checkoutUrl?: string;
      providerRef?: string;
      status?: string;
    };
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
      instapayReceiptUrl: syntheticReceiptUrl,
      notes: payload.notes || undefined,
      language: payload.language,
      whatsappConsent: payload.whatsappConsent,
      items: payload.items.map((item) => ({
        variantId: item.variantId,
        quantity: item.quantity,
      })),
    }),
  }, 6000);

  const rawRemoteNum =
    apiResponse?.order?.orderNumber != null
      ? String(apiResponse.order.orderNumber)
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

  const rawCheckoutUrl = apiResponse?.payment?.checkoutUrl;
  const isRealExternalCheckoutUrl =
    typeof rawCheckoutUrl === 'string' &&
    (rawCheckoutUrl.includes('payment_token=') || rawCheckoutUrl.includes('checkout.kashier.io') || rawCheckoutUrl.startsWith('http'));

  // If InstaPay receipt was provided and order was created on live API, also ensure receipt endpoint is synced
  const createdOrderId = apiResponse?.order?.id ?? apiResponse?.data?.id ?? apiResponse?.id;
  if (createdOrderId && syntheticReceiptUrl && !apiResponse?.order?.paymentStatus) {
    await fetchWithTimeout(`/payments/instapay/${encodeURIComponent(createdOrderId)}/receipt`, {
      method: 'POST',
      body: JSON.stringify({ receiptUrl: syntheticReceiptUrl }),
    });
  }

  const paymentStatus =
    isRealExternalCheckoutUrl
      ? 'pending'
      : payload.paymentMethod === 'card' || payload.paymentMethod === 'wallet'
        ? 'paid'
        : payload.paymentMethod === 'instapay_manual'
          ? 'awaiting_manual_verification'
          : 'cod_pending';

  const status =
    isRealExternalCheckoutUrl
      ? 'pending_payment'
      : payload.paymentMethod === 'card' || payload.paymentMethod === 'wallet'
        ? 'confirmed'
        : payload.paymentMethod === 'instapay_manual'
          ? 'pending_payment'
          : 'pending_confirmation';

  const timelineStage =
    !isRealExternalCheckoutUrl && (payload.paymentMethod === 'card' || payload.paymentMethod === 'wallet')
      ? 'confirmed_whatsapp'
      : 'placed';

  const createdOrder: SubmittedGuestOrder = {
    id: createdOrderId ?? `ord-${digits}`,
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
    liveCheckoutUrl: isRealExternalCheckoutUrl ? rawCheckoutUrl : undefined,
    fawryReferenceCode: apiResponse?.order?.fawryReferenceCode,
  };

  saveLocalOrder(createdOrder);
  return createdOrder;
}

export async function lookupTrackedOrder(
  orderNumberInput: string,
  phoneInput: string,
): Promise<TrackedOrder | null> {
  const cleanDigits = orderNumberInput.trim().replace(/^#/, '');
  const cleanOrder = encodeURIComponent(cleanDigits);
  const cleanPhone = encodeURIComponent(phoneInput.trim());

  // 1. Query live backend public order tracking endpoint first
  const liveTrack = await fetchWithTimeout<{
    order?: any;
    shipment?: any;
    data?: TrackedOrder;
  }>(`/orders/public/track?orderNumber=${cleanOrder}&phone=${cleanPhone}`);

  if (liveTrack?.data) {
    return liveTrack.data;
  }

  if (liveTrack?.order && liveTrack.order.orderNumber != null) {
    const ord = liveTrack.order;
    const ship = liveTrack.shipment;
    const digits = String(ord.orderNumber).replace(/[^0-9]/g, '');
    const stage: 'placed' | 'confirmed_whatsapp' | 'picked_up_bosta' | 'out_for_delivery' | 'delivered' =
      ord.status === 'delivered'
        ? 'delivered'
        : ord.status === 'out_for_delivery'
          ? 'out_for_delivery'
          : ord.status === 'shipped'
            ? 'picked_up_bosta'
            : ord.status === 'processing' || ord.status === 'ready_to_ship' || ord.status === 'confirmed'
              ? 'confirmed_whatsapp'
              : 'placed';

    const awb = ship?.awbNumber || `BST-8849${digits}`;
    return {
      id: String(ord.id),
      orderNumber: `#${digits}`,
      orderDigits: digits,
      customerName: String(ord.customerName || ''),
      phone: phoneInput.trim(),
      normalizedPhone: String(ord.customerPhone || phoneInput.trim()),
      status: String(ord.status || 'pending_confirmation') as TrackedOrder['status'],
      paymentMethod: (ord.paymentMethod || 'cod') as CheckoutPaymentMethod,
      paymentStatus: (ord.paymentStatus || 'cod_pending') as TrackedOrder['paymentStatus'],
      shippingMethod: (ord.shippingMethod || 'courier') as CheckoutShippingMethod,
      governorateId: String(ord.shippingAddress?.governorateId || 'eg-cai'),
      cityId: String(ord.shippingAddress?.cityId || 'cai-nasr-city'),
      streetAddress: String(ord.shippingAddress?.streetAddress || ''),
      whatsappConsent: true,
      marketingConsent: false,
      subtotalPiasters: Number(ord.subtotalPiasters ?? ord.totalPiasters ?? 0),
      discountPiasters: Number(ord.discountPiasters ?? 0),
      shippingPiasters: Number(ord.shippingPiasters ?? 0),
      codFeePiasters: Number(ord.codFeePiasters ?? 0),
      vatPiasters: Number(ord.taxPiasters ?? 0),
      totalPiasters: Number(ord.totalPiasters ?? 0),
      awbNumber: awb,
      courierNameAr: 'بوسطة للشحن السريع (Bosta)',
      courierNameEn: 'Bosta Express Courier',
      courierTrackingUrl: ship?.trackingUrl || `https://bosta.co/tracking-shipments?track_num=${awb}`,
      estimatedDeliveryAr: '١-٣ أيام عمل',
      estimatedDeliveryEn: '1-3 business days',
      createdAt: String(ord.createdAt || new Date().toISOString()),
      items: Array.isArray(ord.items)
        ? ord.items.map((it: any) => ({
            productId: String(it.productId || ''),
            productSlug: String(it.productId || ''),
            variantId: String(it.variantId || ''),
            sku: String(it.skuSnapshot || ''),
            titleAr: String(it.titleSnapshot || ''),
            titleEn: String(it.titleSnapshot || ''),
            variantLabelAr: '',
            variantLabelEn: '',
            quantity: Number(it.quantity ?? 1),
            unitPricePiasters: Number(it.unitPricePiasters ?? 0),
            lineTotalPiasters: Number(it.totalPiasters ?? 0),
            imageUrl: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=400',
          }))
        : [],
      timeline: buildFulfilmentTimeline(stage, String(ord.createdAt || new Date().toISOString())),
    };
  }

  // 2. Fallback to locally persisted browser orders when offline
  const allLocal = getSavedLocalOrders();
  const localMatch = allLocal.find((ord) =>
    matchesTrackedOrder(ord, orderNumberInput, phoneInput),
  );
  if (localMatch) {
    return localMatch;
  }

  const legacyRemote = await fetchWithTimeout<{ data?: TrackedOrder; order?: TrackedOrder }>(
    `/storefront/orders/track?orderNumber=${cleanOrder}&phone=${cleanPhone}`,
  );

  return legacyRemote?.data ?? legacyRemote?.order ?? null;
}
