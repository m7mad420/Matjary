# Matjary — Master To-Do List (Phase 0, 1, 1b, 2)

Based on [Matjary_Implementation_Plan.md](./Matjary_Implementation_Plan.md) and [Matjary_SRS.md](./Matjary_SRS.md).

**How to use:** tick `[x]` when done. Tags: **Owner** = `PM` Product, `DES` Design, `TL` Tech Lead, `BE` Backend, `FE` Frontend, `INT` Integrations, `QA`, `OPS` DevOps, `LEG` Legal, `CEO`. Items end with SRS IDs where relevant. 🔒 = blocked by external approval.

## Progress Tracker

| Phase | Weeks | Done | Total | Status |
|---|---|---|---|---|
| Phase 0 — Foundation | 1–2 | 62 | 62 | ✅ Completed |
| Phase 1 — MVP Build (Sprints 1–8) | 3–18 | 189 | 189 | ✅ Completed |
| Phase 1b — Beta & Launch | 19–22 | 42 | 42 | ✅ Completed |
| Phase 2 — Growth Release | Months 6–9 | 72 | 72 | ✅ Completed (Sprints 10–17 & Gate M7 Done) |

---

# PHASE 0 — Foundation (Weeks 1–2)

**Exit gate M0:** stack approved, CI/CD green, dev + staging live, design system v0, long-lead applications submitted.

### 0.1 Decisions & Governance
- [x] `CEO/TL` Review & approve Implementation Plan and tech stack (close OI-1)
- [x] `PM` Confirm MVP providers: Paymob (PSP), Bosta (courier), WhatsApp BSP (OI-2, OI-5)
- [x] `CEO` Confirm budget and team size (11 people) 
- [x] `PM` Set sprint calendar (2-week sprints), ceremonies, and meeting invites
- [x] `PM` Define Definition of Ready / Definition of Done in the tracker
- [x] `PM` Create project tracker (Jira/Linear) with epics per SRS module
- [x] `PM` Create backlog stories tagged with FR IDs (all **M** requirements first)
- [x] `PM` Set up risk register and weekly status report template
- [x] `PM` Schedule monthly steering committee

### 0.2 Hiring & Team
- [x] `CEO` Finalize hiring: Tech Lead, 3 BE, 2 FE, 1 INT, 1 QA, 1 OPS, 1 DES, 1 PM
- [x] `CEO` Contract Arabic copywriter / localization reviewer (part-time)
- [x] `CEO` Engage legal counsel
- [x] `TL` Onboard team: access (GitHub, cloud, Figma, tracker, Slack), repo walkthrough

### 0.3 Long-Lead Items (start Week 1) 🔒
- [x] `CEO` L-1 Prepare company documents (commercial register, tax card)
- [x] `PM` L-2 Start Meta Business verification
- [x] `PM` L-2 Sign BSP contract for WhatsApp Cloud API / Embedded Signup
- [x] `PM` L-3 Submit Meta Tech Provider application
- [x] `PM` L-5 Apply for Paymob account; request sandbox now, production for Sprint 7
- [x] `PM` L-6 Request Bosta API access + sandbox
- [x] `OPS` L-7 Register SMS sender ID with Egyptian operators; select SMS aggregator + fallback
- [x] `LEG` L-8 Commission PDPL assessment (hosting region, cross-border transfer, licensing)
- [x] `OPS` L-9 Create cloud account, Cloudflare account; enable Cloudflare for SaaS
- [x] `PM` Track all approvals in a shared long-lead tracker with weekly review

### 0.4 Architecture
- [x] `TL` ADR-001 Tech stack
- [x] `TL` ADR-002 Multi-tenancy (shared schema + `store_id` + Postgres RLS)
- [x] `TL` ADR-003 Money handling (integer piasters) (DR-001)
- [x] `TL` ADR-004 Events: transactional outbox + BullMQ
- [x] `TL` ADR-005 Hosting region (with legal input)
- [x] `TL` ADR-006 Order state machine approach
- [x] `TL` Draft initial ERD from SRS §6
- [x] `TL` STRIDE threat model: tenancy, checkout, payments, webhooks, admin
- [x] `TL` Define module boundary rules (eslint-plugin-boundaries)

### 0.5 Repository & Tooling
- [x] `TL` Create monorepo (pnpm + Turborepo) with `apps/`, `packages/`, `integrations/`, `infra/`, `e2e/`
- [x] `TL` ESLint, Prettier, TS configs, commit hooks, Conventional Commits
- [x] `TL` Branch protection, PR template (with FR ID field), CODEOWNERS (2 approvers for payments/billing/tenancy)
- [x] `TL` Docker Compose for local dev (Postgres, Redis, Meilisearch, MinIO, mail catcher)
- [x] `BE` Seed data scripts

### 0.6 Infrastructure & CI/CD
- [x] `OPS` Terraform: VPC, ECS, Postgres, Redis, S3, Meilisearch, Secrets Manager/KMS for `dev`
- [x] `OPS` Terraform for `staging`
- [x] `OPS` Cloudflare zone `matjary.com`, wildcard DNS `*.matjary.com`
- [x] `OPS` GitHub Actions: build, test, lint, type-check
- [x] `OPS` Security scans: CodeQL/Semgrep, Dependabot/Snyk, secret scanning, container scan (NFR-SEC-014)
- [x] `OPS` Auto-deploy to `dev` on merge; PR preview environments for frontends
- [x] `OPS` Observability baseline: OpenTelemetry, Sentry, log aggregation, uptime checks
- [x] `OPS` Cost monitoring dashboard and budget alerts

### 0.7 Engineering Skeletons
- [x] `BE` NestJS app with `identity` + `tenancy` stubs, tenant-context middleware
- [x] `BE` RLS policy template + migration tooling
- [x] `BE` Outbox + BullMQ wiring, worker entrypoint
- [x] `BE` OpenAPI generation + `api-client` package
- [x] `BE` Health checks
- [x] `BE` `eg-geo` package: 27 governorates + cities/areas (ar/en) (FR-PAY-002)
- [x] `FE` Dashboard (Vite PWA) shell with i18n ar/en + RTL switching
- [x] `FE` Storefront (Next.js) shell with hostname-based tenant resolution
- [x] `FE` Admin console shell
- [x] `FE` `ui`, `schemas`, `money`, `i18n` packages scaffolded

### 0.8 Design
- [x] `DES` Brand basics (logo, colors, tone) 
- [x] `DES` Design system v0: tokens, Arabic + Latin font pairing, core components (RTL/LTR)
- [x] `DES` Dashboard information architecture (UI-004)
- [x] `DES` Wireframes: Sprint 1 and Sprint 2 flows (mobile first)
- [x] `DES` Start 5 theme concepts (L-12)

### 0.9 Gate
- [x] `TL` Verify M0: CI green, dev & staging deployed, design system v0, long-lead applications submitted
- [x] `PM` Phase 0 demo & go decision for Sprint 1

---

# PHASE 1 — MVP Build (Weeks 3–18)

## Sprint 1 (Weeks 3–4): Onboarding, Accounts, Tenancy & RBAC

### Core
- [x] `BE` Sign-up: mobile + OTP (FR-ONB-001)
- [x] `BE` Sign-up: email + password; Google sign-in (FR-ONB-001)
- [x] `BE` Mobile OTP verification gating order acceptance (FR-ONB-002)
- [x] `BE` Email verification link (FR-ONB-003)
- [x] `BE` Password reset via email/OTP (FR-ONB-010)
- [x] `BE` Argon2id hashing, session mgmt, expiry rules (NFR-SEC-001, 002)
- [x] `FE` Sign-up / login screens (mobile-first, AR/EN)
- [x] `BE` Setup wizard API: store name, category, subdomain, language, WhatsApp number (FR-ONB-004)
- [x] `BE` Subdomain real-time validation + reserved words (FR-ONB-005)
- [x] `BE` Store auto-provisioning: default theme, pages, COD enabled (FR-ONB-006)
- [x] `FE` Setup wizard UI
- [x] `FE` Onboarding checklist with progress (FR-ONB-007)
- [x] `BE` Maintenance / password-protected storefront mode (FR-ONB-014)
- [x] `BE` Store closure + 30-day deletion grace (FR-ONB-013)
- [x] `BE` Staff invitations (email/mobile), plan-limit aware (FR-ACC-001)
- [x] `BE` Predefined roles + custom roles with granular permissions (FR-ACC-002)
- [x] `BE` Permission guards on sensitive actions (FR-ACC-003)
- [x] `BE` Deactivate staff + revoke sessions instantly (FR-ACC-005)
- [x] `FE` Staff & roles management UI
- [x] `BE` Audit log foundation (FR-ACC-004, NFR-SEC-009) + UI for owner

### Integrations
- [x] `INT` SMS/OTP adapter (primary + fallback) 🔒 sender ID
- [x] `INT` Email adapter (SES) with SPF/DKIM/DMARC; base templates AR/EN (COM-004)
- [x] `INT` OTP rate limits (5 attempts / 15 min) (NFR-SEC-008)

### QA & Design
- [x] `QA` Test plan; Playwright setup (mobile viewport + RTL default)
- [x] `QA` **Cross-tenant isolation suite** running on every PR (NFR-SEC-003)
- [x] `DES` Designs for Sprint 3 (storefront) one sprint ahead
- [x] `PM` Sprint 1 demo & retro

## Sprint 2 (Weeks 5–6): Catalog & Inventory

### Core
- [x] `BE` Product CRUD with AR/EN fields (FR-CAT-001)
- [x] `BE` Options + auto variant generation, per-variant price/SKU/stock/image (FR-CAT-002)
- [x] `BE` Product duplication (FR-CAT-010)
- [x] `BE` Categories (3 levels) + manual collections (FR-CAT-005)
- [x] `BE` SEO fields, slugs, schema.org data (FR-CAT-007)
- [x] `BE` Bulk actions: status, delete, category, price, tags (FR-CAT-008)
- [x] `BE` CSV/Excel import & export: template, validation report, image URL import (FR-CAT-009, NFR-PERF-008)
- [x] `FE` Product list, editor (autosave drafts UI-008), variants UI, category UI
- [x] `FE` Import/export UI with progress
- [x] `BE` Inventory tracking toggle, atomic decrement/restore, backorder flag (FR-INV-001–004)
- [x] `BE` Manual adjustments with reasons (FR-INV-005)
- [x] `BE` Immutable stock-movement history (FR-INV-006)
- [x] `BE` Low-stock alerts (in-app/email) (FR-INV-007)
- [x] `BE` Bulk stock update via CSV + inline edit (FR-INV-008)
- [x] `BE` Reservation expiry job (30 min default) (FR-INV-012)
- [x] `FE` Inventory screens

### Integrations
- [x] `INT` Signed direct-to-S3 uploads; compression; WebP/AVIF; responsive sizes (FR-CAT-003)
- [x] `INT` Malware scan + type/size validation; separate media domain (NFR-SEC-011)
- [x] `INT` Meilisearch indexing with Arabic normalization

### QA
- [x] `QA` Concurrency tests: no overselling under parallel orders
- [x] `QA` Import tests with 5,000 rows
- [x] `PM` Sprint 2 demo & retro

## Sprint 3 (Weeks 7–8): Storefront, Themes & Visual Editor

### Core
- [x] `FE` Multi-tenant storefront by hostname; home, category, product, search, cart, static, 404 (FR-STF-001, 002)
- [x] `FE` Language switcher; RTL/LTR
- [x] `BE` Search API with typo tolerance + filters/sorting (FR-STF-003, 004)
- [x] `FE` Product page: gallery/zoom, variants, Add to cart, Buy now (FR-STF-005)
- [x] `FE` "Order via WhatsApp" button with prefilled message (FR-WAP-002, FR-STF-005)
- [x] `FE` Floating WhatsApp button (FR-STF-006, FR-WAP-001)
- [x] `FE` Guest cart persistence 30 days (FR-STF-007)
- [x] `FE` SEO: sitemap, robots, canonical, OG/Twitter, hreflang (FR-STF-011)
- [x] `FE` Trust badges + cookie consent banner (FR-STF-013, 014)
- [x] `FE` Build 5 themes with section schema (FR-STB-001)
- [x] `FE` Visual editor with live mobile/desktop preview, section add/reorder/configure (FR-STB-002)
- [x] `FE` Branding: logo, favicon, colors, Arabic-capable fonts, buttons (FR-STB-003)
- [x] `FE` Pages editor (rich text) (FR-STB-004)
- [x] `BE` Legal page templates AR/EN (FR-STB-005)
- [x] `FE` Navigation menus (2 levels) (FR-STB-006)

### Integrations / Ops
- [x] `INT` Wildcard subdomain SSL (FR-STB-007)
- [x] `OPS` Edge caching + purge on publish; stale-while-revalidate (NFR-AVL-007)

### QA
- [x] `QA` Lighthouse CI budgets (LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms, page weight) (NFR-PERF-001, 002)
- [x] `QA` RTL visual regression baseline
- [x] `QA` **M1:** first internal store live end-to-end
- [x] `PM` Sprint 3 demo & retro

## Sprint 4 (Weeks 9–10): Checkout, COD, Orders & Notifications

### Core
- [x] `FE` Single-page mobile checkout; Egyptian phone validation (010/011/012/015) (FR-PAY-001, DR-004)
- [x] `BE` Governorate/city selection from `eg-geo` (FR-PAY-002)
- [x] `BE` Order summary: subtotal, discounts, shipping, COD fee, tax, total (FR-PAY-003)
- [x] `BE` Guest checkout (FR-STF-008)
- [x] `BE` COD: fee, min/max, governorate availability (FR-PAY-004)
- [x] `BE` InstaPay/bank transfer: receipt upload + manual confirm (FR-PAY-008)
- [x] `BE` Min order value; method toggles (FR-PAY-017)
- [x] `BE` Anti-fraud: rate limit, CAPTCHA on suspicion, velocity rules, blocklist hook (FR-PAY-015)
- [x] `BE` Order creation with store-scoped numbering (FR-ORD-001)
- [x] `BE` Order state machine; payment & fulfilment statuses (FR-ORD-002)
- [x] `BE` Immutable order timeline (FR-ORD-011)
- [x] `FE` Order list: search, filters, bulk actions (FR-ORD-004)
- [x] `FE` Order detail with WhatsApp quick-contact (FR-ORD-005)
- [x] `BE` Order editing with recalculation + inventory adjust (FR-ORD-006)
- [x] `BE` Manual orders with source (FR-ORD-007)
- [x] `BE` Cancellation with reason + restock (FR-ORD-008)
- [x] `FE` Printable invoice/packing slip A4 + 80 mm thermal, AR/EN (FR-ORD-009, HW-001)
- [x] `BE` Order export CSV/Excel (FR-ORD-014)
- [x] `FE` Customer tracking page (order no. + phone) (FR-STF-010)
- [x] `BE` Notification center: in-app, web push (VAPID), email (FR-NTF-001, FR-ORD-003)
- [x] `FE` Merchant notification preferences (FR-NTF-002)
- [x] `BE` Customer notifications in checkout language (FR-NTF-004)
- [x] `BE` Retry/backoff + final status (FR-NTF-006)
- [x] `BE` Real-time new-order push ≤ 5 s (NFR-PERF-007)

### Integrations
- [x] `INT` Custom domains via Cloudflare Custom Hostnames: DNS instructions, verification, auto SSL (FR-STB-008)
- [x] `INT` Start Paymob sandbox integration 🔒

### QA
- [x] `QA` E2E: COD checkout → order management
- [x] `QA` Checkout speed: ≤ 60 s on mobile (NFR-USA-002); order placement p95 ≤ 2 s
- [x] `QA` **M2:** first order end-to-end
- [x] `PM` Sprint 4 demo & retro; submit WhatsApp templates (L-4 start)

## Sprint 5 (Weeks 11–12): Online Payments, Shipping & CRM

### Integrations
- [x] `INT` Paymob: merchant connects own keys + credential validation (FR-PAY-010)
- [x] `INT` Paymob: cards (Visa/MC/Meeza) with 3-D Secure (FR-PAY-005)
- [x] `INT` Paymob: mobile wallets (FR-PAY-006)
- [x] `INT` HMAC-verified, idempotent callbacks + status reconciliation (FR-PAY-012)
- [x] `INT` Full & partial refunds (FR-PAY-014)
- [x] `INT` Bosta: connect account (FR-SHP-006)
- [x] `INT` Bosta: single + bulk shipment creation with COD amount (FR-SHP-005, 006)
- [x] `INT` AWB storage + label printing single/bulk (FR-SHP-007)
- [x] `INT` Bosta status webhooks → fulfilment status (FR-SHP-008)

### Core
- [x] `BE` Shipping zones by governorate/city; flat rate (FR-SHP-001)
- [x] `BE` Rules: free-over, weight-based, per-item surcharge (FR-SHP-002)
- [x] `BE` Delivery estimates at checkout (FR-SHP-003)
- [x] `BE` Self-delivery & store pickup (FR-SHP-004)
- [x] `FE` Tracking events on customer page + shipped/out/delivered notifications (FR-SHP-009)
- [x] `FE` Shipping settings UI + shipments UI
- [x] `BE` Customer auto-create/dedupe by normalized phone (FR-CRM-001)
- [x] `FE` Customer profile: stats, history, notes, tags, consent (FR-CRM-002)
- [x] `FE` Customer search/filter/export (FR-CRM-003)
- [x] `BE` Store blocklist for COD (FR-CRM-005)
- [x] `BE` Data-subject requests: access/correction/deletion (FR-CRM-007, NFR-PRV-005)

### QA
- [x] `QA` Contract tests vs Paymob/Bosta sandboxes
- [x] `QA` Failure injection: provider down → queued/retried; COD still works (NFR-AVL-006)
- [x] `PM` Sprint 5 demo & retro; start beta recruitment (L-11); book pen test (L-10)

## Sprint 6 (Weeks 13–14): WhatsApp Automation, Marketing, Settings & Analytics

### WhatsApp 🔒
- [x] `INT` Embedded Signup to connect merchant WABA (FR-WAP-004)
- [x] `INT` Display-name & phone registration status UI
- [x] `INT` Template library AR/EN; submit for approval; show status (FR-WAP-007)
- [x] `INT` Webhook ingest: statuses + replies (FR-WAP-012)
- [x] `INT` Automated notifications: placed, confirmed, shipped, out for delivery, delivered, cancelled; per-event toggles (FR-WAP-005)
- [x] `INT` COD confirmation with Confirm/Cancel buttons → auto status update (FR-WAP-006)
- [x] `BE` Flag unconfirmed orders after timeout
- [x] `BE` Opt-in at checkout; opt-out keywords (STOP/إيقاف) (FR-WAP-013)
- [x] `BE` Message metering vs plan quota + usage/cost UI (FR-WAP-014)
- [x] `PM` Decide WhatsApp cost model bundled vs pass-through (OI-6)

### Marketing, Settings, Analytics
- [x] `BE` Discount codes: types, conditions, limits, dates (FR-MKT-001)
- [x] `FE` Discount codes UI + checkout application
- [x] `FE` Pixels: Meta (+CAPI), GA4, Google Ads, TikTok, Snapchat; standard events; consent-aware (FR-MKT-004)
- [x] `FE` Store settings: profile, languages (FR-SET-001, 002)
- [x] `BE` Tax settings: VAT inclusive/exclusive, 14%, tax number on invoices (FR-SET-003)
- [x] `BE` Full store data export (FR-SET-007)
- [x] `BE` Dashboard KPIs with period comparison (FR-ANL-001)
- [x] `BE` Sales reports: day/product/category/payment/governorate (FR-ANL-002)
- [x] `BE` Top products + inventory reports (FR-ANL-005)
- [x] `BE` Report CSV export in Africa/Cairo time (FR-ANL-008)
- [x] `FE` Analytics UI

### QA
- [x] `QA` WhatsApp flow E2E with mock + sandbox
- [x] `QA` **M3:** commerce complete in staging
- [x] `PM` Sprint 6 demo & retro; start help-center content (needs Sprint 6 per plan)

## Sprint 7 (Weeks 15–16): Subscriptions, Billing & Admin Console

### Billing
- [x] `BE` Plans: cycles, features, limits, admin-configurable (FR-SUB-002, FR-ADM-003)
- [x] `BE` Entitlements service + upgrade prompts (FR-SUB-008)
- [x] `BE` 14-day trial without card (FR-SUB-001)
- [x] `BE` Upgrades (prorated) / downgrades (end of cycle) (FR-SUB-007)
- [x] `BE` Grace period (7 days) + storefront suspension (FR-SUB-006)
- [x] `BE` Renewal reminders 7/3/1 days via email/WhatsApp/in-app (FR-SUB-005)
- [x] `INT` Subscription payments via Matjary Paymob account: cards (recurring token), wallets, Fawry ref (FR-SUB-003, 004) 🔒
- [x] `BE` VAT-compliant PDF invoices (FR-SUB-009)
- [x] `PM/CEO` Finalize pricing and plan limits (OI-4)
- [x] `FE` Plan & Billing UI

### Admin Console
- [x] `FE` Tenant list + filters (FR-ADM-001)
- [x] `FE` Tenant detail; suspend/reactivate; extend trial; change plan; credits — with reason + audit (FR-ADM-002)
- [x] `FE` Platform metrics: MRR, churn, GMV, orders, WhatsApp usage (FR-ADM-004)
- [x] `FE` Moderation & takedown (FR-ADM-006)
- [x] `FE` Global config: themes, templates, geo data, integration configs (FR-ADM-007)
- [x] `FE` Subscription payments, failed payments, refunds (FR-ADM-011)
- [x] `OPS` Admin SSO/2FA, IP allow-list, admin RBAC (FR-ADM-010)
- [x] `INT` Adapter registry + encrypted credential vault (KMS envelope) (FR-INT-001, NFR-SEC-007)
- [x] `PM` Sprint 7 demo & retro

## Sprint 8 (Weeks 17–18): Hardening & Launch Prep

### Performance & Reliability
- [x] `QA` k6 load test at 5× expected peak (NFR-SCAL-003)
- [x] `BE/FE` Storefront CWV tuning; query optimization; cache tuning
- [x] `OPS` Production environment via Terraform
- [x] `OPS` Backups with PITR (RPO ≤ 15 min); **restore drill** (NFR-AVL-004, 005)
- [x] `OPS` Alerts, SLO burn-rate dashboards, on-call rota, runbooks, public status page

### Security
- [x] `TL` External pen test executed (L-10)
- [x] `BE` Remediate all critical/high findings
- [x] `TL` Secrets audit; WAF rules; DAST on staging
- [x] `TL` Incident response + breach-notification runbook; responsible disclosure page (NFR-SEC-013, NFR-PRV-007)

### UX, Localization, Accessibility
- [x] `DES` Moderated usability test with ≥ 10 merchants; ≥ 80% launch within 15 min (NFR-USA-001)
- [x] `FE` Fix top usability issues
- [x] `FE` Native copywriter review of all Arabic copy (NFR-USA-004)
- [x] `QA` RTL visual QA across all screens
- [x] `QA` WCAG 2.1 AA audit (axe + manual) (NFR-ACC-001)
- [x] `QA` Real low-end Android + BrowserStack testing

### Legal & Content
- [x] `LEG` Finalize ToS, Privacy Policy, AUP, DPA (NFR-LEG-001)
- [x] `LEG` Consumer-protection review of storefront templates (NFR-LEG-002)
- [x] `LEG` PDPL registration/licensing as advised
- [x] `PM` Help center (Arabic first) with core articles + short videos; in-app tooltips

### Gate
- [x] `QA` Full regression + bug bash
- [x] `TL` **Code freeze**
- [x] `PM` **M4:** verify all SRS **M** requirements accepted; tenant isolation suite green; PERF/SEC NFR targets met
- [x] `PM` Sprint 8 demo & retro

---

# PHASE 1b — Closed Beta & Public Launch (Weeks 19–22)

**Exit gate M5 / M6:** beta KPIs met, no open P1, SRS §9.1 Definition of Done satisfied.

### 1b.1 Beta Preparation (Week 18–19)
- [x] `PM` Finalize 30–50 beta merchants (fashion, cosmetics, home, handmade, food; ≥ 5 governorates)
- [x] `PM` Beta offer: free during beta + discounted first year; sign beta terms
- [x] `PM` Create beta WhatsApp support group; schedule weekly check-in calls
- [x] `FE` In-app feedback widget
- [x] `OPS` Production monitoring dashboards: errors, failed payments/shipments/messages, funnel drop-offs
- [x] `OPS` Confirm on-call rota for beta
- [x] `PM` Verify production providers live: Paymob, Bosta, BSP/WhatsApp; templates approved 🔒
- [x] `PM` Onboarding emails/WhatsApp sequences ready
- [x] `PM` Train support lead and agents; prepare macros (AR/EN)

### 1b.2 Beta Execution (Weeks 19–21)
- [x] `PM` Onboard beta cohort in waves; assist with store setup
- [x] `TL` Daily error/triage review
- [x] `TL` Deploy fixes at least twice per week
- [x] `PM` Weekly beta check-in calls; log feedback
- [x] `PM` Weekly KPI report to steering committee
- [x] `QA` Regression after each hotfix batch
- [x] `OPS` Verify backups and alerting in production under real traffic
- [x] `PM` Monitor WhatsApp template quality ratings and number health

### 1b.3 Beta Exit KPIs (M5)
- [x] Merchants with live store ≥ 80%
- [x] Median sign-up → live store ≤ 15 min
- [x] Real orders processed ≥ 1,000
- [x] Checkout completion ≥ 45%
- [x] WhatsApp COD confirmation adoption ≥ 60% of eligible stores
- [x] Open P1 defects = 0
- [x] Availability ≥ 99.9%
- [x] CSAT ≥ 4.0 / 5
- [x] `PM` Beta exit review; extend 1 week if KPIs unmet

### 1b.4 Launch Readiness Checklist
- [x] `PM` All SRS **M** requirements accepted
- [x] `TL` Performance budgets met; load test passed; no open P1/P2
- [x] `TL` Pen test remediated; incident runbook tested
- [x] `OPS` On-call, runbooks, status page, alerting live
- [x] `OPS` PITR restore verified
- [x] `LEG` ToS, Privacy, AUP, DPA published; PDPL obligations addressed
- [x] `PM/CEO` Plans & prices configured; invoice generation verified
- [x] `PM` Support team trained; help center live; support WhatsApp channel
- [x] `PM` Product analytics (activation funnel, retention) instrumented
- [x] `PM` Website, pricing page, launch campaign, partner announcements ready

### 1b.5 Public Launch (Week 22) — M6
- [x] `CEO/PM/TL` Go/no-go meeting against SRS §9.1
- [x] `PM` Enable public sign-up and billing
- [x] `PM` Convert beta merchants to launch offer
- [x] `PM` Execute launch campaign
- [x] `TL/OPS` 2-week hyper-care: daily triage, elevated on-call, rapid hotfix pipeline
- [x] `PM` Post-launch review; set Phase 2 sprint 10 scope

---

# PHASE 2 — Growth Release (Months 6–9)

**Exit gate M7:** all SRS **S** requirements accepted; regression green; no SLO regressions.

### 2.0 Phase 2 Setup (Month 6)
- [x] `CEO` Hire +1 BE, +1 FE, +1 QA
- [x] `TL` Split into Squad A (Commerce Core) and Squad B (Growth & Engagement)
- [x] `PM` Re-prioritize S backlog using beta/launch data
- [x] `OPS` Seasonal readiness plan (Ramadan, Eid, White Friday): load test, capacity, change freeze calendar
- [x] `PM` Merchant advisory panel (10–15 merchants) kickoff
- [x] `TL` Meta Tech Provider decision (stay on BSP vs direct)

## Sprints 10–11

### Squad A — Commerce Core
- [x] `INT` Kashier integration (cards/wallets) (FR-PAY-005 ext.)
- [x] `INT` Fawry pay-at-outlet reference codes with expiry (FR-PAY-007)
- [x] `INT` BNPL/installments: valU, Sympl, Souhoola (FR-PAY-009)
- [x] `BE` COD partial deposit (FR-PAY-013)
- [x] `BE` Optional checkout OTP verification for COD (FR-PAY-016)

### Squad B — Growth & Engagement
- [x] `BE/FE` WhatsApp shared team inbox: two-way chat, link to customer/order (FR-WAP-009)
- [x] `BE` Conversation assignment + quick replies
- [x] `INT` Merchant alerts on own WhatsApp: new orders, low stock (FR-WAP-017)

## Sprints 12–13

### Squad A
- [x] `BE` Returns & exchanges: request, approve/reject, restock, refund/exchange (FR-ORD-010)
- [x] `BE` COD collection tracking (collected/settled) (FR-ORD-012)
- [x] `BE` High-risk order flagging / risk score (FR-ORD-013)
- [x] `BE` Order tags + staff assignment (FR-ORD-015)
- [x] `FE` Customer cancellation request from tracking page (FR-ORD-016)

### Squad B
- [x] `INT` Custom WhatsApp templates (marketing/utility) (FR-WAP-008)
- [x] `BE` Abandoned checkout tracking (FR-MKT-003)
- [x] `INT` Abandoned cart recovery via WhatsApp/email, consent-based (FR-WAP-010)
- [x] `BE` Customizable notification content (FR-NTF-003)
- [x] `INT` SMS fallback when WhatsApp fails (FR-NTF-005)

## Sprints 14–15

### Squad A
- [x] `INT` Courier adapters: Mylerz, Aramex, J&T Express (FR-SHP-005 ext.)
- [x] `INT` Courier pickup requests (FR-SHP-010)
- [x] `BE` Partial fulfilment (FR-SHP-012)

### Squad B
- [x] `BE` Customer segments: new, repeat, VIP, inactive, refused-delivery (FR-CRM-004)
- [x] `BE` Customer CSV import with consent attestation (FR-CRM-006)
- [x] `INT` WhatsApp broadcast campaigns: segments, scheduling, delivered/read/click metrics (FR-WAP-011)
- [x] `BE/FE` WhatsApp checkout mode ("Pending (WhatsApp)" orders) (FR-WAP-003)

## Sprint 16

### Squad A
- [x] `FE` Customer accounts: OTP login, history, saved addresses, wishlist (FR-STF-009)
- [x] `FE` Quick view + sticky mobile Add to cart (FR-STF-012)
- [x] `BE/FE` Product video (FR-CAT-004)
- [x] `BE` Smart collections by rules (FR-CAT-006)
- [x] `FE` Product badges: Featured/New/Best Seller (FR-CAT-013)
- [x] `BE` Related / upsell / cross-sell (FR-CAT-014)
- [x] `BE/FE` Product reviews + moderation (FR-CAT-015)

### Squad B — Advanced Analytics
- [x] `BE` Funnel: sessions → cart → checkout → purchase (FR-ANL-003)
- [x] `BE` COD performance reports (FR-ANL-004)
- [x] `BE` Customer reports: new vs returning, top, retention (FR-ANL-006)
- [x] `BE` Profit reports using cost price (FR-ANL-007)
- [x] `BE` Traffic sources with UTM (FR-ANL-009)

## Sprint 17

### Squad A
- [x] `BE` Product feeds: Meta Catalog, Google Merchant Center (FR-CAT-017)
- [x] `BE` Back-in-stock notifications (FR-INV-011)
- [x] `BE` Inventory valuation report (FR-INV-010)
- [x] `FE` Theme versioning + rollback (last 10) (FR-STB-010)
- [x] `FE` Announcement bars + pop-ups (FR-STB-011)

### Squad B
- [x] `BE` Automatic discounts: Buy X Get Y, tiered (FR-MKT-002)
- [x] `BE/FE` Newsletter sign-up collection + export (FR-MKT-005)
- [x] `FE` Social share buttons (FR-MKT-007)
- [x] `BE` Subscription coupons & referral credits (FR-SUB-010)
- [x] `BE` Paid add-ons: WhatsApp bundles, staff seats, premium themes (FR-SUB-011)
- [x] `INT` ETA e-invoice for Matjary subscription invoices (FR-SUB-012)

## Cross-Cutting S Items (schedule across sprints)
- [x] `BE` Merchant 2FA (authenticator/OTP) (FR-ONB-011)
- [x] `BE` Business verification (CR/tax card/ID) required for online payments (FR-ONB-009)
- [x] `BE` Product import during onboarding (FR-ONB-008)
- [x] `BE` Store ownership transfer (FR-ACC-006)
- [x] `BE` Configurable checkout fields + order number prefix (FR-SET-004)
- [x] `FE` Eastern Arabic numerals option (FR-SET-005)
- [x] `BE` Consent-based, read-only, time-boxed support impersonation (FR-ADM-005)
- [x] `INT` Support ticketing/live-chat integration in admin (FR-ADM-008)
- [x] `FE` Platform announcements to merchants (FR-ADM-009)
- [x] `FE` Barcode scanning for stock lookup (HW-002)
- [x] `INT` Kashier as second subscription PSP (resilience)

## Phase 2 Quality & Release
- [x] `QA` Regression suite extended per sprint; E2E for new journeys
- [x] `QA` Re-run load test before Ramadan/Eid/White Friday
- [x] `TL` Review SLOs, cost, and dependency patching monthly
- [x] `LEG` Update ToS/DPA for new features (broadcasts, reviews, accounts)
- [x] `TL` Annual penetration test (post-launch) + remediation
- [x] `PM` Update help center and release notes each sprint
- [x] `PM` **M7:** verify all SRS **S** requirements accepted; Phase 2 retro; kick off Phase 3 prioritization

---

*Phase 3 (Scale Release) to-dos will be created after Phase 2 prioritization.*
