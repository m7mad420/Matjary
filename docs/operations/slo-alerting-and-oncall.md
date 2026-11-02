# SLO Multi-Window Alerting, On-Call Escalation & Provider Outage Runbooks

| Field | Value |
|---|---|
| **Document ID** | `OPS-RUN-002` |
| **Owner** | SRE & Engineering Leadership |
| **SRS Traceability** | `NFR-AVL-001` (Storefront ≥ 99.9%), `NFR-AVL-002` (Dashboard ≥ 99.5%), `NFR-AVL-003` (Maintenance windows), `NFR-AVL-006` (Third-party outage resilience), `NFR-AVL-007` (CDN stale-while-revalidate), `NFR-PERF-003..007`, `NFR-MNT-006` |
| **Status Page** | `https://status.matjary.com` (Bilingual Arabic / English) |

---

## 1. Service Level Objectives (SLOs) & Monthly Error Budgets

| Service Tier | SLI Definition | Monthly Target | Monthly Error Budget (30d) | SRS Ref |
|---|---|---|---|---|
| **Storefront & Checkout** | Proportion of valid HTTP requests (`!5xx` & `!timeout`) on `*.matjary.com`, custom domains, and `/api/v1/storefront/*` | **≥ 99.9%** | **43.2 minutes** (`0.1%`) | `NFR-AVL-001` |
| **Merchant Dashboard PWA** | Proportion of valid requests on `app.matjary.com` & `/api/v1/*` merchant endpoints | **≥ 99.5%** | **3 hours 36 minutes** (`0.5%`) | `NFR-AVL-002` |
| **Core API Latency** | Response latency of core REST endpoints (excluding external PSP/courier network RTT) | **p95 ≤ 300 ms**<br/>**p99 ≤ 1,000 ms** | `< 5%` requests `> 300ms` over any rolling 15m | `NFR-PERF-003` |
| **Checkout Order Placement** | End-to-end `POST /storefront/checkout/orders` transaction latency | **p95 ≤ 2,000 ms** | `< 5%` checkouts `> 2.0s` over rolling 15m | `NFR-PERF-004` |
| **Arabic Catalog Search** | `GET /storefront/search` latency for catalogs up to 10,000 products | **p95 ≤ 500 ms** | `< 5%` searches `> 500ms` over rolling 15m | `NFR-PERF-006` |
| **Real-Time Order Push** | Time from order commit to merchant WebSocket/SSE & Web Push delivery | **p95 ≤ 5,000 ms** | `< 5%` notifications `> 5.0s` | `NFR-PERF-007` |

---

## 2. Multi-Window, Multi-Burn-Rate Alerting Matrix

To eliminate alert fatigue while catching genuine outages within minutes, Matjary implements the Google SRE multi-window error-budget burn-rate model in CloudWatch + Grafana Cloud (`NFR-MNT-006`):

| Alert Name | Long Window | Short Window | Burn Rate | 99.9% SLO Error Threshold | Budget Consumed Before Fire | Severity & Delivery |
|---|---|---|---|---|---|---|
| **Fast Burn — Critical** | `1 hour` | `5 minutes` | **14.4×** | `> 1.44%` 5xx rate | `2%` of monthly budget | **P1** — PagerDuty Phone/SMS + Slack `#inc-p1` |
| **Medium Burn — High** | `6 hours` | `30 minutes` | **6.0×** | `> 0.60%` 5xx rate | `5%` of monthly budget | **P2** — PagerDuty Push/SMS + Slack `#inc-p2` |
| **Slow Burn — Warning** | `3 days` | `6 hours` | **1.0×** | `> 0.10%` 5xx rate | `10%` of monthly budget | **P3** — Jira Ops Ticket + Slack `#sre-alerts` |
| **API Latency Breach** | `15 minutes` | `5 minutes` | — | `p95 > 300ms` or `p99 > 1000ms` | 3 consecutive 5m periods | **P2** — PagerDuty Push + Slack `#inc-p2` |
| **Checkout Latency Breach** | `15 minutes` | `5 minutes` | — | `p95 > 2000ms` | 3 consecutive 5m periods | **P1** — PagerDuty Phone/SMS |
| **Dead-Letter Queue Surge** | `15 minutes` | `5 minutes` | — | BullMQ DLQ `> 50 jobs` | Immediate | **P2** — PagerDuty Push |

---

## 3. Incident Severity Levels, Response SLAs & Escalation Matrix

### 3.1 P1–P4 Response & Update SLAs

| Severity | Definition | Ack SLA | Mitigation Target | Status Page Update Cadence |
|---|---|---|---|---|
| **P1 — Critical** | Platform-wide storefront/checkout outage, cross-tenant security anomaly, payment double-charge, or `14.4×` fast SLO burn. | **≤ 5 min** (24×7) | **≤ 30 min** | Within **15 min**, then every **30 min** |
| **P2 — High** | Major subsystem degraded (Paymob/Bosta/WhatsApp integration stalled, dashboard down, `6×` medium SLO burn, API `p95 > 300ms`). | **≤ 15 min** (24×7) | **≤ 2 hours** | Within **30 min**, then every **60 min** |
| **P3 — Medium** | Non-critical feature impaired with workaround (CSV export delayed, analytics lag `> 1h`, single custom domain SSL pending). | **≤ 2 hours** (Business hrs) | **≤ 24 hours** | Internal banner if >10 merchants impacted |
| **P4 — Low** | Cosmetic UI/RTL glitch, minor tooltip issue, non-customer-impacting warning. | **Next business day** | Next Sprint release | None |

### 3.2 On-Call Rotation & Escalation Matrix

- **Rotation Cadence:** Weekly handoff every **Sunday at 10:00 `Africa/Cairo`** (aligned with the Egyptian Sunday–Thursday workweek).
- **Escalation Path (Automated in PagerDuty):**
  1. **`T+0 min`:** **Primary On-Call Engineer** (rotates across SRE + Senior Backend Engineers) — Push + SMS + Automated Phone Call.
  2. **`T+5 min` (if unacknowledged):** **Secondary On-Call Engineer** (Integrations / Full-Stack Engineer) — Push + SMS + Phone Call.
  3. **`T+15 min` (or immediately on confirmed P1):** **Tech Lead / Architect** assumes Incident Commander (IC) role; **Customer Support Lead** joins for merchant communications.
  4. **`T+30 min` (if P1 unresolved or data/legal risk):** **CTO / CEO** & **Legal Counsel / DPO** (mandatory if personal data exposure suspected per `OPS-RUN-003`).

---

## 4. Third-Party Provider Outage Runbooks (`NFR-AVL-006`)

Per `NFR-AVL-006`, failure of any external PSP, courier, or messaging provider **must never prevent a shopper from placing an order**; COD remains continuously operational and asynchronous side-effects queue safely in PostgreSQL Outbox + BullMQ.

### 4.1 Runbook A: Paymob Payment Gateway Outage / Callback Degradation

- **Symptoms:** Elevated `5xx`/timeouts on `accept.paymob.com/api/acceptance/iframes`, or missing Paymob HMAC transaction webhooks (`PendingPayment` orders accumulating `> 15 min`).
- **Automated System Behavior:**
  - Circuit breaker (`opossum` on `PaymobAdapter`) opens after `50%` failures across 20 requests within 60s.
  - Storefront checkout dynamically hides or badges unavailable card/wallet options with friendly Arabic guidance (`"الدفع بالبطاقة متوقف مؤقتاً من مزود الخدمة — يمكنك إتمام طلبك بالدفع عند الاستلام أو إنستاباي"`) while keeping **COD** and **InstaPay** 100% active.
  - Inventory reservations for interrupted `PendingPayment` orders automatically release after the `30-minute` expiry job (`FR-INV-012`) unless reconciled.
- **On-Call Operator Steps:**
  1. Check Paymob Partner Status & verify whether issue is iframe generation or webhook delivery.
  2. If only webhooks are delayed: trigger the reconciliation worker (`bullmq:paymob:reconcile-pending`) which polls Paymob's Transaction Inquiry API for orders in `PendingPayment` older than 10 minutes.
  3. Post an Informational notice in the Merchant Dashboard banner if Paymob downtime exceeds 20 minutes.

### 4.2 Runbook B: Bosta Courier API Outage

- **Symptoms:** `POST /deliveries` to Bosta API returns `502/503/504` or times out (`> 10s`); AWB generation fails from the Merchant Dashboard.
- **Automated System Behavior:**
  - Order confirmation and storefront checkout are completely unaffected.
  - Merchant shipment requests transition to `ShipmentQueued` in the Transactional Outbox and retry via BullMQ with exponential backoff (`1m → 2m → 5m → 15m → 30m → 60m`, up to 24 hours).
- **On-Call Operator Steps:**
  1. Confirm Bosta API health and check BullMQ `courier-bosta` queue depth in Grafana.
  2. Enable dashboard banner notifying merchants that Bosta AWB numbers are queued and will generate automatically once Bosta recovers, or merchants may export confirmed orders to CSV (`FR-ORD-014`) / switch urgent orders to **Self-Delivery** (`FR-SHP-004`).
  3. Once Bosta recovers, drain queued jobs at controlled concurrency (`concurrency = 10`) to avoid hitting Bosta rate limits.

### 4.3 Runbook C: Meta WhatsApp Cloud API / BSP Outage

- **Symptoms:** Meta Graph API returns `131000` / `5xx`, or `cod_confirmation` interactive messages remain in `queued` without `sent`/`delivered` webhook receipts (`FR-WAP-012`).
- **Automated System Behavior:**
  - Outbound WhatsApp jobs retry with exponential backoff (`FR-NTF-006`).
  - For stores with **SMS Fallback** enabled (`FR-NTF-005`), critical order confirmations fail over to the local Egyptian SMS aggregator after 3 failed Graph API attempts.
  - Unconfirmed COD orders automatically surface in the merchant's `"بانتظار التأكيد الهاتفي" (Unconfirmed — needs call)` filter after the store's configured timeout (`FR-WAP-006`) so merchants can confirm by quick phone call without losing sales.
- **On-Call Operator Steps:**
  1. Check Meta Business Platform Status (`metastatus.com` → WhatsApp Business API) and BSP health dashboard.
  2. Pause non-urgent templates so Utility order notifications receive priority queue throughput on recovery.
  3. Update `status.matjary.com` component **"إشعارات واتساب التلقائية / WhatsApp Automation"** to *Degraded Performance*.

---

## 5. Public Status Page & Scheduled Maintenance Protocol

### 5.1 Public Status Page (`status.matjary.com`) Components

`status.matjary.com` displays real-time 90-day uptime bars and bilingual incident updates for:
1. **واجهات المتاجر وإتمام الشراء (Storefronts & Checkout)**
2. **لوحة تحكم التجار (Merchant Dashboard PWA)**
3. **بوابات الدفع الإلكتروني — Paymob (Online Payments)**
4. **الربط مع شركات الشحن — بوسطة (Courier & AWB Integration)**
5. **إشعارات وتأكيدات واتساب (WhatsApp Cloud API Notifications)**

### 5.2 Bilingual Incident Update Template

> **العربية:** `[قيد المعالجة — ١٥:٤٠ بتوقيت القاهرة]` نلاحظ حالياً بطئاً مؤقتاً في إصدار بوليصات الشحن عبر مزود الخدمة الخارجي (بوسطة). جميع المتاجر واستقبال الطلبات والدفع عند الاستلام يعملون بكفاءة ١٠٠٪، وسيتم إصدار البوليصات المجدولة تلقائياً فور استقرار الخدمة.
>
> **English:** `[Identified — 15:40 Cairo Time]` We are observing temporary delays in AWB generation via our external courier partner (Bosta). All storefronts, checkouts, and COD order placements are 100% operational. Queued shipments will be issued automatically upon partner recovery.

### 5.3 Scheduled Maintenance Policy (`NFR-AVL-003`)

- All planned infrastructure maintenance requiring brief write freezes must be announced **≥ 48 hours in advance** via `status.matjary.com`, email, and an in-app dashboard banner.
- Execution is strictly restricted to Egypt's lowest-traffic window: **03:00–06:00 `Africa/Cairo` time** (excluding Ramadan Suhoor peaks, where maintenance shifts to **06:00–08:30 `Africa/Cairo`**).
- During backend maintenance, Cloudflare Edge continues serving storefront pages via `Cache-Control: public, stale-while-revalidate=86400, stale-if-error=86400` (`NFR-AVL-007`).
