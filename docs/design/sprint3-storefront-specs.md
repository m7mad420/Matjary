# Sprint 3 Storefront Responsive & RTL UI Specifications (Delivered Ahead in Sprint 1)

| Field | Value |
|---|---|
| **Document ID** | `DES-STF-003` |
| **Author** | Salma El-Masry (Lead Product Designer — Arabic-First UX) |
| **Delivered In** | Sprint 1 (Week 4) — One Sprint Ahead of Frontend Build per `PA-6` |
| **Consumed By** | Sprint 3 Storefront, Themes & Visual Editor Track (`apps/storefront`, `packages/themes`, `packages/ui`) |
| **SRS Traceability** | `FR-STF-001..007`, `011`, `013`, `014`, `FR-STB-001..006`, `FR-WAP-001..002`, `UI-001`, `UI-009`, `NFR-PERF-001..002`, `NFR-ACC-001..002` |

---

## 1. Responsive Breakpoints & RTL Layout Grid

Every storefront page and theme component pack is designed **mobile-first at `360px` width in Arabic (`dir="rtl"`)**, scaling fluidly across viewports using CSS logical properties (`margin-inline`, `padding-inline`, `inset-inline-start/end`, `text-align: start`):

| Breakpoint Token | Viewport Range | Grid Columns | Horizontal Padding | Product Grid Density |
|---|---|---|---|---|
| **`xs` (Primary Target)** | `360px – 639px` | 4 cols (`12px` gap) | `16px` | **2 cards / row** (Fashion/Beauty) or **1 compact row** (*Baqala* grocery theme) |
| **`sm / md` (Tablet)** | `640px – 1023px` | 8 cols (`16px` gap) | `24px` | **3 cards / row** |
| **`lg / xl` (Desktop)** | `≥ 1024px` (max container `1280px`) | 12 cols (`24px` gap) | `32px` | **4 cards / row** |

### Bidirectional (`Bidi`) Rendering Contract (`UI-001`, `UI-009`)
- All mixed Latin/numeric tokens inside Arabic sentences **must** wrap in `<bdi>` or `dir="ltr"`:
  - **EGP Currency:** `1,250.00 ج.م` (`ar-EG`) / `EGP 1,250.00` (`en`), compare-at price struck through in `slate-400` with discount badge (`وفر 20%`).
  - **SKUs & Order Numbers:** `<bdi dir="ltr">SKU-COT-BLK-XL</bdi>`, `<bdi dir="ltr">#1045</bdi>`.
  - **Phone Numbers:** `<bdi dir="ltr">+20 101 234 5678</bdi>`.

---

## 2. Mobile (`360px` RTL) Wireframes & Component Anatomy

### 2.1 Storefront Home & Search Header

```text
+--------------------------------------------------------+
| 🎉 شحن مجاني للطلبات فوق 500 ج.م | الدفع عند الاستلام  | (Announcement Bar: 36px)
+--------------------------------------------------------+
| [🛒(2)] [EN] [🔍]              [متجر الأناقة (الشعار)] | (Sticky Header: 60px, RTL)
+--------------------------------------------------------+
|  [🔍 ابحث عن قميص، فستان، حذاء...                   ]  | (Instant Arabic Search: 48px)
+--------------------------------------------------------+
|  +--------------------------------------------------+  |
|  |         كولكشن خريف وشتاء ٢٠٢٦                   |  | (Hero Section: 16:9 / 4:5 WebP,
|  |     أزياء قطنية مصرية ١٠٠٪ بجودة مضمونة          |  |  fetchpriority="high" for LCP)
|  |            [ تصفح التشكيلة الآن ]                |  |
|  +--------------------------------------------------+  |
|                                                        |
|  التصنيفات:  ( الكل )  ( رجالي )  ( حريمي )  ( عروض )  | (Horizontal Scroll Pills: 44px)
|                                                        |
|  +------------------------+  +------------------------+|
|  | [صورة WebP 4:5] -20%   |  | [صورة WebP 4:5] جديد   || (2-Column Product Grid)
|  | قميص كتان أخضر         |  | تيشيرت بولو قطن        ||
|  | 450.00 ج.م (560 ج.م)   |  | 390.00 ج.م             ||
|  | [ + أضف للسلة (48px) ] |  | [ + أضف للسلة (48px) ] ||
|  +------------------------+  +------------------------+|
|                                                        |
|  [🚚 توصيل ٢-٤ أيام] [💵 دفع عند الاستلام] [↩️ ١٤ يوم] | (Trust Badges Strip - FR-STF-013)
|  (💬 واتساب) <-- Floating Pill (inset-inline-end:16px) |
+--------------------------------------------------------+
```

### 2.2 Product Detail Page (PDP) & Sticky Mobile Action Bar (`FR-STF-005`, `FR-WAP-002`)

1. **Swipeable Media Gallery:**
   - Aspect ratio configurable per theme (`4:5` for *Rawnaq/Nawaem*, `1:1` for *Baqala/Tekno/San'a*).
   - First image preloaded (`loading="eager"`, `fetchpriority="high"`, responsive `srcset` `360w, 540w, 720w, 1080w` WebP/AVIF) to guarantee **LCP ≤ 2.5s** (`NFR-PERF-001`).
   - Subsequent images lazy-loaded; supports pinch-to-zoom lightbox on mobile tap.
2. **Variant Selector Pills:**
   - Visual color swatches (`48×48px` outer tap target) + size pills (`S`, `M`, `L`, `XL`).
   - Unavailable combinations show diagonal strikethrough (`opacity-45`, `aria-disabled="true"`) and switch primary CTA to `"غير متوفر حالياً"` when stock = `0` and `allow_backorder = false` (`FR-INV-004`).
   - Selecting a variant updates price, compare-at price, SKU, stock badge (`"متبقي ٣ قطع فقط!"` when `≤ 5`), and bound variant photo in `< 50ms`.
3. **Conversion CTAs & Sticky Mobile Footer:**
   - **Primary Button (`48px` height, `#047857`):** `"أضف إلى السلة"` (opens slide-over Cart Drawer with 30-day `localStorage` + cookie sync per `FR-STF-007`) and `"اشترِ الآن"` (jumps straight to single-page checkout).
   - **WhatsApp Direct Order Button (`48px` height, `#128C7E`, `FR-WAP-002`):** `"اطلب عبر واتساب 💬"` generating a pre-filled `https://wa.me/<merchantE164>?text=...` deep link containing:
     > `مرحباً، أود طلب المنتج التالي من متجر الأناقة:`
     > `• المنتج: قميص كتان مصري فاخر`
     > `• المقاس/اللون: XL / أخضر زمردي (SKU-LINEN-EMR-XL)`
     > `• الكمية: 1 — السعر: 450.00 ج.م`
     > `• الرابط: https://anaka.matjary.com/products/egyptian-linen-shirt`
   - When the main CTA scrolls off-screen on mobile, a compact `64px` sticky bottom bar docks above the safe-area inset (`env(safe-area-inset-bottom)`) keeping Price + *"اشترِ الآن"* + *"واتساب"* within thumb reach.

### 2.3 Arabic Search, Filter Bottom-Sheet & Empty States (`FR-STF-003`, `004`)

- **Search Bar:** Debounced (`180ms`) instant dropdown displaying top 5 matching products with `40×40px` WebP thumbnails and highlighted query terms across normalized Arabic (`أ/إ/آ → ا`, `ة → ه`, diacritics stripped) and 1–2 character typos.
- **Mobile Filter Bottom-Sheet:** Triggered by `"تصفية وترتيب"` pill (`48px` height); provides Price Range inputs (Min/Max EGP), Category checkboxes, Size/Color chips, *"المتوفر فقط"* toggle, and Sort radio list (*الأحدث، السعر: من الأقل للأعلى، السعر: من الأعلى للأقل، الأكثر مبيعاً*).

---

## 3. JSON Section Schema Contract for Themes & Visual Editor (`FR-STB-001..003`)

All 5 MVP themes (*Rawnaq, Baqala, Tekno, San'a, Nawaem*) consume a standardized JSON document edited live inside the Merchant Dashboard Visual Editor (`360px` Mobile / `1280px` Desktop preview toggle):

```json
{
  "themeId": "rawnaq",
  "branding": {
    "primaryColor": "#047857",
    "accentColor": "#D97706",
    "fontHeadingAr": "Cairo",
    "fontBodyAr": "Cairo",
    "fontLatin": "Inter",
    "buttonRadius": "12px",
    "logoUrl": "https://media.matjary.com/stores/anaka/logo.webp"
  },
  "sections": [
    { "id": "sec-ann", "type": "announcement_bar", "enabled": true, "props": { "textAr": "شحن مجاني فوق 500 ج.م", "textEn": "Free shipping over EGP 500" } },
    { "id": "sec-hero", "type": "hero_banner", "enabled": true, "props": { "layout": "split_overlay", "ctaHref": "/collections/winter-2026" } },
    { "id": "sec-cats", "type": "category_circles", "enabled": true, "props": { "maxItems": 6 } },
    { "id": "sec-feat", "type": "featured_products", "enabled": true, "props": { "collectionSlug": "best-sellers", "columnsMobile": 2, "columnsDesktop": 4 } },
    { "id": "sec-trust", "type": "trust_badges", "enabled": true, "props": { "showCod": true, "returnDays": 14, "deliveryEstimateAr": "٢ - ٤ أيام عمل" } },
    { "id": "sec-wa", "type": "whatsapp_cta_banner", "enabled": true, "props": { "prefillAr": "مرحباً، أحتاج مساعدة في اختيار المقاس" } }
  ]
}
```

---

## 4. Performance, SEO & Legal Compliance Guardrails Built Into Specs

1. **Page Weight & CWV Budget (`NFR-PERF-001`, `002`):**
   - Zero heavy client animation libraries on Storefront; interactive islands (Cart Drawer, Variant Picker, Filter Sheet, Cookie Banner) hydrate selectively, keeping initial JS `< 130 KB` gzipped and total initial transfer `< 500 KB`.
   - Explicit `width`/`height` or CSS `aspect-ratio` reserved on every image, announcement bar, and font (`font-display: swap` with size-adjusted fallback) to hold **CLS ≤ 0.1**.
2. **PDPL Cookie & Marketing Pixel Banner (`FR-STF-014`, `FR-MKT-004`):**
   - Shown only when a merchant activates tracking pixels (Meta Pixel, GA4, TikTok, Snapchat); compact bottom sheet with symmetric `48px` **"قبول الكل"** and **"الضرورية فقط"** buttons; marketing pixels stay strictly blocked until explicit opt-in is recorded.
3. **Consumer Protection Footer (`NFR-LEG-002`, `FR-STB-005`):**
   - Mandatory footer links to Arabic/English *سياسة الاستبدال والاسترجاع (14/30-day policy)*, *سياسة الشحن والتوصيل*, *سياسة الخصوصية*, *الشروط والأحكام*, and seller contact details.
