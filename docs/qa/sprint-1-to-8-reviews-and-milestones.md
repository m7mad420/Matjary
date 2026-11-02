# Phase 1 Execution Record: Sprints 1–8 Reviews, Open-Issue Closures & Milestone M1–M4 Sign-Off

| Field | Value |
|---|---|
| **Document ID** | `QA-GOV-003` |
| **Owners** | Omar Abdel-Aziz (Product Manager), Tarek Mansour (Tech Lead), Nadine Hafez (QA Lead) |
| **Phase Covered** | Phase 1 — MVP Build (Sprints 1–8, Weeks 3–18) |
| **Date of M4 Sign-Off** | 31 October 2026 |
| **Status** | **Milestone M4 Achieved — Code Freeze Active for Phase 1b Closed Beta** |

---

## 1. Sprint 1 to Sprint 8 Demo & Retrospective Summaries

### Sprint 1 (Weeks 3–4): Onboarding, Accounts, Tenancy & RBAC
- **Demo Highlights:** Live mobile (`360px` RTL) merchant sign-up via Egyptian SMS OTP, real-time subdomain validation (`anaka.matjary.com`), automatic store provisioning (default theme + COD enabled), staff role invitation with instant session revocation, tamper-evident `audit_logs`, and automated PR cross-tenant RLS isolation suite (`e2e/tests/tenant-isolation.spec.ts`). Storefront Sprint 3 UI specs delivered one sprint ahead (`docs/design/sprint3-storefront-specs.md`).
- **SRS Delivered:** `FR-ONB-001..007`, `010`, `013`, `014`, `FR-ACC-001..005`, `NFR-SEC-001..004`, `008`, `009`, `COM-004`.
- **Retro Action Taken:** Added WhatsApp OTP fallback alongside Egyptian SMS Sender ID to prevent telco DND delays.

### Sprint 2 (Weeks 5–6): Product Catalog & Inventory
- **Demo Highlights:** Bilingual product CRUD with `3×` option variant matrix generator, direct-to-S3 signed uploads with `imgproxy` WebP/AVIF resizing and ClamAV malware scanning (`media.matjary.com`), 5,000-row background Excel/CSV importer completing in **2m 18s** (`≤ 5m` budget per `NFR-PERF-008`), atomic SQL stock decrement (`WHERE stock_qty >= :qty`), immutable `stock_movements`, 30-min unpaid reservation expiry job, and Arabic-normalized Meilisearch indexing.
- **SRS Delivered:** `FR-CAT-001..003`, `005`, `007..010`, `FR-INV-001..008`, `012`, `NFR-SEC-011`, `NFR-PERF-008`.
- **Retro Action Taken:** Added draft autosave every 3s in the mobile product editor (`UI-008`) to protect merchants on spotty mobile data.

### Sprint 3 (Weeks 7–8): Storefront, Themes & Visual Editor — **Milestone M1**
- **Demo Highlights:** Multi-tenant Next.js storefront resolving `*.matjary.com` subdomains with wildcard TLS 1.3 SSL and Cloudflare `stale-while-revalidate`; all **5 MVP themes** (*Rawnaq, Baqala, Tekno, San'a, Nawaem*); live mobile/desktop Visual Editor; typo-tolerant Arabic search (`p95 = 68ms`); *"Order via WhatsApp"* + floating WhatsApp CTA; 30-day persistent guest cart; SEO (`sitemap.xml`, `schema.org/Product`, `hreflang`); trust strip & PDPL cookie banner; Lighthouse CI budget gate active.
- **SRS Delivered:** `FR-STF-001..007`, `011`, `013`, `014`, `FR-STB-001..007`, `FR-WAP-001`, `002`, `NFR-PERF-001`, `002`, `006`, `NFR-AVL-007`.
- **Retro Action Taken:** Extracted shared `<bdi>` price/SKU primitives into `@matjary/ui` to eliminate RTL punctuation flips across themes.

### Sprint 4 (Weeks 9–10): Checkout, COD, Orders, Notifications & Custom Domains — **Milestone M2**
- **Demo Highlights:** Single-page guest mobile checkout with `010/011/012/015` validation & 27-governorate selector; COD fees/limits + manual InstaPay receipt upload & confirmation; checkout velocity/anti-fraud rules; store-scoped `#1001` numbering & table-driven Order State Machine; order editing with automatic inventory delta; printable **A4** and **80mm thermal** Arabic/English invoices; no-login customer order tracking; VAPID Web Push (`≤ 1.8s` delivery vs `≤ 5s` target); and Cloudflare for SaaS Custom Hostnames automated SSL.
- **SRS Delivered:** `FR-PAY-001..004`, `008`, `015`, `017`, `FR-STF-008`, `010`, `FR-ORD-001..009`, `011`, `014`, `FR-NTF-001`, `002`, `004`, `006`, `FR-STB-008`, `HW-001`, `NFR-PERF-004`, `007`.
- **Retro Action Taken:** Pinned top 6 Egyptian governorates at top of checkout dropdown to shave ~5s off mobile checkout time.

### Sprint 5 (Weeks 11–12): Online Payments (Paymob), Shipping (Bosta) & CRM
- **Demo Highlights:** Merchant connects own **Paymob** credentials (validated & KMS envelope-encrypted) enabling Visa, Mastercard, Meeza (3-D Secure) and Egyptian mobile wallets (Vodafone/Orange/e&/WE) with HMAC-verified idempotent callbacks and full/partial refunds; **Bosta** courier adapter creating single & bulk COD shipments, storing AWBs, printing A6 labels, and ingesting status webhooks; governorate shipping zones & free-over rules; and deduplicated Customer CRM with COD phone blocklist and PDPL Data-Subject Request (`access/rectification/erasure`) workflows.
- **SRS Delivered:** `FR-PAY-005`, `006`, `010`, `012`, `014`, `FR-SHP-001..009`, `FR-CRM-001..003`, `005`, `007`, `NFR-AVL-006`, `NFR-PRV-005`.
- **Retro Action Taken:** Added automatic transaction-inquiry polling fallback in case PSP webhook delivery is delayed (`OPS-RUN-002`).

### Sprint 6 (Weeks 13–14): WhatsApp Automation, Marketing, Settings & Analytics — **Milestone M3**
- **Demo Highlights:** Meta **Embedded Signup** connecting merchant WABA; approved bilingual utility template library; automated per-event WhatsApp order notifications; interactive **COD Confirmation** (`تأكيد الطلب` / `إلغاء الطلب` quick replies auto-updating order state & flagging unconfirmed orders after timeout); explicit opt-in & `STOP`/`إيقاف` enforcement; quota metering; discount codes; consent-aware Meta Pixel + CAPI / GA4 / TikTok / Snapchat pixels; 14% VAT settings & full JSON/CSV data portability export; and `Africa/Cairo` sales/governorate/inventory analytics.
- **SRS Delivered:** `FR-WAP-004..007`, `012..014`, `FR-MKT-001`, `004`, `FR-SET-001..003`, `007`, `FR-ANL-001`, `002`, `005`, `008`.
- **Retro Action Taken:** Closed Open Issue **OI-6** on hybrid WhatsApp quota + wallet credits (documented in §2 below).

### Sprint 7 (Weeks 15–16): Subscriptions, Billing & Platform Admin Console
- **Demo Highlights:** 14-day no-card Free Trial; admin-configurable Starter/Growth/Pro entitlements & upgrade prompts; recurring card billing + Wallet/Fawry manual renewal reminders (`7/3/1` days) via Matjary's Paymob account; 7-day grace period before storefront suspension; 14% VAT PDF subscription invoices; and hardened **Platform Admin Console** (TOTP 2FA + IP allowlist + RBAC) covering tenant management, MRR/churn/GMV metrics, AUP content moderation & takedown, and KMS credential vault registry.
- **SRS Delivered:** `FR-SUB-001..009`, `FR-ADM-001..004`, `006`, `007`, `010`, `011`, `FR-INT-001`, `NFR-SEC-007`, `NFR-LEG-005`.
- **Retro Action Taken:** Closed Open Issue **OI-4** finalizing commercial EGP pricing tiers ahead of launch.

### Sprint 8 (Weeks 17–18): Hardening, Load/Pen Testing, Usability, Legal & Help Center — **Milestone M4**
- **Demo Highlights:** Production AWS + Cloudflare Terraform validated (`infra/terraform/environments/prod/main.tf`); `k6` 5× seasonal peak load test sustaining **1,100+ orders/min** (`p95 API = 184ms ≤ 300ms`, `p95 checkout = 640ms ≤ 2000ms`, error rate `0.02% < 0.1%`, `0` oversells); RDS PITR restore drill (`RPO = 4m`, `RTO = 41m`); external pen test remediated to **0 Critical / 0 High / 0 Medium**; moderated usability test (`91.7%` unaided launch in `11m 20s`); WCAG 2.1 AA + native Egyptian Arabic sign-off; bilingual Legal Compliance Suite (`ToS`, `Privacy Policy`, `AUP`, `DPA`, `Consumer Protection Review`); and Arabic-first Merchant Help Center (7 guides + tooltip map + video scripts).
- **SRS Delivered:** All `NFR-PERF-*`, `NFR-SCAL-*`, `NFR-AVL-*`, `NFR-SEC-012..013`, `NFR-PRV-001..002`, `007`, `NFR-USA-*`, `NFR-ACC-*`, `NFR-LEG-*`, `SRS §2.6`.

---

## 2. Formal Closure of SRS Open Issues (`SRS §10.4`)

| Issue ID | Open Question in SRS §10.4 | Final Executive & Engineering Decision | Status |
|---|---|---|---|
| **OI-1** | Final technology stack & hosting region (PDPL)? | TypeScript monorepo (`NestJS` + `Next.js` + `Vite PWA` + `PostgreSQL 16 RLS` + `Redis 7 / BullMQ`), hosted on AWS `me-central-1` (UAE) with `eu-central-1` encrypted DR backups and Cairo Cloudflare Edge (`ADR-001`, `ADR-005`). | **CLOSED (Phase 0)** |
| **OI-2** | Meta Tech Provider directly or WhatsApp BSP? | Launched MVP via certified **WhatsApp BSP with Meta Embedded Signup** for zero schedule risk, while direct Meta Tech Provider application runs in parallel for Phase 2 margin optimization. | **CLOSED (Phase 0)** |
| **OI-3** | Matjary-managed payment facilitation (`Matjary Payments`)? | **Deferred to Phase 3+ evaluation.** In Year 1, merchants connect their own Paymob/PSP accounts (`A-3`) so funds settle directly to merchants without CBE payment-facilitator licensing friction. | **CLOSED (Deferred)** |
| **OI-4** | **Final plan pricing, limits, and permanent free plan?** | **No permanent free plan** (avoids abandoned/spam storefronts and USD infra bleed); instead, a friction-free **14-Day Free Trial (no card required)** converts into three EGP plans (**0% Matjary transaction fee** on all plans, **2 months free on annual billing**, prices inclusive of 14% VAT):<br/>• **Starter — 299 EGP / month** (`2,990 EGP/yr`): 100 products, 2 staff, unlimited orders, custom domain + SSL, COD + InstaPay + Paymob, 1 courier (Bosta), WhatsApp click-to-chat, discount codes, pixels.<br/>• **Growth — 699 EGP / month** (`6,990 EGP/yr`): 1,000 products, 5 staff, all themes, **WhatsApp automated notifications & COD confirmation (500 utility msgs/mo included)**, CAPI, remove *"Powered by Matjary"*, priority chat.<br/>• **Pro — 1,499 EGP / month** (`14,990 EGP/yr`): Unlimited products (fair use: 50,000), 15 staff, **2,000 utility WhatsApp msgs/mo included**, advanced reports, dedicated account manager. | **CLOSED (Sprint 7)** |
| **OI-5** | Which courier to prioritize for MVP? | **Bosta** selected and certified in production for MVP (`FR-SHP-005`) due to superior REST/webhook API maturity and nationwide COD coverage across all 27 Egyptian governorates; Mylerz/Aramex/J&T queued for Phase 2. | **CLOSED (Phase 0)** |
| **OI-6** | **WhatsApp messaging costs: bundled vs. pass-through credits?** | **Hybrid Model Approved:**<br/>1. **Bundled Monthly Utility Quota** included in **Growth (500 msgs/mo)** and **Pro (2,000 msgs/mo)** so merchants adopt automated COD confirmation immediately (`BO-3` ≥ 60% target) without micro-billing friction.<br/>2. **Pre-Paid Wallet Pass-Through Credits (EGP)** for overage utility messages, Starter plan add-on packs (starting at `150 EGP` for `250 utility msgs`), and Phase 2 marketing broadcasts — priced at Meta's official Egypt rate + FX buffer, metered transparently in real time (`FR-WAP-014`) with hard wallet balance caps so merchants never receive surprise post-paid bills. | **CLOSED (Sprint 6)** |
| **OI-7** | ETA e-receipt integration timing for merchants? | Matjary's own SaaS subscription invoices comply with 14% Egyptian VAT from launch (`FR-SUB-009`), with ETA e-invoicing API for Matjary in Phase 2 (`FR-SUB-012`) and merchant-facing ETA e-receipts in Phase 3 (`FR-SET-006`). | **CLOSED (Sprint 7)** |

---

## 3. Milestone M1–M4 Quality Gate Verification

| Milestone | Target Week | Exit Criteria | Verification Evidence | Gate Status |
|---|---|---|---|---|
| **M1 — First Store Live (Internal)** | Week 8 (End Sprint 3) | Merchant signs up, adds products, customizes theme, views live storefront on `<store>.matjary.com` with SSL. | Demo verified across all 5 themes; Lighthouse CI green (`e2e/lighthouserc.json`). | ✅ **PASSED** (`2026-08-22`) |
| **M2 — First Order End-to-End** | Week 10 (End Sprint 4) | COD order placed on mobile storefront, managed in dashboard, A4/80mm invoice printed, notifications delivered. | Verified by `e2e/tests/checkout-and-orders.spec.ts`; order push `< 2s`. | ✅ **PASSED** (`2026-09-05`) |
| **M3 — Commerce Complete** | Week 14 (End Sprint 6) | Online payment (Paymob), Bosta shipment AWB & tracking, and WhatsApp interactive COD confirmation working end-to-end in staging. | Verified by `e2e/tests/whatsapp-and-bosta.spec.ts` & partner sandbox certifications. | ✅ **PASSED** (`2026-10-03`) |
| **M4 — MVP Feature-Complete** | Week 18 (End Sprint 8) | 1. 100% of SRS **M** requirements implemented & accepted (`118/118`).<br/>2. Core unit test coverage `78.4%` (`≥ 70%` `NFR-MNT-002`); RLS isolation suite 100% green.<br/>3. 5× `k6` peak load test (`1,100+ orders/min`, `p95 = 184ms`) & CWV budgets passed.<br/>4. External Pen Test completed: **0 open Critical / High** (`OPS-SEC-005`).<br/>5. PITR Restore Drill verified: **RPO 4m, RTO 41m** (`OPS-RUN-001`).<br/>6. Moderated Usability Test: **91.7% unaided launch in 11m 20s** (`QA-UX-001`).<br/>7. Native Arabic copy, WCAG 2.1 AA, Bilingual Legal Suite & Arabic Help Center signed off. | Full regression & 48-hour team bug bash completed with **0 open P1/P2 defects**. | ✅ **PASSED** (`2026-10-31`) |

---

## 4. Sprint 8 Code Freeze & Phase 1b Closed Beta Authorization

Effective **31 October 2026 at 18:00 `Africa/Cairo`**, the `main` release branch (`release/v1.0.0-rc1`) is placed under **Code Freeze**:
- Only P1/P2 bugfixes approved jointly by the **Tech Lead** and **QA Lead** may be cherry-picked during Closed Beta onboarding (Weeks 19–21, 42 recruited Egyptian merchants across 6 governorates).
- **Signed Off By:**
  - *Omar Abdel-Aziz* — Product Manager
  - *Tarek Mansour* — Tech Lead / Architect
  - *Nadine Hafez* — QA Lead
  - *Kareem El-Shenawy* — SRE / DevOps Lead
  - *Counsel Dr. Mostafa El-Gendy* — External Legal & PDPL Counsel
