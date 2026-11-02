# Implementation Plan

## Matjary — All-in-One E-Commerce SaaS for Small Businesses in Egypt

| Field | Value |
|---|---|
| **Document** | Implementation Plan |
| **Based on** | [Matjary_SRS.md](./Matjary_SRS.md) v1.0 (31 Oct 2026) |
| **Version** | 1.0 (Draft for review) |
| **Date** | 31 October 2026 |
| **Planning horizon** | 12 months (MVP launch + 2 major releases) |

---

## Table of Contents

1. [Purpose & Approach](#1-purpose--approach)
2. [Planning Assumptions](#2-planning-assumptions)
3. [Technical Architecture & Stack](#3-technical-architecture--stack)
4. [Repository & Code Organization](#4-repository--code-organization)
5. [Team Structure](#5-team-structure)
6. [Timeline Overview & Milestones](#6-timeline-overview--milestones)
7. [Phase 0 — Foundation](#7-phase-0--foundation-weeks-1-2)
8. [Phase 1 — MVP Build](#8-phase-1--mvp-build-weeks-3-18)
9. [Phase 1b — Beta & Launch](#9-phase-1b--beta--launch-weeks-19-22)
10. [Phase 2 — Growth Release](#10-phase-2--growth-release-months-6-9)
11. [Phase 3 — Scale Release](#11-phase-3--scale-release-months-10-12)
12. [Long-Lead Items & External Dependencies](#12-long-lead-items--external-dependencies)
13. [Quality Assurance & Testing Strategy](#13-quality-assurance--testing-strategy)
14. [DevOps, Environments & Release Management](#14-devops-environments--release-management)
15. [Security & Compliance Workplan](#15-security--compliance-workplan)
16. [Launch Readiness & Operations](#16-launch-readiness--operations)
17. [Project Governance](#17-project-governance)
18. [Plan Risks & Mitigations](#18-plan-risks--mitigations)
19. [Immediate Next Steps](#19-immediate-next-steps)
20. [Appendix — SRS Requirement Coverage Map](#20-appendix--srs-requirement-coverage-map)

---

## 1. Purpose & Approach

This plan describes **how** Matjary will be built, tested, and launched to satisfy the SRS. It defines the architecture, team, phased schedule, sprint-level scope mapped to SRS requirement IDs, quality gates, and launch activities.

**Guiding principles**

| # | Principle | What it means in practice |
|---|---|---|
| 1 | **MVP first, all "Must" requirements only** | Release 1 contains exactly the SRS **M** requirements; **S** → Release 2; **C** → Release 3. |
| 2 | **Modular monolith** | One deployable backend with strict domain modules; extract services only when scale demands it. Faster delivery, simpler operations. |
| 3 | **Mobile-first & Arabic-first** | Every feature is designed and tested on a 360 px RTL screen before desktop/LTR. |
| 4 | **Integrations behind adapters** | Payments, couriers, WhatsApp, SMS, and email use provider-agnostic interfaces (SRS CON-9, FR-INT-001). |
| 5 | **Start long-lead items on day 1** | Meta, PSP, courier, SMS sender ID, and legal approvals run in parallel with engineering. |
| 6 | **Vertical slices** | Each sprint delivers end-to-end usable functionality (DB → API → UI → tests), demoable to stakeholders. |
| 7 | **Quality built in** | Tenant-isolation tests, CI security scans, and performance budgets are enforced from Sprint 0. |

**Delivery methodology:** Scrum with **2-week sprints**, a shared product backlog derived from SRS requirement IDs, and a demo at the end of each sprint.

---

## 2. Planning Assumptions

| ID | Assumption | Impact if wrong |
|---|---|---|
| PA-1 | A dedicated team of ~11 people (see [Section 5](#5-team-structure)) is available from Week 1. | Smaller team → MVP shifts by ~1 month per missing engineer. |
| PA-2 | The recommended tech stack in [Section 3](#3-technical-architecture--stack) is approved in Week 1 (resolves SRS OI-1). | Stack changes after Sprint 1 cause rework. |
| PA-3 | Paymob is the MVP payment gateway and Bosta the MVP courier (resolves SRS OI-5). | Swapping providers costs ~1 sprint per integration. |
| PA-4 | Matjary partners with a WhatsApp BSP for MVP, while applying to be a Meta Tech Provider in parallel (resolves SRS OI-2). | Direct Tech Provider approval can take weeks; BSP de-risks the timeline. |
| PA-5 | Merchants connect **their own** PSP and courier accounts (SRS A-3). No payment facilitation in year one. | Payment facilitation requires Central Bank of Egypt licensing — a separate program. |
| PA-6 | UI/UX design for each sprint is completed **one sprint ahead** of development. | Design lag blocks frontend work. |
| PA-7 | Indicative pricing from SRS Section 8 is used for build; final pricing is configurable by admins (FR-ADM-003). | No code impact; business decision only. |

> [!IMPORTANT]
> The SRS roadmap targeted the MVP in **Months 0–4**. This plan delivers **MVP feature-complete by end of Month 4 (Week 18)**, followed by a **3-week closed beta** and **public launch in Week 22 (Month 5)**. The beta is strongly recommended to validate COD flows, WhatsApp templates, and courier integrations with real merchants before public launch.

---

## 3. Technical Architecture & Stack

### 3.1 Recommended Technology Stack

| Layer | Technology | Rationale |
|---|---|---|
| **Language** | TypeScript (end-to-end) | One language across frontend/backend; shared types and validation schemas. |
| **Backend API** | Node.js 22 LTS + **NestJS** (modular monolith) | Strong module boundaries, DI, guards for RBAC, mature ecosystem. |
| **API style** | REST (OpenAPI-documented) + WebSocket/SSE for real-time | Simple to consume; OpenAPI enables generated typed clients and future public API (FR-INT-003). |
| **Validation** | Zod (shared package) | Same schemas on client and server. |
| **ORM / migrations** | Prisma or Drizzle ORM | Typed queries, versioned migrations (NFR-MNT-005). |
| **Primary database** | **PostgreSQL 16** (managed) with **Row-Level Security** | Relational integrity for orders/payments; RLS enforces tenant isolation (NFR-SEC-003). |
| **Cache / locks / rate limits** | **Redis** (managed) | Sessions, rate limiting, inventory locks, caching. |
| **Background jobs** | **BullMQ** on Redis + **transactional outbox** pattern | Reliable async processing for notifications, webhooks, courier calls, imports. |
| **Search** | **Meilisearch** (or Typesense) | Fast typo-tolerant search with Arabic support (FR-STF-003, NFR-PERF-006). |
| **Storefront** | **Next.js** (App Router) — multi-tenant by hostname, SSR/ISR | SEO (FR-STF-011), Core Web Vitals (NFR-PERF-001), edge caching. |
| **Merchant dashboard** | **React + Vite** SPA as **PWA**, TanStack Query, React Hook Form | Fast, installable, offline-tolerant, web push (FR-NTF-001). |
| **Admin console** | React + Vite (separate app, same UI kit) | Isolated deployment and access controls (FR-ADM-010). |
| **UI kit** | Tailwind CSS (logical properties for RTL) + shadcn/ui (Radix) | Accessible primitives (NFR-ACC-001), RTL via `dir` + logical CSS. |
| **i18n** | i18next / next-intl, ICU message format | Externalized strings (NFR-L10N-001), plurals, Arabic numerals (FR-SET-005). |
| **Object storage** | S3-compatible (AWS S3 or Cloudflare R2) | Product images, exports, labels. |
| **Image pipeline** | imgproxy or Cloudflare Images | On-the-fly resize, WebP/AVIF (FR-CAT-003, NFR-PERF-002). |
| **CDN, DNS, WAF, custom domains** | **Cloudflare** (incl. *Cloudflare for SaaS – Custom Hostnames*) | Automated SSL for merchant custom domains (FR-STB-007/008), WAF, bot protection, edge cache. |
| **Cloud hosting** | AWS (region decided with legal per PDPL — candidates: `me-central-1` UAE, `me-south-1` Bahrain, `eu-central-1` Frankfurt) | Managed Postgres/Redis, containers, KMS. |
| **Compute** | Containers on **AWS ECS Fargate** (migrate to EKS if needed) | Low ops overhead; auto-scaling (NFR-SCAL-003). |
| **IaC** | Terraform | Reproducible environments. |
| **CI/CD** | GitHub Actions | Tests, lint, SAST/SCA, image build, deploy. |
| **Observability** | OpenTelemetry → Grafana Cloud (or Datadog) + **Sentry** | Logs, metrics, traces, alerts (NFR-MNT-006). |
| **Secrets** | AWS KMS + Secrets Manager; envelope encryption for merchant integration keys | NFR-SEC-007. |
| **Email** | Amazon SES (or Postmark) | Transactional email with SPF/DKIM/DMARC (COM-004). |
| **SMS/OTP** | Local Egyptian SMS aggregator (primary) + global provider (fallback) | Delivery reliability, registered sender ID. |
| **WhatsApp** | Meta WhatsApp Cloud API (via BSP initially, Embedded Signup) | Official API only (CON-5). |
| **Feature flags** | Unleash (self-hosted) or plan-driven flags in DB | Plan gating and gradual rollout (NFR-MNT-004). |

> [!NOTE]
> These are recommendations to close SRS open issue **OI-1**. Equivalent alternatives (e.g., Laravel/PHP, Django, or Go backends; GCP or Azure hosting) are viable; the phase plan and sprint scope remain valid regardless of stack.

### 3.2 High-Level Architecture

```mermaid
flowchart TB
    subgraph Clients
        SF["Storefront - Next.js<br/>store.matjary.com / custom domains"]
        DB_UI["Merchant Dashboard - React PWA<br/>app.matjary.com"]
        ADM_UI["Admin Console - React<br/>admin.matjary.com"]
    end

    CF["Cloudflare<br/>CDN, WAF, Custom Hostnames, SSL"]

    subgraph AWS["Cloud (AWS)"]
        ALB["Load Balancer"]
        API["Core API - NestJS Modular Monolith"]
        WRK["Workers - BullMQ<br/>notifications, webhooks, imports, couriers"]
        WH["Webhook Ingest<br/>PSP, courier, WhatsApp"]
        PG[("PostgreSQL + RLS")]
        RD[("Redis")]
        MS[("Meilisearch")]
        S3[("Object Storage")]
    end

    subgraph Ext["External Providers"]
        PSP["Paymob / Kashier / Fawry"]
        COUR["Bosta / Mylerz / Aramex / J&T"]
        WA["WhatsApp Cloud API"]
        SMS["SMS Gateway"]
        MAIL["Email (SES)"]
    end

    SF --> CF
    DB_UI --> CF
    ADM_UI --> CF
    CF --> ALB
    ALB --> API
    ALB --> WH
    API --> PG
    API --> RD
    API --> MS
    API --> S3
    API -- outbox events --> RD
    RD --> WRK
    WH --> RD
    WRK --> PG
    WRK --> PSP
    WRK --> COUR
    WRK --> WA
    WRK --> SMS
    WRK --> MAIL
    PSP -- callbacks --> WH
    COUR -- status updates --> WH
    WA -- messages & statuses --> WH
```

### 3.3 Backend Domain Modules

| Module | Responsibilities | SRS Sections |
|---|---|---|
| `identity` | Users, auth, OTP, sessions, 2FA | 3.1, 3.14 |
| `tenancy` | Stores, members, roles/permissions, tenant context, audit log | 3.1, 3.14 |
| `billing` | Plans, subscriptions, limits, invoices, dunning | 3.2 |
| `storefront-builder` | Themes, sections config, pages, menus, domains | 3.3 |
| `catalog` | Products, variants, media, categories, collections, SEO | 3.4 |
| `inventory` | Stock levels, reservations, movements, alerts | 3.5 |
| `checkout` | Cart, pricing engine, discounts application, order placement | 3.6, 3.7 |
| `payments` | Payment methods, PSP adapters, callbacks, refunds | 3.7 |
| `orders` | Order lifecycle state machine, edits, cancellations, returns, invoices | 3.8 |
| `shipping` | Zones, rates, courier adapters, shipments, tracking | 3.9 |
| `messaging` | WhatsApp, SMS, email, push; templates; consent; metering | 3.10, 3.15 |
| `customers` | Customer profiles, dedup, blocklist, segments, DSR requests | 3.11 |
| `marketing` | Discount codes, automatic discounts, pixels config, abandoned carts | 3.12 |
| `analytics` | Event ingestion, aggregates, reports, exports | 3.13 |
| `admin` | Platform admin operations, moderation, platform metrics | 3.17 |
| `integrations` | Adapter registry, encrypted credentials, outgoing webhooks | 3.18 |

**Module rules:** modules communicate via public service interfaces or domain events only; no cross-module table access; enforced with lint rules (e.g., `eslint-plugin-boundaries`).

### 3.4 Key Design Decisions

| Topic | Decision |
|---|---|
| **Multi-tenancy** | Shared database, shared schema; every tenant table has `store_id`. A request-scoped tenant context sets `SET LOCAL app.store_id` per transaction; Postgres RLS policies enforce isolation as a second line of defense behind application scoping. |
| **Tenant resolution** | Storefront: hostname → store lookup (cached in Redis/edge). Dashboard: authenticated user + selected `store_id` validated against membership. |
| **Money** | Integer piasters (`BIGINT`) everywhere (SRS DR-001); a shared `Money` utility for arithmetic and formatting. |
| **Order state machine** | Explicit state machine (e.g., XState or a table-driven transition map) implementing SRS §7.3; every transition writes an `order_event`. |
| **Inventory concurrency** | Atomic conditional updates (`UPDATE ... SET stock = stock - :q WHERE stock >= :q`) within the order transaction; reservation expiry via delayed jobs (FR-INV-012). |
| **Reliable side effects** | Transactional outbox → BullMQ workers with retries, exponential backoff, dead-letter queues, and idempotency keys (FR-NTF-006, COM-003). |
| **Webhook ingest** | Lightweight endpoint verifies signature, stores raw payload, enqueues, returns 200 fast; processing is idempotent by provider event ID. |
| **Storefront rendering** | ISR/SSR with cache tags per store/product; purge on product/theme publish; stale-while-revalidate for resilience (NFR-AVL-007). |
| **Themes** | Themes are React component packs driven by a JSON section schema; the visual editor edits JSON; publish creates a versioned snapshot (FR-STB-010). |
| **Plan limits & features** | Central `entitlements` service reading plan config; checked by API guards and exposed to UIs for upgrade prompts (FR-SUB-008). |
| **Arabic search** | Normalization pipeline (alef/hamza, taa marbuta, diacritics, tatweel) applied at index and query time (FR-STF-003). |
| **Analytics** | Storefront events captured to an events table/stream; nightly + near-real-time aggregates into reporting tables; ClickHouse considered for Phase 3 scale. |

---

## 4. Repository & Code Organization

Monorepo managed with **pnpm workspaces + Turborepo**:

```text
matjary/
├── apps/
│   ├── api/                 # NestJS modular monolith (HTTP API + webhook ingest)
│   ├── worker/              # BullMQ workers (same codebase, different entrypoint)
│   ├── storefront/          # Next.js multi-tenant storefront
│   ├── dashboard/           # React + Vite merchant PWA
│   └── admin/               # React + Vite platform admin console
├── packages/
│   ├── ui/                  # Shared design system (RTL-ready components)
│   ├── themes/              # Storefront theme packs + section schemas
│   ├── schemas/             # Zod schemas & shared types
│   ├── api-client/          # Generated OpenAPI client
│   ├── i18n/                # Translation resources (ar, en)
│   ├── money/               # Money & formatting utilities
│   ├── eg-geo/              # Egyptian governorates/cities dataset (ar/en)
│   └── config/              # ESLint, TS, Tailwind presets
├── integrations/
│   ├── payments/            # paymob/, kashier/, fawry/, manual-instapay/
│   ├── couriers/            # bosta/, mylerz/, aramex/, jt/
│   ├── messaging/           # whatsapp-cloud/, sms-*/, email-ses/
│   └── contracts/           # Adapter interfaces + contract tests
├── infra/
│   ├── terraform/           # Environments: dev, staging, prod
│   └── docker/
├── e2e/                     # Playwright end-to-end tests
└── docs/                    # SRS, implementation plan, ADRs, runbooks
```

**Conventions**

- Trunk-based development with short-lived feature branches and mandatory PR review (≥ 1 approver; 2 for `payments`, `billing`, `tenancy`).
- Conventional Commits; automated changelog.
- Architecture Decision Records (ADRs) in `docs/adr/` for every significant decision.
- Every PR references SRS requirement IDs (e.g., `FR-ORD-006`) for traceability.

---

## 5. Team Structure

### 5.1 Core Team (MVP)

| Role | Count | Key Responsibilities |
|---|---|---|
| Product Manager / Product Owner | 1 | Backlog, priorities, acceptance, stakeholder alignment, partner coordination |
| Product Designer (UI/UX, Arabic-first) | 1 | Design system, flows, prototypes, usability testing |
| Tech Lead / Architect | 1 | Architecture, code quality, security design, hands-on in core modules |
| Backend Engineers | 3 | Domain modules, APIs, data model, workers |
| Frontend Engineers | 2 | Dashboard PWA, storefront, themes, visual editor |
| Integrations Engineer (full-stack) | 1 | Paymob, Bosta, WhatsApp, SMS, email, Cloudflare |
| QA Engineer (manual + automation) | 1 | Test plans, Playwright E2E, regression, UAT coordination |
| DevOps / SRE | 1 | IaC, CI/CD, observability, security tooling, on-call setup |
| **Total** | **11** | |

### 5.2 Supporting Roles (part-time / contracted)

| Role | When |
|---|---|
| Arabic copywriter / localization reviewer | From Sprint 1, ~2 days/week |
| Legal counsel (PDPL, consumer protection, ToS/DPA) | Phase 0 and pre-launch |
| Penetration testing firm | Sprint 8 (Week 17–18) |
| Customer support lead | From Beta (Week 19) |
| Content creator (help center, videos) | From Sprint 6 |
| Growth / marketing lead | From Sprint 6 (launch preparation) |

### 5.3 Scaling for Phase 2–3

Add **1 backend**, **1 frontend**, and **1 QA** engineer from Month 6 to run two parallel squads:

- **Squad A — Commerce Core:** catalog, checkout, orders, shipping, payments.
- **Squad B — Growth & Engagement:** WhatsApp, marketing, CRM, analytics.

---

## 6. Timeline Overview & Milestones

### 6.1 Phase Overview

```mermaid
flowchart LR
    P0["Phase 0<br/>Foundation<br/>Weeks 1-2"] --> P1["Phase 1<br/>MVP Build<br/>Sprints 1-8<br/>Weeks 3-18"]
    P1 --> P1B["Phase 1b<br/>Closed Beta + Launch<br/>Weeks 19-22"]
    P1B --> P2["Phase 2<br/>Growth Release<br/>Months 6-9"]
    P2 --> P3["Phase 3<br/>Scale Release<br/>Months 10-12+"]
```

### 6.2 Calendar View (2-week sprints)

| Weeks | Month | Sprint | Focus |
|---|---|---|---|
| 1–2 | 1 | Sprint 0 | Foundation, infra, design system, long-lead kickoffs |
| 3–4 | 1 | Sprint 1 | Onboarding, accounts, tenancy, RBAC |
| 5–6 | 2 | Sprint 2 | Catalog & inventory |
| 7–8 | 2 | Sprint 3 | Storefront, themes & visual editor |
| 9–10 | 3 | Sprint 4 | Checkout, COD, orders, notifications, custom domains |
| 11–12 | 3 | Sprint 5 | Online payments, shipping & courier, CRM |
| 13–14 | 4 | Sprint 6 | WhatsApp automation, marketing, settings, analytics |
| 15–16 | 4 | Sprint 7 | Subscriptions & billing, admin console |
| 17–18 | 4–5 | Sprint 8 | Hardening, performance, pen test, content — **MVP feature-complete** |
| 19–21 | 5 | Beta | Closed beta with 30–50 merchants |
| 22 | 5 | Launch | **Public launch (GA)** |
| 23–38 | 6–9 | Sprints 10–17 | Phase 2 — Growth Release |
| 39–52 | 10–12 | Sprints 18–24 | Phase 3 — Scale Release |

### 6.3 Milestones & Quality Gates

| Milestone | Target | Exit Criteria |
|---|---|---|
| **M0 — Foundation ready** | End of Week 2 | Stack approved (ADR), CI/CD green, dev & staging environments live, design system v0, long-lead applications submitted |
| **M1 — First store live (internal)** | End of Week 8 | A merchant can sign up, add products, customize a theme, and view a live storefront on a subdomain |
| **M2 — First order end-to-end** | End of Week 10 | COD order placed on storefront, managed in dashboard, merchant & customer notified |
| **M3 — Commerce complete** | End of Week 14 | Online payment (Paymob), Bosta shipment & tracking, WhatsApp COD confirmation working in staging |
| **M4 — MVP feature-complete** | End of Week 18 | All SRS **M** requirements done; pen test complete with no open critical/high; performance budgets met |
| **M5 — Beta exit** | End of Week 21 | Beta KPIs met (see [§9](#9-phase-1b--beta--launch-weeks-19-22)); no open P1 bugs |
| **M6 — Public launch (GA)** | Week 22 | SRS §9.1 MVP Definition of Done satisfied; support & on-call ready |
| **M7 — Growth Release** | End of Month 9 | All SRS **S** requirements delivered |
| **M8 — Scale Release** | End of Month 12 | Prioritized SRS **C** requirements delivered; scale targets validated |

---

## 7. Phase 0 — Foundation (Weeks 1–2)

**Goal:** Remove technical and organizational blockers so feature work can start at full speed in Sprint 1.

| Workstream | Deliverables | Owner |
|---|---|---|
| **Architecture** | ADRs: stack, multi-tenancy & RLS, money handling, event/outbox, hosting region (with legal input); initial ERD from SRS §6 | Tech Lead |
| **Repository** | Monorepo scaffold, lint/format, TS configs, module boundary rules, commit hooks | Tech Lead |
| **Infrastructure** | Terraform for `dev` and `staging` (VPC, ECS, Postgres, Redis, S3, Meilisearch, secrets); Cloudflare zone for `matjary.com`, wildcard DNS `*.matjary.com` | DevOps |
| **CI/CD** | GitHub Actions: build, unit tests, lint, type-check, SAST (CodeQL/Semgrep), SCA (Dependabot/Snyk), container scan, auto-deploy to `dev` | DevOps |
| **Observability** | OpenTelemetry instrumentation baseline, Sentry for all apps, log aggregation, uptime checks | DevOps |
| **Backend skeleton** | NestJS app with `identity` + `tenancy` stubs, tenant context middleware, RLS policy template, outbox + BullMQ wiring, OpenAPI generation, health checks | Backend |
| **Frontend skeleton** | Dashboard (Vite PWA) and storefront (Next.js) shells, i18n (ar/en) with RTL switching, auth flow placeholders, API client generation | Frontend |
| **Design** | Brand basics, design system v0 (tokens, typography with Arabic font pairing, core components in RTL/LTR), wireframes for Sprint 1–2 flows, information architecture for dashboard nav (SRS UI-004) | Designer |
| **Product** | Backlog created from SRS (one epic per module, stories tagged with FR IDs), Definition of Ready/Done, sprint calendar | PM |
| **Long-lead kickoffs** | See [Section 12](#12-long-lead-items--external-dependencies) — Meta Business verification, BSP contract, Paymob & Bosta sandbox, SMS sender ID, legal counsel engagement | PM |
| **Data** | `eg-geo` package: 27 governorates + cities/areas (ar/en) — SRS FR-PAY-002, Appendix A | Backend |

**Exit gate:** Milestone **M0**.

---

## 8. Phase 1 — MVP Build (Weeks 3–18)

Each sprint has two parallel tracks:

- **Core track** — backend + frontend engineers building domain features.
- **Integrations track** — integrations engineer building external provider adapters ahead of the features that need them.

### Sprint 1 (Weeks 3–4): Onboarding, Accounts, Tenancy & RBAC

| Track | Scope | SRS Requirements |
|---|---|---|
| Core | Merchant sign-up (mobile OTP, email/password, Google), email verification, password reset | FR-ONB-001, 002, 003, 010 |
| Core | Setup wizard; subdomain validation & reserved words; store auto-provisioning (default theme placeholder, default pages, COD enabled) | FR-ONB-004, 005, 006 |
| Core | Onboarding checklist; maintenance/password-protected mode; store closure & deletion request (30-day grace) | FR-ONB-007, 013, 014 |
| Core | Staff invitations, predefined + custom roles, permission guards, deactivate staff & revoke sessions | FR-ACC-001…005 |
| Core | Audit log foundation (used by all later modules) | FR-ACC-004, NFR-SEC-009 |
| Integrations | SMS/OTP adapter (primary + fallback), email adapter (SES) with templates, rate limiting on OTP | NFR-SEC-008, FR-NTF-001 (email/SMS) |
| QA | Test plan, Playwright setup, **automated cross-tenant isolation test suite** (runs on every PR thereafter) | NFR-SEC-003 |

**Demo:** A merchant signs up on mobile, completes the wizard, invites a staff member with a limited role.

### Sprint 2 (Weeks 5–6): Product Catalog & Inventory

| Track | Scope | SRS Requirements |
|---|---|---|
| Core | Product CRUD (AR/EN), options & auto-generated variants, statuses, tags, duplication | FR-CAT-001, 002, 010 |
| Core | Categories (3 levels) & manual collections; SEO fields & slugs | FR-CAT-005, 007 |
| Core | Bulk actions; CSV/Excel import & export (background job, validation report, image URL import) | FR-CAT-008, 009, NFR-PERF-008 |
| Core | Inventory tracking toggle, stock decrement/restore service, atomic stock checks, backorder flag | FR-INV-001, 002, 003 |
| Core | Manual adjustments with reasons, immutable stock-movement history, bulk stock updates, low-stock thresholds & alerts (in-app/email) | FR-INV-005…008 |
| Core | Reservation expiry job for unpaid online orders | FR-INV-012 |
| Integrations | Media pipeline: direct-to-S3 signed uploads, compression, WebP/AVIF, responsive sizes, malware scan | FR-CAT-003, NFR-SEC-011 |
| Integrations | Meilisearch indexing pipeline with Arabic normalization | FR-STF-003 (prep) |

**Demo:** Merchant adds a T-shirt with Size × Color variants and photos from the phone camera, imports 500 products from Excel, adjusts stock.

### Sprint 3 (Weeks 7–8): Storefront, Themes & Visual Editor

| Track | Scope | SRS Requirements |
|---|---|---|
| Core | Multi-tenant Next.js storefront by hostname; pages: home, category, product, search, cart, static pages, 404; RTL/LTR + language switcher | FR-STF-001, 002 |
| Core | Search with Arabic normalization & typo tolerance; filters & sorting | FR-STF-003, 004 |
| Core | Product page (gallery/zoom, variant selector, Add to cart, Buy now, **Order via WhatsApp**); floating WhatsApp button | FR-STF-005, 006, FR-WAP-001, 002 |
| Core | Persistent cart (guest local storage) | FR-STF-007 |
| Core | SEO: sitemap, robots, canonical, OG tags, hreflang, schema.org Product | FR-STF-011, FR-CAT-007 |
| Core | Trust badges; cookie consent banner | FR-STF-013, 014 |
| Core | **5 themes** (section schema), visual editor with live mobile/desktop preview, branding (logo, colors, fonts) | FR-STB-001, 002, 003 |
| Core | Pages editor, legal page templates (AR/EN), navigation menus | FR-STB-004, 005, 006 |
| Integrations | Wildcard subdomains with SSL; edge cache + purge on publish | FR-STB-007, NFR-AVL-007 |
| QA | Lighthouse CI performance budgets on storefront (LCP, CLS, INP, page weight) | NFR-PERF-001, 002 |

**Milestone M1:** First internal store live end-to-end.

### Sprint 4 (Weeks 9–10): Checkout, COD, Orders & Notifications

| Track | Scope | SRS Requirements |
|---|---|---|
| Core | Single-page mobile checkout (Egyptian phone validation, governorate/city lists, address fields), guest checkout, order summary with fees | FR-PAY-001, 002, 003, FR-STF-008 |
| Core | COD (fee, min/max, governorate availability), InstaPay/bank transfer manual method with receipt upload & manual confirmation, min order value & method toggles | FR-PAY-004, 008, 017 |
| Core | Checkout anti-fraud: rate limiting, CAPTCHA on suspicion, velocity rules, phone blocklist hook | FR-PAY-015 |
| Core | Order creation (store-scoped numbering), **order state machine** with payment & fulfilment status, order timeline | FR-ORD-001, 002, 011 |
| Core | Order list (search, filters, bulk actions), order detail, order editing with recalculation & inventory adjustments, manual orders with source, cancellation with restock | FR-ORD-004…008 |
| Core | Printable invoices/packing slips (A4 & 80 mm thermal, AR/EN); order export | FR-ORD-009, 014, HW-001 |
| Core | Customer order tracking page (order no. + phone) | FR-STF-010 |
| Core | Notification center: in-app, web push (PWA), email; merchant notification preferences; customer notifications in checkout language; retry with backoff | FR-ORD-003, FR-NTF-001, 002, 004, 006, NFR-PERF-007 |
| Integrations | **Custom domains** via Cloudflare Custom Hostnames: DNS instructions, verification, auto SSL | FR-STB-008 |
| Integrations | Paymob sandbox integration started (hosted checkout, callbacks) | FR-PAY-005 (prep) |

**Milestone M2:** First order end-to-end.

### Sprint 5 (Weeks 11–12): Online Payments, Shipping & CRM

| Track | Scope | SRS Requirements |
|---|---|---|
| Integrations | **Paymob**: merchant connects own keys (credential validation), cards (Visa/Mastercard/Meeza) with 3-D Secure, mobile wallets, HMAC-verified idempotent callbacks, payment status reconciliation, full/partial refunds | FR-PAY-005, 006, 010, 012, 014 |
| Integrations | **Bosta**: connect account, create shipments (single/bulk) with COD amount, AWB & label printing, status webhooks → fulfilment status | FR-SHP-005…008 |
| Core | Shipping zones by governorate/city, flat/free-over/weight-based rates, delivery estimates, self-delivery & store pickup | FR-SHP-001…004 |
| Core | Tracking events on customer tracking page + shipped/out-for-delivery/delivered notifications (email/in-app for now) | FR-SHP-009 |
| Core | Customers: auto-create & dedupe by phone, profile with stats/history/notes/tags/consent, search/filter/export, blocklist, data-subject requests (access/correction/deletion) | FR-CRM-001, 002, 003, 005, 007 |
| QA | Payment & courier contract tests against sandboxes; failure-injection tests (provider down → queued & retried, COD still available) | NFR-AVL-006 |

### Sprint 6 (Weeks 13–14): WhatsApp Automation, Marketing, Settings & Analytics

| Track | Scope | SRS Requirements |
|---|---|---|
| Integrations | **WhatsApp**: Embedded Signup to connect merchant WABA, phone registration & display-name status; template library (AR/EN) submission & approval status; webhook ingest for statuses/replies | FR-WAP-004, 007, 012 |
| Integrations | Automated order notifications (placed, confirmed, shipped, out for delivery, delivered, cancelled) with per-event toggles | FR-WAP-005 |
| Integrations | **COD confirmation** with Confirm/Cancel quick replies → auto status update; unconfirmed flagging after timeout | FR-WAP-006 |
| Core | Opt-in capture at checkout, opt-out keywords (AR/EN), message metering against plan quotas with usage & cost display | FR-WAP-013, 014 |
| Core | Discount codes (%, fixed, free shipping; conditions, limits, dates) | FR-MKT-001 |
| Core | Pixels: Meta Pixel + CAPI, GA4, Google Ads, TikTok, Snapchat with standard events (respecting consent) | FR-MKT-004 |
| Core | Store settings: profile, languages, taxes (VAT inclusive/exclusive, 14% default, tax number on invoices), data export | FR-SET-001, 002, 003, 007 |
| Core | Analytics: dashboard KPIs with period comparison; sales by day/product/category/payment/governorate; top products & inventory reports; CSV export in store time zone | FR-ANL-001, 002, 005, 008 |

**Milestone M3:** Commerce complete in staging.

### Sprint 7 (Weeks 15–16): Subscriptions, Billing & Admin Console

| Track | Scope | SRS Requirements |
|---|---|---|
| Core | Plans with cycles, features & limits (admin-configurable); entitlements service and upgrade prompts | FR-SUB-002, 008, FR-ADM-003 |
| Core | Free trial (no card), upgrades (prorated) / downgrades (end of cycle), grace period & storefront suspension, renewal reminders (7/3/1 days) | FR-SUB-001, 005, 006, 007 |
| Integrations | Subscription payments via Matjary's own Paymob account: card (recurring with saved token), wallets, Fawry reference for manual renewal | FR-SUB-003, 004 |
| Core | VAT-compliant subscription invoices (PDF) | FR-SUB-009 |
| Core | **Admin console**: tenants list/detail, suspend/reactivate, extend trial, change plan, credits (with reason + audit); platform metrics (MRR, churn, GMV, WhatsApp usage); moderation & takedown; global config (themes, templates, geo data, integration configs); subscription payments & refunds | FR-ADM-001, 002, 004, 006, 007, 011 |
| DevOps | Admin access hardening: SSO/2FA, optional IP allow-list, admin RBAC | FR-ADM-010 |
| Integrations | Adapter registry & encrypted credential vault finalized for all providers | FR-INT-001, NFR-SEC-007 |

### Sprint 8 (Weeks 17–18): Hardening & Launch Preparation

| Workstream | Activities | SRS Requirements |
|---|---|---|
| Performance | Load tests (k6) at 5× expected peak; storefront CWV tuning; query optimization; cache hit-rate tuning | NFR-PERF-*, NFR-SCAL-002, 003 |
| Security | External **penetration test**; fix critical/high findings; threat model review; secrets audit; WAF rules | NFR-SEC-012, §9.1 item 3 |
| Reliability | Production environment via Terraform; backups with PITR; **restore drill**; runbooks; alerts & on-call rota | NFR-AVL-004, 005, NFR-MNT-006 |
| Usability | Moderated usability test with ≥ 10 target merchants (15-minute launch goal); fix top issues | NFR-USA-001, 002 |
| Localization | Full Arabic copy review by native copywriter; RTL visual QA pass across all screens | NFR-USA-004 |
| Accessibility | WCAG 2.1 AA audit of themes and dashboard core flows | NFR-ACC-001, 002 |
| Legal | ToS, Privacy Policy, AUP, DPA finalized; consumer-protection checks on storefront templates | NFR-LEG-001, 002, NFR-PRV-002 |
| Content | Help center (Arabic first) with core articles and short videos; in-app tooltips | SRS §2.6 |
| QA | Full regression; bug bash; **code freeze** at end of sprint | — |

**Milestone M4:** MVP feature-complete.

---

## 9. Phase 1b — Beta & Launch (Weeks 19–22)

### 9.1 Closed Beta (Weeks 19–21)

| Item | Plan |
|---|---|
| **Participants** | 30–50 merchants across key categories (fashion, cosmetics, home goods, handmade, food) and at least 5 governorates |
| **Recruitment** | Merchants currently selling via Facebook/Instagram/WhatsApp; free usage during beta + discounted first year |
| **Support** | Dedicated WhatsApp support group, weekly check-in calls, in-app feedback widget |
| **Monitoring** | Daily review of errors, failed payments/shipments/messages, funnel drop-offs |
| **Cadence** | Fixes deployed at least twice per week |

**Beta exit KPIs (Milestone M5)**

| KPI | Target |
|---|---|
| Merchants who launched a live store | ≥ 80% of participants |
| Median time from sign-up to live store | ≤ 15 minutes |
| Real orders processed through the platform | ≥ 1,000 |
| Checkout completion rate (checkout started → placed) | ≥ 45% |
| WhatsApp COD confirmation adoption (among eligible stores) | ≥ 60% |
| Open P1 (critical) defects | 0 |
| Storefront availability during beta | ≥ 99.9% |
| Merchant satisfaction (CSAT) | ≥ 4.0 / 5 |

### 9.2 Public Launch (Week 22)

- Go/no-go meeting against MVP Definition of Done (SRS §9.1) and Milestone M5.
- Enable public sign-up and billing; convert beta merchants to launch offer.
- Marketing launch (website, social, partnerships with PSPs/couriers/communities).
- **Hyper-care period** (2 weeks): daily triage, elevated on-call, rapid hotfix pipeline.

---

## 10. Phase 2 — Growth Release (Months 6–9)

**Goal:** Deliver all SRS **S** requirements to improve conversion, reduce COD losses, and increase retention. Two squads work in parallel (see [§5.3](#53-scaling-for-phase-23)).

| Sprint(s) | Squad A — Commerce Core | Squad B — Growth & Engagement |
|---|---|---|
| **10–11** | Kashier + Fawry integrations; BNPL/installments; COD partial deposit; checkout OTP verification (FR-PAY-007, 009, 013, 016) | WhatsApp **team inbox** with assignment & quick replies; merchant WhatsApp alerts (FR-WAP-009, 017) |
| **12–13** | Returns & exchanges; COD collection tracking; risk scoring; order tags/assignment; customer cancellation requests (FR-ORD-010, 012, 013, 015, 016) | Abandoned cart recovery (WhatsApp/email); custom templates; SMS fallback; customizable notifications (FR-WAP-008, 010, FR-MKT-003, FR-NTF-003, 005) |
| **14–15** | Additional couriers (Mylerz, Aramex, J&T); pickup requests; partial fulfilment (FR-SHP-005 ext., 010, 012) | **Broadcast campaigns** with segments & metrics; WhatsApp checkout mode; customer segments; customer import (FR-WAP-003, 011, FR-CRM-004, 006) |
| **16** | Customer accounts (OTP login, history, addresses, wishlist); quick view & sticky cart; product video; smart collections; badges; related/upsell; reviews (FR-STF-009, 012, FR-CAT-004, 006, 013, 014, 015) | Advanced analytics: funnel, COD performance, customer, profit, traffic sources (FR-ANL-003, 004, 006, 007, 009) |
| **17** | Product feeds (Meta/Google); back-in-stock; inventory valuation; theme versioning & rollback; announcement bars/pop-ups (FR-CAT-017, FR-INV-010, 011, FR-STB-010, 011) | Automatic discounts (BXGY, tiers); newsletter; social sharing; subscription coupons/referrals & add-ons; ETA e-invoice for Matjary invoices (FR-MKT-002, 005, 007, FR-SUB-010, 011, 012) |
| **Cross-cutting** | 2FA for merchants; business verification for online payments; onboarding import; ownership transfer; checkout field config; Eastern Arabic numerals (FR-ONB-008, 009, 011, FR-ACC-006, FR-SET-004, 005) | Consent-based support impersonation; support ticketing integration; platform announcements (FR-ADM-005, 008, 009) |

**Exit gate:** Milestone **M7** — all **S** requirements accepted; regression suite green; no SLO regressions.

---

## 11. Phase 3 — Scale Release (Months 10–12+)

**Goal:** Deliver high-value SRS **C** requirements, harden for 100k-store scale, and prepare for regional expansion. Scope is re-prioritized at the start of Month 10 based on merchant data.

| Theme | Scope | SRS Requirements |
|---|---|---|
| **Platform & ecosystem** | Outgoing webhooks; public REST API with OAuth 2.0 scopes & rate limits; Google Sheets order export | FR-INT-002, 003, 004 |
| **WhatsApp advanced** | WhatsApp catalog sync; simple chatbot (order status, FAQs) | FR-WAP-015, 016 |
| **Catalog & content** | Digital/service products; customization fields; AI product descriptions (AR/EN); blog; custom CSS/scripts | FR-CAT-011, 012, 016, FR-STB-012, 013 |
| **Operations** | Multi-location inventory; courier rate comparison; domain purchase | FR-INV-009, FR-SHP-011, FR-STB-009 |
| **Growth** | Loyalty points; affiliate/influencer tracking; email marketing campaigns | FR-CRM-008, FR-MKT-006, 008 |
| **Compliance** | ETA e-receipt/e-invoice for merchants | FR-SET-006 |
| **Accounts** | Multiple stores per merchant account | FR-ONB-012 |
| **Scale & cost** | Analytics store migration (e.g., ClickHouse) if needed; read replicas; extract `messaging` and `webhooks` into independent services if load requires; cost optimization (USD-priced services vs. EGP revenue — SRS RK-8) | NFR-SCAL-001 |
| **Mobile** | Evaluate native merchant app (React Native) based on PWA usage data | SRS §1.2 out-of-scope note |
| **Expansion readiness** | Multi-currency/country abstraction validation (KSA/UAE) | NFR-L10N-003 |

**Exit gate:** Milestone **M8**.

---

## 12. Long-Lead Items & External Dependencies

> [!WARNING]
> These items have external approval timelines outside the team's control. All must be **started in Phase 0 (Week 1)**. Delays here are the most likely cause of MVP slippage.

| # | Item | Needed by | Start | Owner | Fallback |
|---|---|---|---|---|---|
| L-1 | Legal entity documents ready for partner onboarding (commercial registration, tax card) | Week 2 | Week 1 | CEO | — |
| L-2 | **Meta Business verification** + BSP contract (WhatsApp Cloud API, Embedded Signup) | Sprint 6 (Week 13) | Week 1 | PM | Launch with click-to-chat only; enable automation post-launch |
| L-3 | Meta **Tech Provider** application (direct path, longer-term) | Phase 2 | Week 1 | PM / Tech Lead | Remain on BSP |
| L-4 | WhatsApp template library approval (AR/EN utility templates) | Sprint 6 | Sprint 5 | PM / Copywriter | Adjust wording and resubmit; SMS fallback |
| L-5 | **Paymob** merchant/partner account: sandbox (for dev) + production (for Matjary subscriptions) | Sprint 4 (sandbox), Sprint 7 (prod) | Week 1 | PM | Kashier as alternative PSP |
| L-6 | **Bosta** API partnership & sandbox | Sprint 5 | Week 1 | PM | Mylerz as alternative courier |
| L-7 | **SMS sender ID** registration with Egyptian operators | Sprint 1 | Week 1 | DevOps | Global provider with generic sender; WhatsApp OTP |
| L-8 | Legal counsel: PDPL assessment, hosting region / cross-border transfer, licensing needs | Week 2 (hosting ADR), Sprint 8 (docs) | Week 1 | CEO | Conservative choice: hosting region approved by counsel |
| L-9 | Cloud & Cloudflare accounts, Cloudflare for SaaS enablement | Week 1 | Week 1 | DevOps | — |
| L-10 | Penetration testing vendor booked | Sprint 8 | Sprint 4 | Tech Lead | Alternate vendor |
| L-11 | Beta merchant recruitment (target 50+ sign-ups for 30–50 active) | Week 19 | Sprint 5 | PM / Growth | Extend beta 1 week |
| L-12 | Theme designs (5 themes) | Sprint 3 | Phase 0 | Designer | Launch with 3 themes, add 2 in hyper-care |

```mermaid
flowchart LR
    W1["Week 1<br/>Start all long-lead items"] --> W2["Week 2<br/>Hosting region decided<br/>Sandboxes available"]
    W2 --> S1["Sprint 1<br/>SMS sender ID live"]
    S1 --> S4["Sprint 4<br/>Paymob sandbox integrated"]
    S4 --> S5["Sprint 5<br/>Bosta integrated<br/>Templates submitted"]
    S5 --> S6["Sprint 6<br/>Meta verification + BSP live<br/>Templates approved"]
    S6 --> S7["Sprint 7<br/>Paymob production for subscriptions"]
    S7 --> S8["Sprint 8<br/>Pen test + legal docs final"]
```

---

## 13. Quality Assurance & Testing Strategy

### 13.1 Test Levels

| Level | Tooling | Scope & Targets |
|---|---|---|
| **Unit** | Vitest / Jest | Business logic: pricing, discounts, taxes, inventory, state machine, entitlements. **≥ 70% coverage on core modules** (NFR-MNT-002). |
| **Integration** | Testcontainers (Postgres, Redis) | Repositories, RLS policies, outbox/queue processing, webhook handlers. |
| **Contract** | Adapter contract test suite + provider sandboxes | Every payment/courier/messaging adapter must pass the same contract tests. |
| **Tenant isolation** | Dedicated automated suite (runs on every PR) | For each API endpoint: a user of store A cannot read/write store B data (NFR-SEC-003). |
| **End-to-end** | Playwright (mobile viewport + RTL by default) | Critical journeys: sign-up → launch store; add product; COD checkout; online checkout; process & ship order; WhatsApp confirmation (mocked); subscription upgrade. |
| **Performance** | k6 (API), Lighthouse CI (storefront) | NFR-PERF budgets as CI gates; load test at 5× peak before launch and before Ramadan/White Friday. |
| **Security** | CodeQL/Semgrep (SAST), Snyk/Dependabot (SCA), OWASP ZAP (DAST on staging), external pen test | OWASP Top 10 (NFR-SEC-005). |
| **Accessibility** | axe-core in Playwright + manual audit | WCAG 2.1 AA (NFR-ACC-001). |
| **Localization** | Visual regression (Playwright screenshots, AR + EN), pseudo-localization, missing-key checks in CI | NFR-L10N-001, UI-001. |
| **Device testing** | Real low-end Android devices + BrowserStack | SRS §2.4 operating environment. |
| **UAT** | PO acceptance per story against SRS acceptance criteria; beta merchants | — |

### 13.2 Definition of Ready (story)

- Linked to SRS requirement ID(s) with acceptance criteria.
- Designs (mobile + desktop, AR + EN) attached and approved.
- Dependencies (APIs, providers, data) identified.

### 13.3 Definition of Done (story)

- Code reviewed and merged; CI green (tests, lint, type-check, security scans).
- Unit/integration tests written; E2E updated for affected critical journeys.
- Works in Arabic (RTL) and English (LTR) on mobile and desktop.
- Tenant isolation verified; permissions enforced server-side.
- Audit logging added for sensitive actions.
- Observability: logs, metrics, and error tracking in place.
- User-facing text reviewed by localization; help article drafted if needed.
- Deployed to staging and accepted by Product Owner.

### 13.4 Defect Severity & SLAs

| Severity | Definition | Fix Target (production) |
|---|---|---|
| **P1 — Critical** | Checkout down, data leak, payments incorrect, store unavailable | Hotfix within 4 hours |
| **P2 — High** | Major feature broken without workaround | Within 2 business days |
| **P3 — Medium** | Feature impaired with workaround | Next sprint |
| **P4 — Low** | Cosmetic / minor | Backlog prioritization |

---

## 14. DevOps, Environments & Release Management

### 14.1 Environments

| Environment | Purpose | Data | Deployment |
|---|---|---|---|
| **Local** | Developer machines (Docker Compose) | Seed data | — |
| **Preview** | Per-PR ephemeral environments for frontend apps | Seed data | Automatic on PR |
| **Dev** | Integration of merged work | Seed data | Automatic on merge to `main` |
| **Staging** | Pre-production, provider sandboxes, UAT, performance tests | Anonymized/synthetic (NFR-PRV-008) | Automatic after dev passes; release candidates |
| **Production** | Live merchants | Real | Manual approval; rolling/blue-green, zero downtime (NFR-MNT-003) |

### 14.2 Release Process

- **Cadence:** weekly production releases during build; on-demand after launch (multiple per week) with feature flags.
- **Strategy:** feature flags for incomplete or plan-gated features; canary releases for risky changes (payments, checkout).
- **Database migrations:** expand → migrate → contract pattern; backward compatible with the previous app version.
- **Rollback:** one-click rollback to previous image; feature-flag kill switches for integrations.
- **Change freeze:** around high-traffic events (Ramadan last 10 days, Eid, White Friday) except hotfixes.

### 14.3 Observability & SLOs

| SLO | Target | Alert |
|---|---|---|
| Storefront & checkout availability | 99.9% monthly (NFR-AVL-001) | Burn-rate alerts (1 h / 6 h windows) |
| Dashboard availability | 99.5% monthly (NFR-AVL-002) | Burn-rate alerts |
| API latency p95 | ≤ 300 ms (NFR-PERF-003) | p95 > 500 ms for 10 min |
| Order placement p95 | ≤ 2 s (NFR-PERF-004) | p95 > 3 s for 5 min |
| Notification delivery to merchant | ≤ 5 s (NFR-PERF-007) | Queue lag > 30 s |
| Provider health | Payment/courier/WhatsApp error rate | Error rate > 5% for 5 min |

Dashboards per domain (checkout funnel, payments, shipments, WhatsApp delivery, queue depth, DB health) and a public **status page** for merchants.

---

## 15. Security & Compliance Workplan

| Phase | Activity | SRS Reference |
|---|---|---|
| Phase 0 | Threat model (STRIDE) for tenancy, checkout, payments, webhooks, admin | NFR-SEC-* |
| Phase 0 | Secure SDLC: SAST, SCA, secret scanning, container scanning in CI | NFR-SEC-014 |
| Phase 0 | Hosting region & cross-border transfer decision with legal counsel | NFR-PRV-006, OI-1 |
| Sprint 1 | Password hashing (Argon2id), session management, OTP rate limits, RLS + isolation tests | NFR-SEC-001, 002, 003, 008 |
| Sprint 2 | Upload validation, malware scanning, separate media domain | NFR-SEC-011 |
| Sprint 4–5 | PCI SAQ-A scope confirmation (hosted payment pages only); webhook signature verification | NFR-SEC-010, COM-003 |
| Sprint 5–6 | Consent records, DSR workflows, opt-out handling | NFR-PRV-004, 005, FR-WAP-013 |
| Sprint 7 | Admin console hardening (SSO/2FA, RBAC, audit); KMS envelope encryption for merchant keys | FR-ADM-010, NFR-SEC-007 |
| Sprint 8 | External penetration test & remediation; incident response & breach-notification runbook; responsible disclosure page | NFR-SEC-012, 013, NFR-PRV-007 |
| Sprint 8 | Legal docs: ToS, Privacy Policy, AUP, DPA; PDPL registration/licensing as advised | NFR-LEG-001, NFR-PRV-001, 002 |
| Ongoing | Quarterly restore drills, annual pen test, dependency patching SLAs (critical ≤ 7 days) | NFR-AVL-005, NFR-SEC-012 |

---

## 16. Launch Readiness & Operations

### 16.1 Launch Readiness Checklist

| Area | Item | Owner |
|---|---|---|
| Product | All SRS **M** requirements accepted | PM |
| Engineering | Performance budgets met; load test passed; no open P1/P2 | Tech Lead |
| Security | Pen test remediated; incident runbook tested | Tech Lead |
| Operations | On-call rota, runbooks, status page, alerting live | DevOps |
| Data | Backups + PITR verified with a restore drill | DevOps |
| Partners | Paymob, Bosta, BSP/WhatsApp in production; templates approved | PM |
| Legal | ToS, Privacy, AUP, DPA published; PDPL obligations addressed | Legal |
| Billing | Plans & prices configured; invoice generation verified | PM / Finance |
| Support | Support team trained; macros (AR/EN); help center live; support WhatsApp channel | Support Lead |
| Marketing | Website, pricing page, launch campaign, onboarding emails/WhatsApp sequences | Growth |
| Analytics | Product analytics (activation funnel, retention) instrumented | PM |

### 16.2 Post-Launch Operating Rhythm

| Activity | Frequency |
|---|---|
| Incident review (blameless post-mortems) | After every P1/P2 |
| Product metrics review (activation, conversion, COD confirmation, churn) | Weekly |
| SLO & cost review | Monthly |
| Merchant advisory panel (10–15 merchants) | Monthly |
| Roadmap re-prioritization | Quarterly |
| Seasonal readiness (Ramadan, Eid, White Friday) | 4 weeks before each event: load test, capacity, change freeze |

### 16.3 Product KPIs to Track (from SRS business objectives)

| SRS Objective | KPI | Target |
|---|---|---|
| BO-1 | Median sign-up → live store time | ≤ 15 min |
| BO-2 | Trial → paid conversion | ≥ 15% (initial benchmark; refine after launch) |
| BO-3 | WhatsApp COD confirmation adoption; COD delivery success rate | ≥ 60%; improve month-over-month |
| BO-4 | Monthly merchant churn | < 5% |
| BO-5 | Active stores; availability | 10,000 by end of year one; ≥ 99.9% |

---

## 17. Project Governance

| Forum | Participants | Frequency | Purpose |
|---|---|---|---|
| Daily stand-up | Delivery team | Daily (15 min) | Progress, blockers |
| Sprint planning | Team + PO | Bi-weekly | Commit sprint scope from prioritized backlog |
| Sprint review / demo | Team + stakeholders | Bi-weekly | Demo working software; collect feedback |
| Retrospective | Team | Bi-weekly | Continuous improvement |
| Backlog refinement | PO, Tech Lead, Designer, QA | Weekly | Ready stories one sprint ahead |
| Architecture review | Tech Lead + engineers | Weekly / as needed | ADRs, design reviews for risky features |
| Steering committee | CEO, PM, Tech Lead | Monthly | Milestones, budget, risks, scope trade-offs |
| Partner sync | PM + partner contacts (Paymob, Bosta, BSP) | Bi-weekly during integration | Unblock integrations |

**Change control:** New scope is added to the backlog and prioritized by the PO; any change affecting a milestone date or an **M** requirement requires steering committee approval and an SRS revision.

**Progress reporting:** Sprint burndown, milestone tracker, SRS requirement coverage % (M/S/C), risk register — shared after every sprint review.

---

## 18. Plan Risks & Mitigations

| ID | Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|---|
| PR-1 | Meta / BSP approval delays WhatsApp automation | High | Medium | Start Week 1; BSP path; click-to-chat ships regardless; feature flag to enable later |
| PR-2 | PSP/courier sandbox access or API quality issues | High | Medium | Early sandbox access; adapter layer; alternate providers (Kashier, Mylerz) |
| PR-3 | Visual editor & themes take longer than estimated | Medium | High | Section-schema approach, limited section set for MVP, 3-theme fallback |
| PR-4 | Hiring delays / team gaps | High | Medium | Start hiring immediately; consider vetted contractors for frontend/QA |
| PR-5 | Scope creep from stakeholder requests | Medium | High | Strict MoSCoW; change control via steering committee |
| PR-6 | Arabic/RTL quality issues found late | Medium | Medium | RTL-first design, visual regression tests from Sprint 1, copywriter from Sprint 1 |
| PR-7 | Pen test reveals major issues late | High | Low | Secure SDLC from Phase 0, DAST on staging, early threat model |
| PR-8 | Beta merchants generate low order volume | Medium | Medium | Recruit active social sellers; provide onboarding help; extend beta if needed |
| PR-9 | Cloud/third-party costs in USD exceed budget due to EGP volatility | Medium | High | Cost monitoring from Sprint 0; reserved capacity; right-sizing; caching |
| PR-10 | Hosting-region decision delayed by legal review | Medium | Medium | Make region a Terraform variable; start in a candidate region, migrate before beta if needed |

---

## 19. Immediate Next Steps

| # | Action | Owner | Due |
|---|---|---|---|
| 1 | Review and approve this plan and the recommended tech stack (closes SRS OI-1 pending hosting region) | CEO, Tech Lead | Week 1 |
| 2 | Confirm MVP provider choices: Paymob, Bosta, WhatsApp BSP (closes OI-2, OI-5) | PM | Week 1 |
| 3 | Kick off all long-lead items L-1 → L-9 | PM, DevOps | Week 1 |
| 4 | Finalize hiring for open roles (see [§5](#5-team-structure)) | CEO | Week 1–2 |
| 5 | Engage legal counsel for PDPL and hosting region assessment | CEO | Week 1 |
| 6 | Create product backlog with epics per SRS module and stories tagged by requirement ID | PM | Week 2 |
| 7 | Start design system and Sprint 1–2 designs | Designer | Week 1 |
| 8 | Scaffold monorepo, IaC, and CI/CD (Phase 0 deliverables) | Tech Lead, DevOps | Week 2 |
| 9 | Decide WhatsApp cost model — bundled vs. pass-through (OI-6) before Sprint 6 | PM, Finance | Week 10 |
| 10 | Finalize pricing & plan limits (OI-4) before Sprint 7 | CEO, PM | Week 12 |

---

## 20. Appendix — SRS Requirement Coverage Map

### 20.1 MVP ("Must") Requirements by Sprint

| SRS Module | Must Requirements | Sprint |
|---|---|---|
| 3.1 Onboarding (ONB) | 001–007, 010, 013, 014 | S1 |
| 3.2 Subscription (SUB) | 001–009 | S7 |
| 3.3 Store Builder (STB) | 001–007 | S3 |
| | 008 (custom domains) | S4 |
| 3.4 Catalog (CAT) | 001, 002, 003, 005, 007, 008, 009, 010 | S2 (SEO rendering in S3) |
| 3.5 Inventory (INV) | 001–008, 012 | S2 |
| 3.6 Storefront (STF) | 001–007, 011, 013, 014 | S3 |
| | 008, 010 | S4 |
| 3.7 Payments (PAY) | 001–004, 008, 015, 017 | S4 |
| | 005, 006, 010, 012, 014 | S5 |
| 3.8 Orders (ORD) | 001–009, 011, 014 | S4 |
| 3.9 Shipping (SHP) | 001–009 | S5 |
| 3.10 WhatsApp (WAP) | 001, 002 | S3 |
| | 004, 005, 006, 007, 012, 013, 014 | S6 |
| 3.11 CRM (CRM) | 001, 002, 003, 005, 007 | S5 |
| 3.12 Marketing (MKT) | 001, 004 | S6 |
| 3.13 Analytics (ANL) | 001, 002, 005, 008 | S6 |
| 3.14 Staff (ACC) | 001–005 | S1 |
| 3.15 Notifications (NTF) | 001, 002, 004, 006 | S1 (email/SMS adapters), S4 (center & preferences) |
| 3.16 Settings (SET) | 001, 002, 003, 007 | S6 |
| 3.17 Admin (ADM) | 001, 002, 003, 004, 006, 007, 010, 011 | S7 |
| 3.18 Integrations (INT) | 001 | S1–S7 (incremental), finalized S7 |
| Non-functional (NFR-*) | Built continuously; verified in S8 | S0–S8 |

### 20.2 Release Summary

| Release | SRS Priority | Approx. Requirement Count | Target |
|---|---|---|---|
| Release 1 — MVP | **M** | 130 functional + all launch-critical NFRs | Week 22 (Month 5) |
| Release 2 — Growth | **S** | 54 functional | End of Month 9 |
| Release 3 — Scale | **C** (prioritized) | 19 functional | End of Month 12+ |
| Future | **W** | FR-INT-005 (app marketplace) | Post year one |

---

*End of Document*
