# Matjary (متجري) — Multi-Tenant E-Commerce SaaS Platform for Egypt

<div align="center">

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15.1-black?logo=next.js)](https://nextjs.org/)
[![Turborepo](https://img.shields.io/badge/Turborepo-2.3-ef4444?logo=turborepo)](https://turbo.build/)
[![NestJS](https://img.shields.io/badge/NestJS-10.4-e0234e?logo=nestjs)](https://nestjs.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6.1-2d3748?logo=prisma)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql)](https://www.postgresql.org/)
[![Railway](https://img.shields.io/badge/Deployed_on-Railway-0B0D0E?logo=railway)](https://railway.app/)
[![Tests](https://img.shields.io/badge/Tests-94%20Passing%20(100%25)-success)](file:///C:/Matjary/docs/qa/qa_verification_log.md)
[![License](https://img.shields.io/badge/License-Proprietary-red)](#license)

**منصة التجارة الإلكترونية المصرية المتكاملة للشركات الصغيرة والمتوسطة**  
*The all-in-one multi-tenant e-commerce platform engineered specifically for the Egyptian market: localized payments, 27 governorates logistics, WhatsApp automation, and Arabic-first storefronts.*

[Live Storefront](https://matjarystorefront-production.up.railway.app) • [Merchant Dashboard](https://matjarydashboard-production.up.railway.app) • [Platform Admin](https://matjaryadmin-production.up.railway.app) • [Backend API](https://matjaryapi-production.up.railway.app) • [Matjary Studio](https://matjarystorefront-production.up.railway.app/agency)

</div>

---

## 📖 Table of Contents

- [Overview](#-overview)
- [Live Production Environments](#-live-production-environments)
- [Egyptian Market Specialization](#-egyptian-market-specialization)
  - [Hyper-Local Payments & InstaPay](#1-hyper-local-payments--instapay)
  - [Nationwide Logistics (27 Governorates)](#2-nationwide-logistics-27-governorates)
  - [WhatsApp-First Commerce](#3-whatsapp-first-commerce)
  - [Egyptian Compliance & Financial Standards](#4-egyptian-compliance--financial-standards)
  - [Bilingual & Mobile-First Themes](#5-bilingual--mobile-first-themes)
- [Monorepo Architecture](#-monorepo-architecture)
  - [Applications (`apps/`)](#applications-apps)
  - [Shared Packages (`packages/`)](#shared-packages-packages)
  - [Integration Adapters (`integrations/`)](#integration-adapters-integrations)
- [Tech Stack](#-tech-stack)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Variables](#environment-variables)
  - [Database Setup](#database-setup)
  - [Running Locally](#running-locally)
- [Testing & Quality Assurance](#-testing--quality-assurance)
- [Deployment](#-deployment)
- [Documentation & Resources](#-documentation--resources)
- [License](#-license)

---

## 🌟 Overview

**Matjary (متجري)** is a multi-tenant Software-as-a-Service (SaaS) e-commerce ecosystem designed from the ground up to empower Egyptian merchants and micro-entrepreneurs. It replaces fragmented international solutions with an Egyptian-first platform that natively understands local commerce realities: Cash-on-Delivery (COD) dynamics, InstaPay instant bank transfers, local couriers (Bosta, Aramex, Mylerz), WhatsApp order confirmations, and bilingual Arabic/English shopping experiences.

### Key Capabilities

- **15-Minute Store Launch:** Non-technical merchants can sign up, select an industry-tuned theme, add products, configure payment/shipping methods, and start selling in under 15 minutes.
- **Enterprise Multi-Tenancy:** Robust tenant isolation enforced at the database level with Row-Level Security (RLS), custom domain mapping, and zero data leakage across stores.
- **Atomic Inventory Reservations:** Real-time concurrency protection with 30-minute reservation windows preventing overselling during traffic spikes.
- **Complete Merchant OS:** Inventory management, discount engines, customer profiles, shipment label printing, thermal 80mm & A4 invoicing, and granular staff role-based access control (RBAC).

---

## 🚀 Live Production Environments

All core platform services are deployed and running on **Railway**:

| Service | Target Audience | Production URL | Status |
|---|---|---|---|
| **Storefront** | Customers / Shoppers | [matjarystorefront-production.up.railway.app](https://matjarystorefront-production.up.railway.app) | 🟢 Live |
| **Merchant Dashboard** | Store Owners & Staff | [matjarydashboard-production.up.railway.app](https://matjarydashboard-production.up.railway.app) | 🟢 Live |
| **Platform Admin** | Platform Super-Admins | [matjaryadmin-production.up.railway.app](https://matjaryadmin-production.up.railway.app) | 🟢 Live |
| **Backend REST API** | Monorepo Services / Webhooks | [matjaryapi-production.up.railway.app](https://matjaryapi-production.up.railway.app) | 🟢 Live |
| **Matjary Studio** | Agency & Custom Builds | [matjarystorefront-production.up.railway.app/agency](https://matjarystorefront-production.up.railway.app/agency) | 🟢 Live |

---

## 🇪🇬 Egyptian Market Specialization

### 1. Hyper-Local Payments & InstaPay
- **Cash on Delivery (COD):** Configurable COD fee, minimum order requirements, phone number verification via OTP, and a customer blocklist to combat high refusal rates.
- **InstaPay Manual Bank Transfer:** Dedicated checkout flow displaying the merchant's Instant Payment Address (IPA e.g. `store@instapay`) with one-click copy, verified account holder info, and customer receipt screenshot upload.
- **Paymob Gateway:** Fully integrated with 3-D Secure, Meeza cards, Visa, and Mastercard with AES-256 KMS encrypted credential vaults and HMAC-SHA512 webhook authentication.
- **Mobile Wallets:** Direct transfer instructions for Vodafone Cash, Orange Cash, e& Money, and WE Pay.
- **Fawry & BNPL:** Fawry Pay-at-outlet 10-digit payment references and installment checkout (valU, Sympl, Souhoola).

### 2. Nationwide Logistics (27 Governorates)
- Pre-loaded database of all **27 Egyptian governorates** (`محافظات مصر`) with bilingual Arabic/English names, major cities, postal codes, and regional zones (Cairo/Giza, Delta, Canal, Upper Egypt, Red Sea, Frontier).
- Direct courier integration adapters for:
  - **Bosta (بوسطة):** Automated Air Waybill (AWB) generation, tracking webhooks, and courier pickup scheduling.
  - **Aramex (أرامكس):** Nationwide domestic express and label printing.
  - **Mylerz (مايلرز):** Next-day delivery and urban courier support.
  - **J&T Express (جي آند تي):** Multi-tier parcel logistics.
  - **Self-Delivery:** Custom merchant fleet zones and flat rates.

### 3. WhatsApp-First Commerce
- **Automated Order Notifications:** Real-time WhatsApp messages sent for new orders, shipping updates with tracking links, and delivery confirmations via the official WhatsApp Cloud API.
- **COD Order Confirmation Flow:** Interactive WhatsApp buttons allowing customers to confirm or cancel orders prior to courier dispatch, slashing return-to-origin (RTO) rates by up to 40%.
- **Abandoned Cart Recovery:** Automated follow-up messages sent to shoppers who dropped off at checkout.
- **Shared Team Inbox:** Multi-agent customer support interface within the merchant dashboard.

### 4. Egyptian Compliance & Financial Standards
- **14% Egyptian VAT:** Integer piasters tax engine calculating inclusive/exclusive value-added tax compliant with Egyptian tax law.
- **ETA E-Invoicing:** Structured export schema adhering to Egyptian Tax Authority (مصلحة الضرائب المصرية) e-invoice specifications.
- **PDPL (Personal Data Protection Law No. 151/2020):** Explicit cookie consent banner, pixel telemetry gates, and automated Data Subject Rights (DSR) export and erasure endpoints.

### 5. Bilingual & Mobile-First Themes
Five production-tested, accessible (WCAG AA) themes designed with right-to-left (RTL) Arabic typography as first-class citizens:
- **رونق (Rawnaq):** Modern fashion, apparel, and footwear with swatch selectors and size charts.
- **بقالة (Baqala):** Supermarkets, food, beverage, and cloud kitchens with quick-add cart controls.
- **تكنو (Tekno):** Consumer electronics, accessories, and gadgets with detailed technical specs.
- **صنعة (Sanaa):** Handcrafted heritage goods, artisan crafts, and home decor.
- **نواعم (Nawaem):** Cosmetics, skincare, fragrance, and beauty care.

---

## 🏗 Monorepo Architecture

Powered by **Turborepo** and **pnpm workspaces**:

```
Matjary/
├── apps/
│   ├── api/          # NestJS / Fastify backend REST API (multi-tenant, RLS, queues)
│   ├── dashboard/    # Next.js 15 merchant administration portal
│   ├── admin/        # Next.js 15 platform super-admin portal
│   ├── storefront/   # Next.js 15 customer-facing e-commerce storefront & studio
│   └── worker/       # Background queue consumer (outbox, reservations, notifications)
├── packages/
│   ├── database/     # PostgreSQL Prisma client, tenant isolation & snapshot engine
│   ├── eg-geo/       # 27 Egyptian governorates, cities, and courier zone mappings
│   ├── i18n/         # Arabic/English translation catalogs & RTL utilities
│   ├── money/        # Safe integer piasters money math, currency formatting, 14% VAT
│   ├── schemas/      # Zod validation schemas for all cross-app entities
│   ├── themes/       # Theme configs, design tokens, legal page templates
│   └── ui/           # Shared accessible React component library
├── integrations/
│   └── contracts/    # Standard adapters for Paymob, Bosta, Aramex, WhatsApp, SMS
├── infra/            # Docker, Nginx, Terraform, load tests, and deployment scripts
└── docs/             # Software Requirements Specification (SRS), architecture & guides
```

### Applications (`apps/`)

- **`@matjary/api`**: RESTful API service providing merchant authentication (OTP & passwordless), catalog management, order processing, webhook dispatchers, and tenant administration.
- **`@matjary/dashboard`**: High-performance merchant operations dashboard featuring real-time analytics, inventory matrix, order fulfillment pipeline, shipping label generation, and visual store customization.
- **`@matjary/admin`**: Platform operations dashboard for tenant moderation, subscription billing control, audit logging, and platform health telemetry.
- **`@matjary/storefront`**: Sub-second server-rendered storefront with dynamic browser tab title synchronization, industry-adaptive search, guest checkout, and the Matjary Studio service agency.
- **`@matjary/worker`**: Reliable background worker handling transactional outbox events, SMS/WhatsApp delivery retries with exponential backoff, and inventory lock cleanup.

### Shared Packages (`packages/`)

- **`@matjary/money`**: Zero-floating-point financial calculations using integer Egyptian piasters (١ جنيه = ١٠٠ قرش), currency localization (`ج.م` / `EGP`), and VAT math.
- **`@matjary/eg-geo`**: Complete geographical dataset for Egypt covering all 27 governorates with Arabic and English naming and courier classification.
- **`@matjary/database`**: Multi-tenant database layer enforcing Row-Level Security (RLS) and schema consistency.
- **`@matjary/themes`**: Core themes, customizable tokens, fonts, and legal policy templates.
- **`@matjary/schemas`**: Shared Zod schemas ensuring runtime and compile-time type safety across API and frontends.

---

## 🛠 Tech Stack

| Layer | Technologies |
|---|---|
| **Monorepo Management** | Turborepo, pnpm workspaces |
| **Frontend Frameworks** | Next.js 15 (App Router), React 19, TypeScript |
| **Styling & UI** | Tailwind CSS v4, Lucide Icons, Cairo & Inter typography |
| **Backend Framework** | NestJS 10, Fastify, Node.js 22 LTS |
| **Database & ORM** | PostgreSQL 16, Prisma ORM, Redis (caching & queues) |
| **Payments** | Paymob, InstaPay manual flow, Fawry, Mobile Wallets |
| **Shipping Logistics** | Bosta API, Aramex API, Mylerz, J&T Express |
| **Communications** | WhatsApp Cloud API (Meta Graph), Twilio / Local SMS gateways |
| **Hosting & CI/CD** | Railway, Docker Compose, GitHub Actions |

---

## ⚡ Getting Started

### Prerequisites

Ensure you have the following installed locally:
- **Node.js**: `v22.x` or higher
- **pnpm**: `v10.x` or higher (`corepack enable && corepack prepare pnpm@latest --activate`)
- **Docker & Docker Compose** (for running local PostgreSQL and Redis)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/m7mad420/Matjary.git
   cd Matjary
   ```

2. Install dependencies:
   ```bash
   pnpm install
   ```

### Environment Variables

Copy the example environment files:
```bash
cp .env.example .env
```

Configure your local database, Redis, and integration keys in `.env`. For local development, sensible defaults are pre-configured to work out of the box with Docker.

### Database Setup

Start local PostgreSQL and Redis containers:
```bash
docker compose up -d postgres redis
```

Generate Prisma client and run migrations:
```bash
pnpm --filter @matjary/database prisma generate
pnpm --filter @matjary/database prisma migrate dev
```

### Running Locally

Build shared packages first:
```bash
pnpm run build:packages
```

Start all applications in development mode with hot reload:
```bash
pnpm dev
```

The apps will be available at:
- **Storefront:** [http://localhost:3000](http://localhost:3000)
- **Merchant Dashboard:** [http://localhost:3001](http://localhost:3001)
- **Platform Admin:** [http://localhost:3002](http://localhost:3002)
- **API Backend:** [http://localhost:4000](http://localhost:4000)

---

## 🧪 Testing & Quality Assurance

The codebase includes an extensive, enterprise-grade test suite covering unit, integration, and end-to-end merchant journeys:

```bash
pnpm test
```

### Test Suite Highlights (94 Passing Suites, 0 Failures)
- **Cross-Tenant Row-Level Security (RLS):** Strict isolation across products, orders, customers, and inventory.
- **Atomic Inventory Concurrency:** 40 parallel checkout requests against 10 in-stock items verifying 10 succeed, 30 fail with `InsufficientStockError`, and 0 overselling.
- **Paymob KMS & Webhook Integrity:** AES-256 envelope encryption and HMAC-SHA512 verification.
- **End-to-End Egyptian Commerce Flow:** Merchant onboarding -> Product variant creation -> COD Checkout -> WhatsApp order confirmation -> Bosta AWB creation -> Invoicing.
- **Financial & Geographical Precision:** Safe integer piaster arithmetic, 14% VAT calculations, and phone number normalization across all 27 governorates.

---

## 🚢 Deployment

### Production Build

To compile all packages and Next.js/NestJS apps:
```bash
pnpm run build:prod
```

### Production Docker Containers

```bash
docker compose -f docker-compose.prod.yml up --build -d
```

### Railway Deployment

Each application contains its own production Dockerfile and build configuration configured for zero-downtime deployment on Railway.

---

## 📚 Documentation & Resources

- [Software Requirements Specification (SRS)](file:///C:/Matjary/docs/Matjary_SRS.md) — Comprehensive functional & non-functional requirements.
- [Implementation Plan](file:///C:/Matjary/docs/Matjary_Implementation_Plan.md) — Sprint roadmap, milestones, and deliverables.
- [Help Center & Merchant Guides](file:///C:/Matjary/docs/help-center/README.md) — Merchant documentation for payments, shipping, and setup.
- [QA Verification Log](file:///C:/Matjary/docs/qa_verification_log.md) — Acceptance criteria validation logs.

---

## 📄 License

Proprietary Software. All rights reserved © 2026 Matjary Inc.  
Developed with pride for the Egyptian e-commerce ecosystem.
