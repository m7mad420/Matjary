# Matjary — Master To-Do List (Phase 0, 1, 1b, 2)

Based on [Matjary_Implementation_Plan.md](./Matjary_Implementation_Plan.md) and [Matjary_SRS.md](./Matjary_SRS.md).

**How to use:** tick `[x]` when done. Tags: **Owner** = `PM` Product, `DES` Design, `TL` Tech Lead, `BE` Backend, `FE` Frontend, `INT` Integrations, `QA`, `OPS` DevOps, `LEG` Legal, `CEO`. Items end with SRS IDs where relevant. 🔒 = blocked by external approval.

## Progress Tracker

| Phase | Weeks | Done | Total | Status |
|---|---|---|---|---|
| Phase 0 — Foundation | 1–2 | 0 | 62 | ⬜ Not started |
| Phase 1 — MVP Build (Sprints 1–8) | 3–18 | 0 | 189 | ⬜ Not started |
| Phase 1b — Beta & Launch | 19–22 | 0 | 42 | ⬜ Not started |
| Phase 2 — Growth Release | Months 6–9 | 0 | 72 | ⬜ Not started |

---

# PHASE 0 — Foundation (Weeks 1–2)

**Exit gate M0:** stack approved, CI/CD green, dev + staging live, design system v0, long-lead applications submitted.

### 0.1 Decisions & Governance
- [ ] `CEO/TL` Review & approve Implementation Plan and tech stack (close OI-1)
- [ ] `PM` Confirm MVP providers: Paymob (PSP), Bosta (courier), WhatsApp BSP (OI-2, OI-5)
- [ ] `CEO` Confirm budget and team size (11 people) 
- [ ] `PM` Set sprint calendar (2-week sprints), ceremonies, and meeting invites
- [ ] `PM` Define Definition of Ready / Definition of Done in the tracker
- [ ] `PM` Create project tracker (Jira/Linear) with epics per SRS module
- [ ] `PM` Create backlog stories tagged with FR IDs (all **M** requirements first)
- [ ] `PM` Set up risk register and weekly status report template
- [ ] `PM` Schedule monthly steering committee

### 0.2 Hiring & Team
- [ ] `CEO` Finalize hiring: Tech Lead, 3 BE, 2 FE, 1 INT, 1 QA, 1 OPS, 1 DES, 1 PM
- [ ] `CEO` Contract Arabic copywriter / localization reviewer (part-time)
- [ ] `CEO` Engage legal counsel
- [ ] `TL` Onboard team: access (GitHub, cloud, Figma, tracker, Slack), repo walkthrough

### 0.3 Long-Lead Items (start Week 1) 🔒
- [ ] `CEO` L-1 Prepare company documents (commercial register, tax card)
- [ ] `PM` L-2 Start Meta Business verification
- [ ] `PM` L-2 Sign BSP contract for WhatsApp Cloud API / Embedded Signup
- [ ] `PM` L-3 Submit Meta Tech Provider application
- [ ] `PM` L-5 Apply for Paymob account; request sandbox now, production for Sprint 7
- [ ] `PM` L-6 Request Bosta API access + sandbox
- [ ] `OPS` L-7 Register SMS sender ID with Egyptian operators; select SMS aggregator + fallback
- [ ] `LEG` L-8 Commission PDPL assessment (hosting region, cross-border transfer, licensing)
- [ ] `OPS` L-9 Create cloud account, Cloudflare account; enable Cloudflare for SaaS
- [ ] `PM` Track all approvals in a shared long-lead tracker with weekly review

### 0.4 Architecture
- [ ] `TL` ADR-001 Tech stack
- [ ] `TL` ADR-002 Multi-tenancy (shared schema + `store_id` + Postgres RLS)
- [ ] `TL` ADR-003 Money handling (integer piasters) (DR-001)
- [ ] `TL` ADR-004 Events: transactional outbox + BullMQ
- [ ] `TL` ADR-005 Hosting region (with legal input)
- [ ] `TL` ADR-006 Order state machine approach
- [ ] `TL` Draft initial ERD from SRS §6
- [ ] `TL` STRIDE threat model: tenancy, checkout, payments, webhooks, admin
- [ ] `TL` Define module boundary rules (eslint-plugin-boundaries)

### 0.5 Repository & Tooling
- [ ] `TL` Create monorepo (pnpm + Turborepo) with `apps/`, `packages/`, `integrations/`, `infra/`, `e2e/`
- [ ] `TL` ESLint, Prettier, TS configs, commit hooks, Conventional Commits
- [ ] `TL` Branch protection, PR template (with FR ID field), CODEOWNERS (2 approvers for payments/billing/tenancy)
- [ ] `TL` Docker Compose for local dev (Postgres, Redis, Meilisearch, MinIO, mail catcher)
- [ ] `BE` Seed data scripts

### 0.6 Infrastructure & CI/CD
- [ ] `OPS` Terraform: VPC, ECS, Postgres, Redis, S3, Meilisearch, Secrets Manager/KMS for `dev`
- [ ] `OPS` Terraform for `staging`
- [ ] `OPS` Cloudflare zone `matjary.com`, wildcard DNS `*.matjary.com`
- [ ] `OPS` GitHub Actions: build, test, lint, type-check
- [ ] `OPS` Security scans: CodeQL/Semgrep, Dependabot/Snyk, secret scanning, container scan (NFR-SEC-014)
- [ ] `OPS` Auto-deploy to `dev` on merge; PR preview environments for frontends
- [ ] `OPS` Observability baseline: OpenTelemetry, Sentry, log aggregation, uptime checks
- [ ] `OPS` Cost monitoring dashboard and budget alerts

### 0.7 Engineering Skeletons
- [ ] `BE` NestJS app with `identity` + `tenancy` stubs, tenant-context middleware
- [ ] `BE` RLS policy template + migration tooling
- [ ] `BE` Outbox + BullMQ wiring, worker entrypoint
- [ ] `BE` OpenAPI generation + `api-client` package
- [ ] `BE` Health checks
- [ ] `BE` `eg-geo` package: 27 governorates + cities/areas (ar/en) (FR-PAY-002)
- [ ] `FE` Dashboard (Vite PWA) shell with i18n ar/en + RTL switching
- [ ] `FE` Storefront (Next.js) shell with hostname-based tenant resolution
- [ ] `FE` Admin console shell
- [ ] `FE` `ui`, `schemas`, `money`, `i18n` packages scaffolded

### 0.8 Design
- [ ] `DES` Brand basics (logo, colors, tone) 
- [ ] `DES` Design system v0: tokens, Arabic + Latin font pairing, core components (RTL/LTR)
- [ ] `DES` Dashboard information architecture (UI-004)
- [ ] `DES` Wireframes: Sprint 1 and Sprint 2 flows (mobile first)
- [ ] `DES` Start 5 theme concepts (L-12)

### 0.9 Gate
- [ ] `TL` Verify M0: CI green, dev & staging deployed, design system v0, long-lead applications submitted
- [ ] `PM` Phase 0 demo & go decision for Sprint 1

---

# PHASE 1 — MVP Build (Weeks 3–18)

## Sprint 1 (Weeks 3–4): Onboarding, Accounts, Tenancy & RBAC

### Core
- [ ] `BE` Sign-up: mobile + OTP (FR-ONB-001)
- [ ] `BE` Sign-up: email + password; Google sign-in (FR-ONB-001)
- [ ] `BE` Mobile OTP verification gating order acceptance (FR-ONB-002)
- [ ] `BE` Email verification link (FR-ONB-003)
- [ ] `BE` Password reset via email/OTP (FR-ONB-010)
- [ ] `BE` Argon2id hashing, session mgmt, expiry rules (NFR-SEC-001, 002)
- [ ] `FE` Sign-up / login screens (mobile-first, AR/EN)
- [ ] `BE` Setup wizard API: store name, category, subdomain, language, WhatsApp number (FR-ONB-004)
- [ ] `BE` Subdomain real-time validation + reserved words (FR-ONB-005)
- [ ] `BE` Store auto-provisioning: default theme, pages, COD enabled (FR-ONB-006)
- [ ] `FE` Setup wizard UI
- [ ] `FE` Onboarding checklist with progress (FR-ONB-007)
- [ ] `BE` Maintenance / password-protected storefront mode (FR-ONB-014)
- [ ] `BE` Store closure + 30-day deletion grace (FR-ONB-013)
- [ ] `BE` Staff invitations (email/mobile), plan-limit aware (FR-ACC-001)
- [ ] `BE` Predefined roles + custom roles with granular permissions (FR-ACC-002)
- [ ] `BE` Permission guards on sensitive actions (FR-ACC-003)
- [ ] `BE` Deactivate staff + revoke sessions instantly (FR-ACC-005)
- [ ] `FE` Staff & roles management UI
- [ ] `BE` Audit log foundation (FR-ACC-004, NFR-SEC-009) + UI for owner

### Integrations
- [ ] `INT` SMS/OTP adapter (primary + fallback) 🔒 sender ID
- [ ] `INT` Email adapter (SES) with SPF/DKIM/DMARC; base templates AR/EN (COM-004)
- [ ] `INT` OTP rate limits (5 attempts / 15 min) (NFR-SEC-008)

### QA & Design
- [ ] `QA` Test plan; Playwright setup (mobile viewport + RTL default)
- [ ] `QA` **Cross-tenant isolation suite** running on every PR (NFR-SEC-003)
- [ ] `DES` Designs for Sprint 3 (storefront) one sprint ahead
- [ ] `PM` Sprint 1 demo & retro

## Sprint 2 (Weeks 5–6): Catalog & Inventory

### Core
- [ ] `BE` Product CRUD with AR/EN fields (FR-CAT-001)
- [ ] `BE` Options + auto variant generation, per-variant price/SKU/stock/image (FR-CAT-002)
- [ ] `BE` Product duplication (FR-CAT-010)
- [ ] `BE` Categories (3 levels) + manual collections (FR-CAT-005)
- [ ] `BE` SEO fields, slugs, schema.org data (FR-CAT-007)
- [ ] `BE` Bulk actions: status, delete, category, price, tags (FR-CAT-008)
- [ ] `BE` CSV/Excel import & export: template, validation report, image URL import (FR-CAT-009, NFR-PERF-008)
- [ ] `FE` Product list, editor (autosave drafts UI-008), variants UI, category UI
- [ ] `FE` Import/export UI with progress
- [ ] `BE` Inventory tracking toggle, atomic decrement/restore, backorder flag (FR-INV-001–004)
- [ ] `BE` Manual adjustments with reasons (FR-INV-005)
- [ ] `BE` Immutable stock-movement history (FR-INV-006)
- [ ] `BE` Low-stock alerts (in-app/email) (FR-INV-007)
- [ ] `BE` Bulk stock update via CSV + inline edit (FR-INV-008)
- [ ] `BE` Reservation expiry job (30 min default) (FR-INV-012)
- [ ] `FE` Inventory screens

### Integrations
- [ ] `INT` Signed direct-to-S3 uploads; compression; WebP/AVIF; responsive sizes (FR-CAT-003)
- [ ] `INT` Malware scan + type/size validation; separate media domain (NFR-SEC-011)
- [ ] `INT` Meilisearch indexing with Arabic normalization

### QA
- [ ] `QA` Concurrency tests: no overselling under parallel orders
- [ ] `QA` Import tests with 5,000 rows
- [ ] `PM` Sprint 2 demo & retro

## Sprint 3 (Weeks 7–8): Storefront, Themes & Visual Editor

### Core
- [ ] `FE` Multi-tenant storefront by hostname; home, category, product, search, cart, static, 404 (FR-STF-001, 002)
- [ ] `FE` Language switcher; RTL/LTR
- [ ] `BE` Search API with typo tolerance + filters/sorting (FR-STF-003, 004)
- [ ] `FE` Product page: gallery/zoom, variants, Add to cart, Buy now (FR-STF-005)
- [ ] `FE` "Order via WhatsApp" button with prefilled message (FR-WAP-002, FR-STF-005)
- [ ] `FE` Floating WhatsApp button (FR-STF-006, FR-WAP-001)
- [ ] `FE` Guest cart persistence 30 days (FR-STF-007)
- [ ] `FE` SEO: sitemap, robots, canonical, OG/Twitter, hreflang (FR-STF-011)
- [ ] `FE` Trust badges + cookie consent banner (FR-STF-013, 014)
- [ ] `FE` Build 5 themes with section schema (FR-STB-001)
- [ ] `FE` Visual editor with live mobile/desktop preview, section add/reorder/configure (FR-STB-002)
- [ ] `FE` Branding: logo, favicon, colors, Arabic-capable fonts, buttons (FR-STB-003)
- [ ] `FE` Pages editor (rich text) (FR-STB-004)
- [ ] `BE` Legal page templates AR/EN (FR-STB-005)
- [ ] `FE` Navigation menus (2 levels) (FR-STB-006)

### Integrations / Ops
- [ ] `INT` Wildcard subdomain SSL (FR-STB-007)
- [ ] `OPS` Edge caching + purge on publish; stale-while-revalidate (NFR-AVL-007)

### QA
- [ ] `QA` Lighthouse CI budgets (LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms, page weight) (NFR-PERF-001, 002)
- [ ] `QA` RTL visual regression baseline
- [ ] `QA` **M1:** first internal store live end-to-end
- [ ] `PM` Sprint 3 demo & retro

## Sprint 4 (Weeks 9–10): Checkout, COD, Orders & Notifications

### Core
- [ ] `FE` Single-page mobile checkout; Egyptian phone validation (010/011/012/015) (FR-PAY-001, DR-004)
- [ ] `BE` Governorate/city selection from `eg-geo` (FR-PAY-002)
- [ ] `BE` Order summary: subtotal, discounts, shipping, COD fee, tax, total (FR-PAY-003)
- [ ] `BE` Guest checkout (FR-STF-008)
- [ ] `BE` COD: fee, min/max, governorate availability (FR-PAY-004)
- [ ] `BE` InstaPay/bank transfer: receipt upload + manual confirm (FR-PAY-008)
- [ ] `BE` Min order value; method toggles (FR-PAY-017)
- [ ] `BE` Anti-fraud: rate limit, CAPTCHA on suspicion, velocity rules, blocklist hook (FR-PAY-015)
- [ ] `BE` Order creation with store-scoped numbering (FR-ORD-001)
- [ ] `BE` Order state machine; payment & fulfilment statuses (FR-ORD-002)
- [ ] `BE` Immutable order timeline (FR-ORD-011)
- [ ] `FE` Order list: search, filters, bulk actions (FR-ORD-004)
- [ ] `FE` Order detail with WhatsApp quick-contact (FR-ORD-005)
- [ ] `BE` Order editing with recalculation + inventory adjust (FR-ORD-006)
- [ ] `BE` Manual orders with source (FR-ORD-007)
- [ ] `BE` Cancellation with reason + restock (FR-ORD-008)
- [ ] `FE` Printable invoice/packing slip A4 + 80 mm thermal, AR/EN (FR-ORD-009, HW-001)
- [ ] `BE` Order export CSV/Excel (FR-ORD-014)
- [ ] `FE` Customer tracking page (order no. + phone) (FR-STF-010)
- [ ] `BE` Notification center: in-app, web push (VAPID), email (FR-NTF-001, FR-ORD-003)
- [ ] `FE` Merchant notification preferences (FR-NTF-002)
- [ ] `BE` Customer notifications in checkout language (FR-NTF-004)
- [ ] `BE` Retry/backoff + final status (FR-NTF-006)
- [ ] `BE` Real-time new-order push ≤ 5 s (NFR-PERF-007)

### Integrations
- [ ] `INT` Custom domains via Cloudflare Custom Hostnames: DNS instructions, verification, auto SSL (FR-STB-008)
- [ ] `INT` Start Paymob sandbox integration 🔒

### QA
- [ ] `QA` E2E: COD checkout → order management
- [ ] `QA` Checkout speed: ≤ 60 s on mobile (NFR-USA-002); order placement p95 ≤ 2 s
- [ ] `QA` **M2:** first order end-to-end
- [ ] `PM` Sprint 4 demo & retro; submit WhatsApp templates (L-4 start)

## Sprint 5 (Weeks 11–12): Online Payments, Shipping & CRM

### Integrations
- [ ] `INT` Paymob: merchant connects own keys + credential validation (FR-PAY-010)
- [ ] `INT` Paymob: cards (Visa/MC/Meeza) with 3-D Secure (FR-PAY-005)
- [ ] `INT` Paymob: mobile wallets (FR-PAY-006)
- [ ] `INT` HMAC-verified, idempotent callbacks + status reconciliation (FR-PAY-012)
- [ ] `INT` Full & partial refunds (FR-PAY-014)
- [ ] `INT` Bosta: connect account (FR-SHP-006)
- [ ] `INT` Bosta: single + bulk shipment creation with COD amount (FR-SHP-005, 006)
- [ ] `INT` AWB storage + label printing single/bulk (FR-SHP-007)
- [ ] `INT` Bosta status webhooks → fulfilment status (FR-SHP-008)

### Core
- [ ] `BE` Shipping zones by governorate/city; flat rate (FR-SHP-001)
- [ ] `BE` Rules: free-over, weight-based, per-item surcharge (FR-SHP-002)
- [ ] `BE` Delivery estimates at checkout (FR-SHP-003)
- [ ] `BE` Self-delivery & store pickup (FR-SHP-004)
- [ ] `FE` Tracking events on customer page + shipped/out/delivered notifications (FR-SHP-009)
- [ ] `FE` Shipping settings UI + shipments UI
- [ ] `BE` Customer auto-create/dedupe by normalized phone (FR-CRM-001)
- [ ] `FE` Customer profile: stats, history, notes, tags, consent (FR-CRM-002)
- [ ] `FE` Customer search/filter/export (FR-CRM-003)
- [ ] `BE` Store blocklist for COD (FR-CRM-005)
- [ ] `BE` Data-subject requests: access/correction/deletion (FR-CRM-007, NFR-PRV-005)

### QA
- [ ] `QA` Contract tests vs Paymob/Bosta sandboxes
- [ ] `QA` Failure injection: provider down → queued/retried; COD still works (NFR-AVL-006)
- [ ] `PM` Sprint 5 demo & retro; start beta recruitment (L-11); book pen test (L-10)

## Sprint 6 (Weeks 13–14): WhatsApp Automation, Marketing, Settings & Analytics

### WhatsApp 🔒
- [ ] `INT` Embedded Signup to connect merchant WABA (FR-WAP-004)
- [ ] `INT` Display-name & phone registration status UI
- [ ] `INT` Template library AR/EN; submit for approval; show status (FR-WAP-007)
- [ ] `INT` Webhook ingest: statuses + replies (FR-WAP-012)
- [ ] `INT` Automated notifications: placed, confirmed, shipped, out for delivery, delivered, cancelled; per-event toggles (FR-WAP-005)
- [ ] `INT` COD confirmation with Confirm/Cancel buttons → auto status update (FR-WAP-006)
- [ ] `BE` Flag unconfirmed orders after timeout
- [ ] `BE` Opt-in at checkout; opt-out keywords (STOP/إيقاف) (FR-WAP-013)
- [ ] `BE` Message metering vs plan quota + usage/cost UI (FR-WAP-014)
- [ ] `PM` Decide WhatsApp cost model bundled vs pass-through (OI-6)

### Marketing, Settings, Analytics
- [ ] `BE` Discount codes: types, conditions, limits, dates (FR-MKT-001)
- [ ] `FE` Discount codes UI + checkout application
- [ ] `FE` Pixels: Meta (+CAPI), GA4, Google Ads, TikTok, Snapchat; standard events; consent-aware (FR-MKT-004)
- [ ] `FE` Store settings: profile, languages (FR-SET-001, 002)
- [ ] `BE` Tax settings: VAT inclusive/exclusive, 14%, tax number on invoices (FR-SET-003)
- [ ] `BE` Full store data export (FR-SET-007)
- [ ] `BE` Dashboard KPIs with period comparison (FR-ANL-001)
- [ ] `BE` Sales reports: day/product/category/payment/governorate (FR-ANL-002)
- [ ] `BE` Top products + inventory reports (FR-ANL-005)
- [ ] `BE` Report CSV export in Africa/Cairo time (FR-ANL-008)
- [ ] `FE` Analytics UI

### QA
- [ ] `QA` WhatsApp flow E2E with mock + sandbox
- [ ] `QA` **M3:** commerce complete in staging
- [ ] `PM` Sprint 6 demo & retro; start help-center content (needs Sprint 6 per plan)

## Sprint 7 (Weeks 15–16): Subscriptions, Billing & Admin Console

### Billing
- [ ] `BE` Plans: cycles, features, limits, admin-configurable (FR-SUB-002, FR-ADM-003)
- [ ] `BE` Entitlements service + upgrade prompts (FR-SUB-008)
- [ ] `BE` 14-day trial without card (FR-SUB-001)
- [ ] `BE` Upgrades (prorated) / downgrades (end of cycle) (FR-SUB-007)
- [ ] `BE` Grace period (7 days) + storefront suspension (FR-SUB-006)
- [ ] `BE` Renewal reminders 7/3/1 days via email/WhatsApp/in-app (FR-SUB-005)
- [ ] `INT` Subscription payments via Matjary Paymob account: cards (recurring token), wallets, Fawry ref (FR-SUB-003, 004) 🔒
- [ ] `BE` VAT-compliant PDF invoices (FR-SUB-009)
- [ ] `PM/CEO` Finalize pricing and plan limits (OI-4)
- [ ] `FE` Plan & Billing UI

### Admin Console
- [ ] `FE` Tenant list + filters (FR-ADM-001)
- [ ] `FE` Tenant detail; suspend/reactivate; extend trial; change plan; credits — with reason + audit (FR-ADM-002)
- [ ] `FE` Platform metrics: MRR, churn, GMV, orders, WhatsApp usage (FR-ADM-004)
- [ ] `FE` Moderation & takedown (FR-ADM-006)
- [ ] `FE` Global config: themes, templates, geo data, integration configs (FR-ADM-007)
- [ ] `FE` Subscription payments, failed payments, refunds (FR-ADM-011)
- [ ] `OPS` Admin SSO/2FA, IP allow-list, admin RBAC (FR-ADM-010)
- [ ] `INT` Adapter registry + encrypted credential vault (KMS envelope) (FR-INT-001, NFR-SEC-007)
- [ ] `PM` Sprint 7 demo & retro

## Sprint 8 (Weeks 17–18): Hardening & Launch Prep

### Performance & Reliability
- [ ] `QA` k6 load test at 5× expected peak (NFR-SCAL-003)
- [ ] `BE/FE` Storefront CWV tuning; query optimization; cache tuning
- [ ] `OPS` Production environment via Terraform
- [ ] `OPS` Backups with PITR (RPO ≤ 15 min); **restore drill** (NFR-AVL-004, 005)
- [ ] `OPS` Alerts, SLO burn-rate dashboards, on-call rota, runbooks, public status page

### Security
- [ ] `TL` External pen test executed (L-10)
- [ ] `BE` Remediate all critical/high findings
- [ ] `TL` Secrets audit; WAF rules; DAST on staging
- [ ] `TL` Incident response + breach-notification runbook; responsible disclosure page (NFR-SEC-013, NFR-PRV-007)

### UX, Localization, Accessibility
- [ ] `DES` Moderated usability test with ≥ 10 merchants; ≥ 80% launch within 15 min (NFR-USA-001)
- [ ] `FE` Fix top usability issues
- [ ] `FE` Native copywriter review of all Arabic copy (NFR-USA-004)
- [ ] `QA` RTL visual QA across all screens
- [ ] `QA` WCAG 2.1 AA audit (axe + manual) (NFR-ACC-001)
- [ ] `QA` Real low-end Android + BrowserStack testing

### Legal & Content
- [ ] `LEG` Finalize ToS, Privacy Policy, AUP, DPA (NFR-LEG-001)
- [ ] `LEG` Consumer-protection review of storefront templates (NFR-LEG-002)
- [ ] `LEG` PDPL registration/licensing as advised
- [ ] `PM` Help center (Arabic first) with core articles + short videos; in-app tooltips

### Gate
- [ ] `QA` Full regression + bug bash
- [ ] `TL` **Code freeze**
- [ ] `PM` **M4:** verify all SRS **M** requirements accepted; tenant isolation suite green; PERF/SEC NFR targets met
- [ ] `PM` Sprint 8 demo & retro

---

# PHASE 1b — Closed Beta & Public Launch (Weeks 19–22)

**Exit gate M5 / M6:** beta KPIs met, no open P1, SRS §9.1 Definition of Done satisfied.

### 1b.1 Beta Preparation (Week 18–19)
- [ ] `PM` Finalize 30–50 beta merchants (fashion, cosmetics, home, handmade, food; ≥ 5 governorates)
- [ ] `PM` Beta offer: free during beta + discounted first year; sign beta terms
- [ ] `PM` Create beta WhatsApp support group; schedule weekly check-in calls
- [ ] `FE` In-app feedback widget
- [ ] `OPS` Production monitoring dashboards: errors, failed payments/shipments/messages, funnel drop-offs
- [ ] `OPS` Confirm on-call rota for beta
- [ ] `PM` Verify production providers live: Paymob, Bosta, BSP/WhatsApp; templates approved 🔒
- [ ] `PM` Onboarding emails/WhatsApp sequences ready
- [ ] `PM` Train support lead and agents; prepare macros (AR/EN)

### 1b.2 Beta Execution (Weeks 19–21)
- [ ] `PM` Onboard beta cohort in waves; assist with store setup
- [ ] `TL` Daily error/triage review
- [ ] `TL` Deploy fixes at least twice per week
- [ ] `PM` Weekly beta check-in calls; log feedback
- [ ] `PM` Weekly KPI report to steering committee
- [ ] `QA` Regression after each hotfix batch
- [ ] `OPS` Verify backups and alerting in production under real traffic
- [ ] `PM` Monitor WhatsApp template quality ratings and number health

### 1b.3 Beta Exit KPIs (M5)
- [ ] Merchants with live store ≥ 80%
- [ ] Median sign-up → live store ≤ 15 min
- [ ] Real orders processed ≥ 1,000
- [ ] Checkout completion ≥ 45%
- [ ] WhatsApp COD confirmation adoption ≥ 60% of eligible stores
- [ ] Open P1 defects = 0
- [ ] Availability ≥ 99.9%
- [ ] CSAT ≥ 4.0 / 5
- [ ] `PM` Beta exit review; extend 1 week if KPIs unmet

### 1b.4 Launch Readiness Checklist
- [ ] `PM` All SRS **M** requirements accepted
- [ ] `TL` Performance budgets met; load test passed; no open P1/P2
- [ ] `TL` Pen test remediated; incident runbook tested
- [ ] `OPS` On-call, runbooks, status page, alerting live
- [ ] `OPS` PITR restore verified
- [ ] `LEG` ToS, Privacy, AUP, DPA published; PDPL obligations addressed
- [ ] `PM/CEO` Plans & prices configured; invoice generation verified
- [ ] `PM` Support team trained; help center live; support WhatsApp channel
- [ ] `PM` Product analytics (activation funnel, retention) instrumented
- [ ] `PM` Website, pricing page, launch campaign, partner announcements ready

### 1b.5 Public Launch (Week 22) — M6
- [ ] `CEO/PM/TL` Go/no-go meeting against SRS §9.1
- [ ] `PM` Enable public sign-up and billing
- [ ] `PM` Convert beta merchants to launch offer
- [ ] `PM` Execute launch campaign
- [ ] `TL/OPS` 2-week hyper-care: daily triage, elevated on-call, rapid hotfix pipeline
- [ ] `PM` Post-launch review; set Phase 2 sprint 10 scope

---

# PHASE 2 — Growth Release (Months 6–9)

**Exit gate M7:** all SRS **S** requirements accepted; regression green; no SLO regressions.

### 2.0 Phase 2 Setup (Month 6)
- [ ] `CEO` Hire +1 BE, +1 FE, +1 QA
- [ ] `TL` Split into Squad A (Commerce Core) and Squad B (Growth & Engagement)
- [ ] `PM` Re-prioritize S backlog using beta/launch data
- [ ] `OPS` Seasonal readiness plan (Ramadan, Eid, White Friday): load test, capacity, change freeze calendar
- [ ] `PM` Merchant advisory panel (10–15 merchants) kickoff
- [ ] `TL` Meta Tech Provider decision (stay on BSP vs direct)

## Sprints 10–11

### Squad A — Commerce Core
- [ ] `INT` Kashier integration (cards/wallets) (FR-PAY-005 ext.)
- [ ] `INT` Fawry pay-at-outlet reference codes with expiry (FR-PAY-007)
- [ ] `INT` BNPL/installments: valU, Sympl, Souhoola (FR-PAY-009)
- [ ] `BE` COD partial deposit (FR-PAY-013)
- [ ] `BE` Optional checkout OTP verification for COD (FR-PAY-016)

### Squad B — Growth & Engagement
- [ ] `BE/FE` WhatsApp shared team inbox: two-way chat, link to customer/order (FR-WAP-009)
- [ ] `BE` Conversation assignment + quick replies
- [ ] `INT` Merchant alerts on own WhatsApp: new orders, low stock (FR-WAP-017)

## Sprints 12–13

### Squad A
- [ ] `BE` Returns & exchanges: request, approve/reject, restock, refund/exchange (FR-ORD-010)
- [ ] `BE` COD collection tracking (collected/settled) (FR-ORD-012)
- [ ] `BE` High-risk order flagging / risk score (FR-ORD-013)
- [ ] `BE` Order tags + staff assignment (FR-ORD-015)
- [ ] `FE` Customer cancellation request from tracking page (FR-ORD-016)

### Squad B
- [ ] `INT` Custom WhatsApp templates (marketing/utility) (FR-WAP-008)
- [ ] `BE` Abandoned checkout tracking (FR-MKT-003)
- [ ] `INT` Abandoned cart recovery via WhatsApp/email, consent-based (FR-WAP-010)
- [ ] `BE` Customizable notification content (FR-NTF-003)
- [ ] `INT` SMS fallback when WhatsApp fails (FR-NTF-005)

## Sprints 14–15

### Squad A
- [ ] `INT` Courier adapters: Mylerz, Aramex, J&T Express (FR-SHP-005 ext.)
- [ ] `INT` Courier pickup requests (FR-SHP-010)
- [ ] `BE` Partial fulfilment (FR-SHP-012)

### Squad B
- [ ] `BE` Customer segments: new, repeat, VIP, inactive, refused-delivery (FR-CRM-004)
- [ ] `BE` Customer CSV import with consent attestation (FR-CRM-006)
- [ ] `INT` WhatsApp broadcast campaigns: segments, scheduling, delivered/read/click metrics (FR-WAP-011)
- [ ] `BE/FE` WhatsApp checkout mode ("Pending (WhatsApp)" orders) (FR-WAP-003)

## Sprint 16

### Squad A
- [ ] `FE` Customer accounts: OTP login, history, saved addresses, wishlist (FR-STF-009)
- [ ] `FE` Quick view + sticky mobile Add to cart (FR-STF-012)
- [ ] `BE/FE` Product video (FR-CAT-004)
- [ ] `BE` Smart collections by rules (FR-CAT-006)
- [ ] `FE` Product badges: Featured/New/Best Seller (FR-CAT-013)
- [ ] `BE` Related / upsell / cross-sell (FR-CAT-014)
- [ ] `BE/FE` Product reviews + moderation (FR-CAT-015)

### Squad B — Advanced Analytics
- [ ] `BE` Funnel: sessions → cart → checkout → purchase (FR-ANL-003)
- [ ] `BE` COD performance reports (FR-ANL-004)
- [ ] `BE` Customer reports: new vs returning, top, retention (FR-ANL-006)
- [ ] `BE` Profit reports using cost price (FR-ANL-007)
- [ ] `BE` Traffic sources with UTM (FR-ANL-009)

## Sprint 17

### Squad A
- [ ] `BE` Product feeds: Meta Catalog, Google Merchant Center (FR-CAT-017)
- [ ] `BE` Back-in-stock notifications (FR-INV-011)
- [ ] `BE` Inventory valuation report (FR-INV-010)
- [ ] `FE` Theme versioning + rollback (last 10) (FR-STB-010)
- [ ] `FE` Announcement bars + pop-ups (FR-STB-011)

### Squad B
- [ ] `BE` Automatic discounts: Buy X Get Y, tiered (FR-MKT-002)
- [ ] `BE/FE` Newsletter sign-up collection + export (FR-MKT-005)
- [ ] `FE` Social share buttons (FR-MKT-007)
- [ ] `BE` Subscription coupons & referral credits (FR-SUB-010)
- [ ] `BE` Paid add-ons: WhatsApp bundles, staff seats, premium themes (FR-SUB-011)
- [ ] `INT` ETA e-invoice for Matjary subscription invoices (FR-SUB-012)

## Cross-Cutting S Items (schedule across sprints)
- [ ] `BE` Merchant 2FA (authenticator/OTP) (FR-ONB-011)
- [ ] `BE` Business verification (CR/tax card/ID) required for online payments (FR-ONB-009)
- [ ] `BE` Product import during onboarding (FR-ONB-008)
- [ ] `BE` Store ownership transfer (FR-ACC-006)
- [ ] `BE` Configurable checkout fields + order number prefix (FR-SET-004)
- [ ] `FE` Eastern Arabic numerals option (FR-SET-005)
- [ ] `BE` Consent-based, read-only, time-boxed support impersonation (FR-ADM-005)
- [ ] `INT` Support ticketing/live-chat integration in admin (FR-ADM-008)
- [ ] `FE` Platform announcements to merchants (FR-ADM-009)
- [ ] `FE` Barcode scanning for stock lookup (HW-002)
- [ ] `INT` Kashier as second subscription PSP (resilience)

## Phase 2 Quality & Release
- [ ] `QA` Regression suite extended per sprint; E2E for new journeys
- [ ] `QA` Re-run load test before Ramadan/Eid/White Friday
- [ ] `TL` Review SLOs, cost, and dependency patching monthly
- [ ] `LEG` Update ToS/DPA for new features (broadcasts, reviews, accounts)
- [ ] `TL` Annual penetration test (post-launch) + remediation
- [ ] `PM` Update help center and release notes each sprint
- [ ] `PM` **M7:** verify all SRS **S** requirements accepted; Phase 2 retro; kick off Phase 3 prioritization

---

*Phase 3 (Scale Release) to-dos will be created after Phase 2 prioritization.*
