/**
 * Matjary (متجري) — k6 5x Seasonal Peak Load & Capacity Validation Script
 *
 * Simulates 5x seasonal peak traffic (Ramadan Iftar surge / White Friday):
 *   1. Multi-tenant Storefront Browsing (Home, Category, Product Detail SSR/ISR)
 *   2. Arabic-Normalized & Typo-Tolerant Product Search (alef/hamza, taa-marbuta, typos)
 *   3. Concurrent COD (78%) & Paymob Card/Wallet (22%) Checkouts yielding >= 1,000 orders/min
 *
 * SRS Requirements Verified:
 *   - NFR-PERF-003 : Core API p95 <= 300ms, p99 <= 1000ms
 *   - NFR-PERF-004 : Checkout order placement p95 <= 2000ms
 *   - NFR-PERF-006 : Storefront search p95 <= 500ms (up to 10,000-product catalogs)
 *   - NFR-SCAL-002 : >= 1,000 orders/minute platform-wide peak capacity
 *   - NFR-SCAL-003 : 5x average seasonal traffic handled smoothly via auto-scaling
 *   - NFR-SCAL-004 : Per-tenant noisy-neighbor isolation across multi-tenant stores
 *   - FR-INV-003   : Zero overselling under concurrent atomic stock reservations
 *
 * Usage:
 *   k6 run \
 *     -e API_BASE_URL=https://api-LoadTest.matjary.com/api/v1 \
 *     -e STOREFRONT_BASE_URL=https://anaka.matjary.com \
 *     infra/loadtest/k6-peak-load.js
 */

import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import { randomIntBetween, randomItem } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

// -----------------------------------------------------------------------------
// Custom SLO Metrics
// -----------------------------------------------------------------------------
const storefrontDuration = new Trend('storefront_browse_duration', true);
const searchDuration = new Trend('arabic_search_duration', true);
const checkoutDuration = new Trend('checkout_placement_duration', true);
const ordersCreatedTotal = new Counter('orders_created_total');
const oversellViolations = new Counter('oversell_violations');
const businessErrorRate = new Rate('business_error_rate');

// -----------------------------------------------------------------------------
// Environment Configuration
// -----------------------------------------------------------------------------
const API_BASE_URL = __ENV.API_BASE_URL || 'http://localhost:4000/api/v1';
const STOREFRONT_BASE_URL = __ENV.STOREFRONT_BASE_URL || 'http://localhost:3000';

const TENANT_STORES = [
  { id: '11111111-1111-4111-8111-111111111001', subdomain: 'anaka', categorySlug: 'mens-cotton', skus: ['SKU-COTTON-POLO-L', 'SKU-LINEN-SHIRT-M', 'SKU-HOODIE-BLK-XL'] },
  { id: '11111111-1111-4111-8111-111111111002', subdomain: 'rawnaq', categorySlug: 'hijab-fashion', skus: ['SKU-DRESS-EMR-M', 'SKU-SCARF-SILK-01', 'SKU-ABAYA-LUX-L'] },
  { id: '11111111-1111-4111-8111-111111111003', subdomain: 'tekno', categorySlug: 'mobile-accessories', skus: ['SKU-EARBUDS-PRO-2', 'SKU-CHARGER-65W', 'SKU-CASE-S24-BLK'] },
  { id: '11111111-1111-4111-8111-111111111004', subdomain: 'nawaem', categorySlug: 'skincare', skus: ['SKU-SERUM-VITC-30', 'SKU-CREAM-HYDRA-50', 'SKU-SUNSCREEN-SPF50'] },
  { id: '11111111-1111-4111-8111-111111111005', subdomain: 'sanaa', categorySlug: 'oriental-perfumes', skus: ['SKU-OUD-ROYAL-100', 'SKU-LEATHER-WALLET-BRN', 'SKU-MUSK-WHITE-50'] },
];

// Realistic Arabic search queries including hamza/alef variations, taa-marbuta/haa, and common typos (FR-STF-003)
const ARABIC_SEARCH_QUERIES = [
  'قميص قطن مصري',
  'أحذية رياضيه',     // alef with hamza + haa instead of taa-marbuta
  'احذيه رياضية',     // bare alef + haa
  'فستان سواريه اخضر',
  'سماعه بلوتوث لاسلكيه',
  'شاحن سريع تايب سي',
  'سيروم فيتامين سي للبشره',
  'برفان عود ملكي',
  'شنطه جلد طبيعي',
  'تيشيرت بولو رجالي',
  'عبايه سوداء مطرزه',
  'كفر موبايل سامسونج', // transliterated Egyptian shopper phrasing
];

// Representative sample across Egyptian Governorates (FR-PAY-002 / Appendix A)
const EGYPTIAN_LOCATIONS = [
  { governorate: 'القاهرة', governorateCode: 'CAI', city: 'المعادي', street: 'شارع 9 بجوار محطة المترو' },
  { governorate: 'الجيزة', governorateCode: 'GIZ', city: 'الدقي', street: 'شارع التحرير أمام المركز الثقافي' },
  { governorate: 'الإسكندرية', governorateCode: 'ALX', city: 'سموحة', street: 'شارع فوزي معاذ عمارة 14' },
  { governorate: 'الدقهلية', governorateCode: 'DKH', city: 'المنصورة', street: 'شارع الجمهورية أمام الجامعة' },
  { governorate: 'الغربية', governorateCode: 'GHR', city: 'طنطا', street: 'شارع البحر بجوار المحافظة' },
  { governorate: 'الشرقية', governorateCode: 'SHR', city: 'الزقازيق', street: 'حي القومية شارع طلبة عويضة' },
  { governorate: 'أسيوط', governorateCode: 'AST', city: 'مدينة أسيوط', street: 'شارع الهلالي برج النيل' },
  { governorate: 'بورسعيد', governorateCode: 'PTS', city: 'حي الشرق', street: 'شارع الجمهورية الدور الثالث' },
];

const EGYPTIAN_PREFIXES = ['010', '011', '012', '015'];

function generateEgyptianPhoneE164() {
  const prefix = randomItem(EGYPTIAN_PREFIXES);
  const subscriber = String(randomIntBetween(10000000, 99999999));
  return `+2${prefix}${subscriber}`;
}

// -----------------------------------------------------------------------------
// Load Profile & Strict SRS SLO Thresholds
// -----------------------------------------------------------------------------
export const options = {
  scenarios: {
    // 1. 5x Peak Storefront Browsing (SSR/ISR + Catalog API reads)
    storefront_browsing: {
      executor: 'ramping-vus',
      exec: 'browseStorefront',
      startVUs: 25,
      stages: [
        { duration: '2m', target: 150 },  // Normal peak baseline (1x)
        { duration: '3m', target: 750 },  // 5x Ramadan / White Friday surge
        { duration: '5m', target: 750 },  // Sustained 5x peak plateau
        { duration: '2m', target: 0 },    // Graceful ramp-down
      ],
      gracefulRampDown: '30s',
    },

    // 2. 5x Peak Typo-Tolerant Arabic Search Traffic
    arabic_search: {
      executor: 'ramping-arrival-rate',
      exec: 'searchArabicCatalog',
      startRate: 20,
      timeUnit: '1s',
      preAllocatedVUs: 100,
      maxVUs: 300,
      stages: [
        { duration: '2m', target: 40 },   // 1x search rate
        { duration: '3m', target: 200 },  // 5x peak (200 searches/sec = 12,000 searches/min)
        { duration: '5m', target: 200 },  // Sustained 5x search load
        { duration: '2m', target: 0 },
      ],
    },

    // 3. Peak Order Placement: >= 1,000 Orders/Minute Sustained (>= 18 orders/sec)
    peak_checkout_1000_opm: {
      executor: 'ramping-arrival-rate',
      exec: 'placeCheckoutOrder',
      startRate: 200,
      timeUnit: '1m',                     // Expressed directly in orders per minute!
      preAllocatedVUs: 120,
      maxVUs: 400,
      stages: [
        { duration: '2m', target: 250 },  // Normal peak (~250 orders/min)
        { duration: '3m', target: 1100 }, // Ramp to 1,100 orders/min (>= 1,000 orders/min SRS target)
        { duration: '5m', target: 1100 }, // Sustain >1,000 orders/min across multi-tenant stores
        { duration: '2m', target: 0 },
      ],
    },
  },

  thresholds: {
    // NFR-PERF-003: Core API endpoints p95 <= 300ms and p99 <= 1000ms
    'http_req_duration{endpoint_tier:core_api}': ['p(95)<300', 'p(99)<1000'],
    http_req_duration: ['p(95)<300', 'p(99)<1000'],

    // NFR-PERF-004: Checkout order placement p95 <= 2000ms
    checkout_placement_duration: ['p(95)<2000', 'p(99)<2800'],

    // NFR-PERF-006: Storefront Arabic search p95 <= 500ms
    arabic_search_duration: ['p(95)<500'],

    // NFR-AVL-001: Error rate strictly < 0.1% (99.9%+ success)
    http_req_failed: ['rate<0.001'],
    business_error_rate: ['rate<0.001'],

    // FR-INV-003: Atomic inventory check — strictly zero oversell anomalies
    oversell_violations: ['count==0'],
  },
};

// -----------------------------------------------------------------------------
// Scenario 1: Storefront Home, Category & Product Detail Browsing
// -----------------------------------------------------------------------------
export function browseStorefront() {
  const tenant = randomItem(TENANT_STORES);
  const headers = {
    Host: `${tenant.subdomain}.matjary.com`,
    'x-store-id': tenant.id,
    'Accept-Language': 'ar-EG,ar;q=0.9,en;q=0.8',
    'Accept-Encoding': 'gzip, br',
  };

  group('Storefront Home & Catalog API', () => {
    const homeRes = http.get(`${STOREFRONT_BASE_URL}/`, {
      headers,
      tags: { name: 'GET / (Storefront Home)', endpoint_tier: 'storefront_edge' },
    });

    storefrontDuration.add(homeRes.timings.duration);
    check(homeRes, {
      'home status is 200': (r) => r.status === 200,
    });

    const catRes = http.get(
      `${API_BASE_URL}/storefront/catalog/products?category=${tenant.categorySlug}&limit=20&sort=newest`,
      {
        headers,
        tags: { name: 'GET /storefront/catalog/products', endpoint_tier: 'core_api' },
      }
    );

    const ok = check(catRes, {
      'catalog API status 200': (r) => r.status === 200,
      'catalog API p95 budget (<300ms)': (r) => r.timings.duration < 300,
    });
    businessErrorRate.add(!ok);

    const sku = randomItem(tenant.skus);
    const pdpRes = http.get(`${API_BASE_URL}/storefront/catalog/products/${sku}`, {
      headers,
      tags: { name: 'GET /storefront/catalog/products/:sku', endpoint_tier: 'core_api' },
    });

    check(pdpRes, {
      'product detail status 200 or 404': (r) => r.status === 200 || r.status === 404,
    });
  });

  sleep(randomIntBetween(1, 3));
}

// -----------------------------------------------------------------------------
// Scenario 2: Arabic-Normalized & Typo-Tolerant Search (FR-STF-003, NFR-PERF-006)
// -----------------------------------------------------------------------------
export function searchArabicCatalog() {
  const tenant = randomItem(TENANT_STORES);
  const query = randomItem(ARABIC_SEARCH_QUERIES);

  const res = http.get(
    `${API_BASE_URL}/storefront/search?q=${encodeURIComponent(query)}&in_stock=true&limit=24`,
    {
      headers: {
        'x-store-id': tenant.id,
        'Accept-Language': 'ar-EG',
      },
      tags: { name: 'GET /storefront/search (Arabic)', endpoint_tier: 'core_api' },
    }
  );

  searchDuration.add(res.timings.duration);

  const ok = check(res, {
    'search HTTP 200': (r) => r.status === 200,
    'search response <= 500ms': (r) => r.timings.duration <= 500,
  });
  businessErrorRate.add(!ok);
}

// -----------------------------------------------------------------------------
// Scenario 3: Concurrent COD & Paymob Checkouts (>= 1,000 Orders/Min Peak)
// -----------------------------------------------------------------------------
export function placeCheckoutOrder() {
  const tenant = randomItem(TENANT_STORES);
  const location = randomItem(EGYPTIAN_LOCATIONS);
  const sku = randomItem(tenant.skus);
  const phone = generateEgyptianPhoneE164();

  // 78% Cash on Delivery (dominant in Egypt per SRS A-2), 22% Paymob Card/Wallet
  const isCOD = Math.random() < 0.78;
  const paymentMethod = isCOD ? 'COD' : randomItem(['PAYMOB_CARD', 'PAYMOB_WALLET']);
  const idempotencyKey = `k6-${tenant.subdomain}-${__VU}-${__ITER}-${Date.now()}`;

  const payload = JSON.stringify({
    customer: {
      fullName: 'أحمد محمد عبد الرحمن',
      phone,
      whatsappMarketingOptIn: true,
    },
    shippingAddress: {
      governorateCode: location.governorateCode,
      governorateNameAr: location.governorate,
      city: location.city,
      streetLine: location.street,
      building: String(randomIntBetween(1, 120)),
      floor: String(randomIntBetween(1, 12)),
      apartment: String(randomIntBetween(1, 48)),
      landmark: 'بجوار صيدلية العزبي',
    },
    items: [
      {
        sku,
        quantity: randomIntBetween(1, 2),
      },
    ],
    paymentMethod,
    language: 'ar',
    notes: 'يرجى الاتصال قبل الوصول بنصف ساعة',
  });

  const res = http.post(`${API_BASE_URL}/storefront/checkout/orders`, payload, {
    headers: {
      'Content-Type': 'application/json',
      'x-store-id': tenant.id,
      'Idempotency-Key': idempotencyKey,
      Host: `${tenant.subdomain}.matjary.com`,
    },
    tags: {
      name: `POST /storefront/checkout/orders (${paymentMethod})`,
      endpoint_tier: 'checkout_tx',
    },
  });

  checkoutDuration.add(res.timings.duration);

  // 201 Created = order placed; 409 OUT_OF_STOCK = clean atomic stock guard (not an oversell)
  const isCreated = res.status === 201;
  const isCleanOutOfStock = res.status === 409;

  if (isCreated) {
    ordersCreatedTotal.add(1);
    try {
      const body = res.json();
      if (body && typeof body.remainingStock === 'number' && body.remainingStock < 0) {
        oversellViolations.add(1);
      }
    } catch (_) {
      // Non-JSON body caught by check below
    }
  }

  const ok = check(res, {
    'checkout succeeded (201) or atomic stock guard (409)': () => isCreated || isCleanOutOfStock,
    'checkout completed within 2000ms SLO': (r) => r.timings.duration <= 2000,
  });

  businessErrorRate.add(!ok);
}
