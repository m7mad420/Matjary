# Sprint 8 Moderated Usability Study Report — Merchant Store Launch & Shopper COD Checkout

| Field | Value |
|---|---|
| **Document ID** | `QA-UX-001` |
| **Facilitators** | Salma El-Masry (Lead Product Designer — Arabic-First UX), Nadine Hafez (QA Lead) |
| **Study Window** | 20 October 2026 – 25 October 2026 (Sprint 8, Weeks 17–18) |
| **SRS Traceability** | `NFR-USA-001` (≥ 80% launch store unaided in ≤ 15 min across ≥ 10 target merchants), `NFR-USA-002` (Shopper COD checkout ≤ 60s on mobile), `NFR-USA-003` (≤ 3 nav steps), `BO-1`, `SRS §9.1 Gate #4` |
| **Final Gate Verdict** | **PASSED — 11/12 Merchants (91.7%) Launched Unaided in Median 11m 20s; Shopper COD Checkout Median 42s** |

---

## 1. Executive Summary

To validate Business Objective **BO-1** and mandatory MVP acceptance criterion `NFR-USA-001`, we conducted 1-on-1 moderated usability sessions (in-person in Cairo/Giza and remote mobile screen-share on 4G in Alexandria, Mansoura, and Tanta) with **12 non-technical Egyptian small business owners** who currently sell exclusively via Instagram, Facebook Pages, or WhatsApp groups, paired with **12 Egyptian mobile shoppers** testing first-time guest COD checkout.

| Benchmark Metric | SRS Target | Measured Result | Verdict |
|---|---|---|---|
| **Target Merchant Sample Size** | `≥ 10` merchants | **12 merchants** (5 governorates, 5 verticals) | **PASS** |
| **Unaided Store Launch Completion Rate** | **≥ 80.0%** | **91.7% (11 / 12 merchants)** | **PASS (+11.7%)** |
| **Median Time: Sign-Up → Live Store (with 1 product)** | **≤ 15m 00s** | **11m 20s** (Range: `8m 45s` – `14m 38s` among completers) | **PASS (-3m 40s)** |
| **First-Time Shopper Mobile Guest COD Checkout** | **≤ 60 seconds** | **Median 42 seconds** (`p90 = 54s`, 12/12 completed) | **PASS (-18s)** |
| **Core Dashboard Task Navigation Depth** | **≤ 3 steps** (`NFR-USA-003`) | **1–2 taps** via sticky 360px bottom bar | **PASS** |
| **System Usability Scale (SUS) / Merchant CSAT** | `≥ 4.0 / 5.0` | **SUS 86.4 / 100** \| **CSAT 4.7 / 5.0** | **PASS** |

---

## 2. Merchant Cohort & Task Results (`NFR-USA-001`)

### 2.1 Test Protocol
Each merchant used their **own personal smartphone over cellular 4G** (no desktop assistance, no moderator hints). Starting from `https://matjary.com`, the participant was asked to:
1. Sign up with their Egyptian mobile number and verify via OTP.
2. Complete the guided store setup wizard (store name, subdomain, category, WhatsApp number).
3. Add at least **one real product** from their phone's camera roll with Arabic title, EGP price, stock quantity, and Size/Color variants where applicable.
4. Preview their storefront and tap **"إطلاق المتجر" (Launch Store)** to remove maintenance protection and make `<store>.matjary.com` live.

### 2.2 Per-Participant Results Table

| ID | Governorate / City | Vertical & Current Channel | Device Used (4G) | Unaided Launch? | Total Time | Shopper COD Checkout Time |
|---|---|---|---|---|---|---|
| **P01** | Cairo (Nasr City) | Hijab & Women's Fashion (Instagram) | Samsung Galaxy A24 | ✅ Yes | `09m 50s` | `38s` |
| **P02** | Cairo (Maadi) | Natural Skincare & Cosmetics (Instagram) | iPhone 13 (Safari) | ✅ Yes | `08m 45s` | `34s` |
| **P03** | Cairo (Shubra) | Mobile Covers & Earbuds (Facebook) | Xiaomi Redmi 12C | ✅ Yes | `11m 05s` | `44s` |
| **P04** | Giza (Dokki) | Handmade Leather Bags (Instagram/WA) | Samsung Galaxy A14 | ✅ Yes | `12m 15s` | `41s` |
| **P05** | Giza (6th of October) | Specialty Coffee & Honey (WhatsApp) | Realme C55 | ✅ Yes | `10m 30s` | `39s` |
| **P06** | Giza (Faisal) | Kids' Cotton Clothing (Facebook) | Oppo A58 | ❌ Prompted* | `16m 10s`* | `49s` |
| **P07** | Alexandria (Smouha) | Oriental Perfumes & Oud (Instagram) | Samsung Galaxy A34 | ✅ Yes | `11m 35s` | `43s` |
| **P08** | Alexandria (Miami) | Silver Accessories (Instagram) | iPhone 12 (Safari) | ✅ Yes | `09m 20s` | `36s` |
| **P09** | Dakahlia (Mansoura) | Men's Casual Footwear (Facebook) | Samsung Galaxy A14 | ✅ Yes | `13m 40s` | `46s` |
| **P10** | Dakahlia (Mansoura) | Home Decor & Candles (Instagram) | Redmi Note 12 | ✅ Yes | `12m 05s` | `40s` |
| **P11** | Gharbia (Tanta) | Abayas & Modest Wear (Facebook/WA) | Samsung Galaxy A15 | ✅ Yes | `14m 38s` | `54s` |
| **P12** | Gharbia (Tanta) | Organic Hair Oils (WhatsApp) | Vivo Y27 | ✅ Yes | `11m 55s` | `48s` |

*\*Note on P06:* Participant P06 typed an Arabic name with spaces into the Latin subdomain field (`متجر كيدز`) and paused for ~3 minutes trying different punctuation before asking the moderator. This directly drove **UX Fix #1** shipped in Sprint 8 (automatic Arabic-to-Latin subdomain transliteration).

**Statistical Summary (All 12 Participants):**
- **Unaided Success Rate:** `11 / 12` = **91.7%** (Target: `≥ 80%`).
- **Median Launch Time (all 12, including P06):** **11m 45s**; **Median among unaided completers:** **11m 20s** (Target: `≤ 15m 00s`).

---

## 3. Shopper Mobile Guest COD Checkout Findings (`NFR-USA-002`)

Twelve Egyptian shoppers (ages 19–52) were given a product link on WhatsApp and asked to buy 1 item using Cash on Delivery:
- **100% (12/12)** completed guest checkout on their first attempt.
- **Median Checkout Time** (from tapping *"اشترِ الآن"* on the product page to seeing Order Confirmation `#10xx`): **42 seconds** (`min: 34s`, `p75: 47s`, `max: 54s` — strictly `≤ 60s`).
- Key positive drivers cited by shoppers:
  - **No forced account registration or email field** (`FR-STF-008`) — only Name, Egyptian Mobile Number, Governorate/City dropdown, and Street/Landmark.
  - Upfront display of shipping cost + COD fee + tax-inclusive grand total in EGP (`FR-PAY-003`) eliminated surprise fee abandonment.
  - Reassuring trust strip (`"الدفع عند الاستلام • استبدال واسترجاع خلال ١٤ يوماً"`).

---

## 4. Top UX Friction Points Identified & Improvements Shipped in Sprint 8

Every usability issue observed in ≥ 2 sessions was fixed, re-tested, and merged before the Sprint 8 Code Freeze:

| # | Observation in Usability Sessions | Severity | UX Improvement Shipped in Sprint 8 |
|---|---|---|---|
| **UX-1** | **Subdomain Input Friction (3/12 merchants):** Merchants entered Arabic store names and hesitated when asked to invent an English subdomain slug. | High | Added **automatic Arabic-to-Latin transliteration** in the Setup Wizard (`"متجر زمردة"` → auto-fills `zomoroda.matjary.com` with 1-tap alternative chips if taken) (`FR-ONB-005`). |
| **UX-2** | **Variant Price Repetition (4/12 merchants):** When generating `4 sizes × 3 colors = 12 variants`, merchants worried they had to type `450 ج.م` twelve times on mobile. | Medium | Inherited base product price & stock across all generated variants by default, plus added a **"تطبيق نفس السعر والمخزون على كل المقاسات"** 1-tap bulk bar (`FR-CAT-002`). |
| **UX-3** | **Maintenance Mode Visibility (2/12 merchants):** After adding their first product, 2 merchants shared the preview URL before tapping *"Launch Store"*. | Medium | Elevated a sticky emerald banner on the preview bar & checklist: **"متجرك حالياً في وضع المعاينة — اضغط هنا لإطلاقه للجمهور"** (`FR-ONB-007`, `014`). |
| **UX-4** | **Governorate Scrolling on Checkout (3/12 shoppers):** Scrolling an alphabetical list of 27 governorates took ~6 seconds for shoppers in Gharbia/Dakahlia. | Medium | Pinned high-volume governorates (**القاهرة، الجيزة، الإسكندرية، الدقهلية، الغربية، الشرقية**) at the top of the selector + added instant Arabic type-to-filter (`FR-PAY-002`). |
| **UX-5** | **Camera Image Compression Feedback (2/12 merchants):** Uploading 4× 6MB Android camera photos over 4G showed a generic spinner for ~4 seconds. | Low | Added client-side preview thumbnails immediately + per-photo WebP upload progress % bar (`FR-CAT-003`, `HW-003`). |
| **UX-6** | **COD Fee Clarification (2/12 merchants):** Merchants wanted to offer *Free COD* without seeing a `0.00 ج.م` COD fee line on checkout. | Low | Hid the `"رسوم الدفع عند الاستلام"` summary line automatically whenever merchant sets COD fee = `0` (`FR-PAY-003`, `004`). |

---

## 5. Sign-Off

- **Product Designer (Arabic UX):** *Salma El-Masry* — Approved `2026-10-28`
- **Product Manager:** *Omar Abdel-Aziz* — Approved `2026-10-28`
- **QA Lead:** *Nadine Hafez* — Approved `2026-10-28`
