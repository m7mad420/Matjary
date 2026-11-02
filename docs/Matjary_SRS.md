# Software Requirements Specification (SRS)

## Matjary — All-in-One E-Commerce Platform for Small Businesses in Egypt

| Field | Value |
|---|---|
| **Document** | Software Requirements Specification |
| **Product** | Matjary (متجري) — Multi-tenant E-Commerce SaaS |
| **Version** | 1.0 (Draft for review) |
| **Date** | 31 October 2026 |
| **Status** | Draft |
| **Standard** | Structured after IEEE 830 / ISO/IEC/IEEE 29148 |

### Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 2026-10-31 | Product Team | Initial draft |

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Overall Description](#2-overall-description)
3. [System Features & Functional Requirements](#3-system-features--functional-requirements)
4. [External Interface Requirements](#4-external-interface-requirements)
5. [Non-Functional Requirements](#5-non-functional-requirements)
6. [Data Requirements](#6-data-requirements)
7. [Key Use Cases & Process Flows](#7-key-use-cases--process-flows)
8. [Subscription Plans & Feature Matrix](#8-subscription-plans--feature-matrix)
9. [Release Scope & Roadmap](#9-release-scope--roadmap)
10. [Assumptions, Dependencies, Risks & Open Issues](#10-assumptions-dependencies-risks--open-issues)
11. [Appendices](#11-appendices)

---

## 1. Introduction

### 1.1 Purpose

This document specifies the software requirements for **Matjary**, a Software-as-a-Service (SaaS) e-commerce platform that enables small businesses in Egypt to create, operate, and grow professional online stores without coding skills or costly custom development.

It is intended to serve as the single source of truth for:

- **Product owners / business stakeholders** — to validate scope and priorities.
- **Designers (UI/UX)** — to understand user goals and flows.
- **Software engineers & architects** — to design and implement the system.
- **QA engineers** — to derive test cases and acceptance criteria.
- **Operations / DevOps** — to plan infrastructure, monitoring, and SLAs.
- **Legal / compliance** — to verify regulatory alignment.

### 1.2 Product Scope

Matjary provides merchants with a single dashboard to:

1. **Build an online store** using ready-made, mobile-first, Arabic/English themes on a free subdomain (`storename.matjary.com`) or a custom domain.
2. **Showcase products** with images, variants (size, color, etc.), categories, and pricing in EGP.
3. **Manage inventory** with stock tracking, low-stock alerts, and stock-movement history.
4. **Receive and fulfil orders** via a complete order lifecycle with Cash-on-Delivery (COD) and local online payment methods.
5. **Connect with customers through WhatsApp** — click-to-chat, automated order notifications, and order confirmation flows.
6. **Ship orders** using integrated Egyptian courier companies or self-delivery.
7. **Understand performance** with sales, product, and customer analytics.

**Business objectives**

| ID | Objective | Indicative KPI |
|---|---|---|
| BO-1 | Allow a non-technical merchant to launch a store quickly | Store live in **≤ 15 minutes** from sign-up |
| BO-2 | Make online selling affordable for Egyptian SMEs | Entry paid plan priced for micro-businesses; free trial |
| BO-3 | Reduce COD order failure & return rates | WhatsApp order confirmation adoption ≥ 60% of stores |
| BO-4 | Retain merchants | Monthly merchant churn < 5% |
| BO-5 | Scale reliably | Support 10,000+ active stores in year one |

**Out of scope (v1.0)**

- Native merchant mobile apps (iOS/Android) — the dashboard is a responsive PWA in v1.0.
- Multi-vendor marketplace (one store with many sellers).
- Cross-border selling / multi-currency checkout.
- Point-of-Sale (POS) hardware integration.
- Full accounting / ERP functionality.
- Building logistics or payment processing in-house (third-party integrations are used).

### 1.3 Definitions, Acronyms & Abbreviations

| Term | Definition |
|---|---|
| **Merchant / Store Owner** | A business subscribing to Matjary to run an online store. |
| **Staff** | A user invited by a merchant with restricted permissions. |
| **Customer / Shopper** | An end consumer purchasing from a merchant's storefront. |
| **Platform Admin** | Matjary internal employee operating the platform. |
| **Tenant** | A logically isolated store (data, settings, domain) in the multi-tenant system. |
| **Storefront** | The public, customer-facing website of a merchant's store. |
| **Dashboard** | The merchant's administration web application. |
| **SKU** | Stock Keeping Unit — a unique identifier for a product variant. |
| **Variant** | A specific combination of product options (e.g., Red / Large). |
| **COD** | Cash on Delivery. |
| **AWB** | Air Waybill — a shipment tracking number issued by a courier. |
| **WABA** | WhatsApp Business Account (Meta). |
| **WhatsApp Cloud API** | Meta's hosted API for the WhatsApp Business Platform. |
| **Template Message** | A pre-approved WhatsApp message used for business-initiated notifications. |
| **PSP** | Payment Service Provider (e.g., Paymob, Fawry, Kashier). |
| **BNPL** | Buy Now, Pay Later (e.g., valU, Sympl, Souhoola). |
| **EGP** | Egyptian Pound. |
| **VAT** | Value-Added Tax (standard rate in Egypt: 14%). |
| **ETA** | Egyptian Tax Authority. |
| **PDPL** | Egypt Personal Data Protection Law No. 151 of 2020. |
| **RTL** | Right-to-Left text direction (Arabic). |
| **PWA** | Progressive Web App. |
| **OTP** | One-Time Password. |
| **RBAC** | Role-Based Access Control. |
| **SLA** | Service Level Agreement. |
| **MVP** | Minimum Viable Product. |
| **RPO / RTO** | Recovery Point Objective / Recovery Time Objective. |

### 1.4 Requirement Conventions

- Each requirement has a unique ID in the form `FR-<MODULE>-<NNN>` (functional) or `NFR-<CATEGORY>-<NNN>` (non-functional).
- The keyword **"shall"** denotes a mandatory requirement; **"should"** denotes a desirable one; **"may"** denotes an optional one.
- **Priority** uses MoSCoW:
  - **M** — Must have (MVP / Release 1)
  - **S** — Should have (Release 2)
  - **C** — Could have (Release 3 / backlog)
  - **W** — Won't have in this version (recorded for future)

### 1.5 References

| Ref | Document |
|---|---|
| R1 | IEEE Std 830-1998 / ISO/IEC/IEEE 29148:2018 — Requirements engineering |
| R2 | Egypt Personal Data Protection Law No. 151 of 2020 and its Executive Regulations |
| R3 | Egypt Consumer Protection Law No. 181 of 2018 |
| R4 | Egypt Anti-Cyber and Information Technology Crimes Law No. 175 of 2018 |
| R5 | Egyptian Tax Authority — E-Invoice & E-Receipt system documentation |
| R6 | PCI DSS v4.0 — Payment Card Industry Data Security Standard |
| R7 | Meta WhatsApp Business Platform (Cloud API) documentation & Commerce/Business Policies |
| R8 | WCAG 2.1 — Web Content Accessibility Guidelines |
| R9 | OWASP Top 10 & OWASP ASVS |
| R10 | Integration documentation of selected PSPs (Paymob, Fawry, Kashier) and couriers (Bosta, Mylerz, Aramex, J&T Express) |

### 1.6 Document Overview

Section 2 describes the product context, users, and constraints. Section 3 lists functional requirements grouped by module. Sections 4–5 cover interfaces and quality attributes. Section 6 defines the data model. Section 7 illustrates key flows. Section 8 proposes plan packaging. Sections 9–10 cover release scope, risks, and open issues.

---

## 2. Overall Description

### 2.1 Product Perspective

Matjary is a new, self-contained, cloud-hosted, multi-tenant SaaS product. It interacts with external services for payments, shipping, messaging, email, SMS, maps, and domain/SSL management.

```mermaid
flowchart LR
    subgraph Users
        M["Merchant / Staff"]
        C["Customer / Shopper"]
        A["Platform Admin"]
    end

    subgraph Matjary["Matjary Platform"]
        D["Merchant Dashboard (PWA)"]
        S["Storefront (per tenant)"]
        AD["Admin Console"]
        API["Core API & Services"]
        DB[("Databases & Object Storage")]
    end

    subgraph External["External Services"]
        PSP["Payment Gateways (Paymob, Fawry, Kashier)"]
        SHIP["Couriers (Bosta, Mylerz, Aramex, J&T)"]
        WA["WhatsApp Cloud API (Meta)"]
        SMS["SMS / OTP Provider"]
        EMAIL["Email Provider"]
        CDN["CDN, DNS & SSL"]
        ANA["Analytics & Pixels (GA4, Meta, TikTok)"]
    end

    M --> D
    C --> S
    A --> AD
    D --> API
    S --> API
    AD --> API
    API --> DB
    API <--> PSP
    API <--> SHIP
    API <--> WA
    API --> SMS
    API --> EMAIL
    S --> CDN
    S --> ANA
```

### 2.2 Product Functions (Summary)

| # | Module | Summary |
|---|---|---|
| 1 | Onboarding & Accounts | Merchant sign-up, verification, guided store setup wizard |
| 2 | Subscription & Billing | Plans, trials, recurring billing, invoices, plan limits |
| 3 | Store Builder & Themes | Themes, drag-and-drop sections, branding, pages, domains |
| 4 | Product Catalog | Products, variants, categories, collections, media, SEO |
| 5 | Inventory | Stock tracking, adjustments, alerts, history, import/export |
| 6 | Storefront & Checkout | Browsing, search, cart, checkout, guest & account checkout |
| 7 | Payments | COD, cards, mobile wallets, Fawry, InstaPay, BNPL |
| 8 | Order Management | Order lifecycle, editing, cancellations, returns, refunds |
| 9 | Shipping & Delivery | Zones by governorate, rates, courier integration, tracking |
| 10 | WhatsApp Integration | Click-to-chat, automated notifications, COD confirmation, broadcasts |
| 11 | Customers (CRM) | Customer profiles, segments, order history, notes |
| 12 | Marketing & Promotions | Discount codes, automatic discounts, abandoned cart recovery, pixels |
| 13 | Analytics & Reports | Sales, products, customers, traffic, exports |
| 14 | Staff & Permissions | Staff invites, roles, activity log |
| 15 | Notifications | Email, SMS, WhatsApp, in-app, push |
| 16 | Settings & Localization | Store info, taxes, languages, policies, legal pages |
| 17 | Platform Administration | Tenant management, plans, support, moderation, monitoring |

### 2.3 User Classes and Characteristics

| User Class | Description | Technical Skill | Primary Device | Key Needs |
|---|---|---|---|---|
| **Merchant (Owner)** | Small business owner (fashion, cosmetics, food, handmade, electronics accessories, etc.), often currently selling via Facebook/Instagram/WhatsApp | Low–Medium | Mobile phone (primary), laptop | Fast setup, simple order handling, WhatsApp, COD, low cost, Arabic UI |
| **Staff** | Employee of merchant: order handler, inventory clerk, marketer | Low–Medium | Mobile / desktop | Limited, task-focused access |
| **Customer (Shopper)** | Egyptian consumer buying from a store | Varied (often low) | Mobile phone (majority) | Fast mobile site, Arabic, COD, trust, WhatsApp contact, order tracking |
| **Platform Admin** | Matjary operations, support, finance, and compliance staff | High | Desktop | Tenant oversight, support tools, billing, abuse handling |
| **Platform Super Admin** | Matjary technical leadership | High | Desktop | Full configuration, feature flags, audit |

### 2.4 Operating Environment

| Component | Environment |
|---|---|
| **Storefront** | Latest 2 versions of Chrome, Safari (iOS), Samsung Internet, Firefox, Edge; Android 8+ and iOS 14+; must work on low-end Android devices and 3G/4G connections |
| **Merchant Dashboard** | Responsive web app / PWA on the same browsers; optimized for both mobile (≥ 360 px width) and desktop |
| **Admin Console** | Desktop browsers (Chrome, Edge, Firefox — latest 2 versions) |
| **Hosting** | Public cloud with a region close to Egypt/MENA (e.g., Middle East or Europe regions) and a global CDN with edge presence in/near Egypt |
| **Server Runtime** | Containerized services orchestrated (e.g., Kubernetes or managed container service) — final stack per architecture document |

### 2.5 Design and Implementation Constraints

| ID | Constraint |
|---|---|
| CON-1 | The platform shall be **multi-tenant**; every data record belonging to a store shall be isolated by tenant. |
| CON-2 | The platform shall **not store, process, or transmit raw card data** on its servers; card payments shall use PSP-hosted pages, iframes, or tokenization to minimize PCI DSS scope. |
| CON-3 | Arabic (RTL) and English (LTR) shall be supported from day one across dashboard and storefront. |
| CON-4 | The default currency shall be **EGP**; prices shall support two decimal places (piasters). |
| CON-5 | WhatsApp automated messaging shall use the **official Meta WhatsApp Business Platform** (directly or via an approved Business Solution Provider). Unofficial/automation-by-scraping methods are prohibited. |
| CON-6 | Personal data processing shall comply with **PDPL (Law 151/2020)**, including consent, purpose limitation, and data-subject rights. |
| CON-7 | Phone numbers shall be the primary customer identifier on the storefront and stored in **E.164** format (e.g., `+2010XXXXXXXX`). |
| CON-8 | The system shall be accessible on low-bandwidth connections; storefront page weight shall be kept minimal (see NFR-PERF). |
| CON-9 | Third-party integrations shall be built behind provider-agnostic adapters to allow switching providers. |

### 2.6 User Documentation

- In-dashboard contextual help and tooltips (Arabic & English).
- Help Center / knowledge base with articles and short video tutorials (Arabic first).
- Onboarding checklist inside the dashboard.
- Developer/API documentation (for Release 3 public API).

### 2.7 Assumptions and Dependencies

See [Section 10](#10-assumptions-dependencies-risks--open-issues).

---

## 3. System Features & Functional Requirements

### 3.1 Merchant Onboarding & Account Management (ONB)

**Description:** Allows a merchant to sign up, verify identity, and launch a store via a guided setup wizard.

| ID | Requirement | Priority |
|---|---|---|
| FR-ONB-001 | The system shall allow merchants to sign up using mobile number + OTP, email + password, or Google sign-in. | M |
| FR-ONB-002 | The system shall verify the merchant's mobile number via OTP (SMS or WhatsApp) before the store can accept orders. | M |
| FR-ONB-003 | The system shall verify the merchant's email address via a verification link. | M |
| FR-ONB-004 | The system shall present a setup wizard collecting: store name, business category, store subdomain, logo (optional), primary language, and contact WhatsApp number. | M |
| FR-ONB-005 | The system shall validate subdomain uniqueness in real time and enforce allowed characters (`a–z`, `0–9`, `-`; 3–40 chars) and a reserved-words list. | M |
| FR-ONB-006 | The system shall auto-provision a store with a default theme, sample pages (Home, About, Contact, Policies), and default shipping/payment settings (COD enabled) upon wizard completion. | M |
| FR-ONB-007 | The system shall display an onboarding checklist (add first product, set shipping, set payment, customize theme, connect WhatsApp, launch store) with progress tracking. | M |
| FR-ONB-008 | The system should allow merchants to import products from a CSV/Excel file during onboarding. | S |
| FR-ONB-009 | The system should allow optional business verification (commercial registration / tax card / national ID upload) required to activate online payment methods. | S |
| FR-ONB-010 | The system shall support password reset via email link or mobile OTP. | M |
| FR-ONB-011 | The system shall support optional two-factor authentication (2FA) for merchant accounts (authenticator app or OTP). | S |
| FR-ONB-012 | A merchant account may own multiple stores, each with its own subscription. | C |
| FR-ONB-013 | The system shall allow merchants to close their store and request account/data deletion, with a grace period of 30 days before permanent deletion. | M |
| FR-ONB-014 | The system shall allow merchants to put the store in **maintenance / password-protected** mode before launch. | M |

### 3.2 Subscription & Billing (SUB)

**Description:** Manages plans, free trials, recurring payments, plan limits, and merchant invoices.

| ID | Requirement | Priority |
|---|---|---|
| FR-SUB-001 | The system shall provide a free trial (default 14 days, configurable by admin) without requiring payment details. | M |
| FR-SUB-002 | The system shall support multiple subscription plans with configurable price, billing cycle (monthly, quarterly, annual), feature flags, and usage limits (products, staff, orders, WhatsApp messages, storage). | M |
| FR-SUB-003 | The system shall collect subscription payments in EGP through cards, mobile wallets, and Fawry reference codes via an integrated PSP. | M |
| FR-SUB-004 | The system shall support automatic recurring billing for saved cards and manual renewal reminders for non-recurring methods (wallets, Fawry). | M |
| FR-SUB-005 | The system shall send renewal reminders 7, 3, and 1 day(s) before expiry via email, WhatsApp, and in-app notification. | M |
| FR-SUB-006 | The system shall apply a grace period (default 7 days) after a failed/missed payment, after which the storefront is suspended (shows "store temporarily unavailable") while merchant data is retained. | M |
| FR-SUB-007 | The system shall allow upgrades (effective immediately, prorated) and downgrades (effective at end of the current cycle). | M |
| FR-SUB-008 | The system shall enforce plan limits and display clear upgrade prompts when a limit is reached. | M |
| FR-SUB-009 | The system shall generate a tax-compliant invoice for each subscription payment, downloadable as PDF, including 14% VAT where applicable. | M |
| FR-SUB-010 | The system should support coupon codes and referral credits for subscriptions. | S |
| FR-SUB-011 | The system should support paid add-ons (e.g., extra WhatsApp message bundles, extra staff seats, premium themes). | S |
| FR-SUB-012 | The system should integrate with ETA e-invoicing for Matjary's own subscription invoices. | S |

### 3.3 Store Builder, Themes & Content (STB)

**Description:** Enables merchants to design and brand their storefront without code.

| ID | Requirement | Priority |
|---|---|---|
| FR-STB-001 | The system shall provide at least 5 professionally designed, mobile-first, RTL/LTR-compatible themes in MVP, categorized by industry. | M |
| FR-STB-002 | The system shall provide a visual editor with live preview (mobile/desktop toggle) to add, remove, reorder, and configure homepage sections (hero banner, slider, featured products, collections, testimonials, image-with-text, video, FAQ, newsletter, WhatsApp CTA). | M |
| FR-STB-003 | The system shall allow branding customization: logo, favicon, color palette, fonts (Arabic-capable font set), button styles. | M |
| FR-STB-004 | The system shall allow merchants to create and edit static pages (About, Contact, FAQ, custom) via a rich-text editor. | M |
| FR-STB-005 | The system shall provide auto-generated legal page templates (Privacy Policy, Terms of Service, Return & Exchange Policy, Shipping Policy) in Arabic and English that merchants can edit. | M |
| FR-STB-006 | The system shall allow management of header and footer navigation menus (nested up to 2 levels). | M |
| FR-STB-007 | The system shall provide each store a free subdomain `<store>.matjary.com` with automatic SSL. | M |
| FR-STB-008 | The system shall allow connecting a custom domain (CNAME/A record) with step-by-step DNS instructions, DNS verification, and automatic SSL certificate issuance/renewal. | M |
| FR-STB-009 | The system should allow purchasing a domain from within the dashboard via a registrar integration. | C |
| FR-STB-010 | The system shall allow saving theme changes as draft and publishing them; it should keep version history with rollback (last 10 versions). | S |
| FR-STB-011 | The system shall allow announcement bars and pop-ups (e.g., promotions, newsletter sign-up). | S |
| FR-STB-012 | The system should allow advanced users (higher plans) to inject custom CSS and verified scripts in designated slots. | C |
| FR-STB-013 | The system should allow a simple blog module for SEO content. | C |

### 3.4 Product Catalog (CAT)

**Description:** Enables merchants to create and organize products.

| ID | Requirement | Priority |
|---|---|---|
| FR-CAT-001 | The system shall allow creating products with: title (AR/EN), description (rich text, AR/EN), price, compare-at price, cost price (private), SKU, barcode, weight, status (active, draft, archived), and tags. | M |
| FR-CAT-002 | The system shall support up to 3 option types per product (e.g., Size, Color, Material) and generate variants automatically, each with its own price, SKU, stock, image, and weight. | M |
| FR-CAT-003 | The system shall support up to 10 images per product (configurable by plan) with drag-to-reorder, alt text, automatic compression, WebP conversion, and responsive resizing. | M |
| FR-CAT-004 | The system should support one product video (upload or YouTube link). | S |
| FR-CAT-005 | The system shall support hierarchical categories (up to 3 levels) and manual collections. | M |
| FR-CAT-006 | The system should support automated (smart) collections based on rules (tag, price, category, discount). | S |
| FR-CAT-007 | The system shall allow SEO fields per product/category: URL slug, meta title, meta description, and generate structured data (schema.org Product). | M |
| FR-CAT-008 | The system shall support bulk actions: activate/deactivate, delete, change category, adjust prices (fixed or %), and apply tags. | M |
| FR-CAT-009 | The system shall support product import/export via CSV/Excel with a downloadable template, validation report, and image URL import. | M |
| FR-CAT-010 | The system shall allow product duplication. | M |
| FR-CAT-011 | The system should support digital products (downloadable files) and service-type products (no shipping). | C |
| FR-CAT-012 | The system should support product customization fields (e.g., engraving text, file upload by customer). | C |
| FR-CAT-013 | The system shall allow merchants to mark products as "Featured", "New", or "Best Seller" badges. | S |
| FR-CAT-014 | The system should support related / upsell / cross-sell products (manual and automatic). | S |
| FR-CAT-015 | The system should support product reviews and ratings with merchant moderation. | S |
| FR-CAT-016 | The system could offer AI-assisted generation of product descriptions in Arabic and English. | C |
| FR-CAT-017 | The system should support a product feed export (Meta Catalog, Google Merchant Center). | S |

### 3.5 Inventory Management (INV)

**Description:** Tracks stock levels and movements for products and variants.

| ID | Requirement | Priority |
|---|---|---|
| FR-INV-001 | The system shall allow enabling/disabling inventory tracking per product/variant. | M |
| FR-INV-002 | The system shall automatically decrement stock when an order is placed (reservation) and restore it when an order is cancelled or a return is restocked. | M |
| FR-INV-003 | The system shall prevent overselling by validating stock atomically at checkout, unless "continue selling when out of stock" (backorder) is enabled for that item. | M |
| FR-INV-004 | The system shall display "Out of stock" on the storefront and optionally hide out-of-stock products (merchant setting). | M |
| FR-INV-005 | The system shall allow manual stock adjustments with a mandatory reason (received, damaged, correction, returned, other). | M |
| FR-INV-006 | The system shall keep an immutable stock-movement history (date, user, change, reason, related order). | M |
| FR-INV-007 | The system shall send low-stock alerts (in-app, email, WhatsApp) when stock falls below a per-item or global threshold. | M |
| FR-INV-008 | The system shall support bulk stock updates via CSV import and inline editing in the inventory list. | M |
| FR-INV-009 | The system should support multiple stock locations (e.g., warehouse, shop) per store. | C |
| FR-INV-010 | The system should provide an inventory valuation report (stock × cost price). | S |
| FR-INV-011 | The system should support "Notify me when available" back-in-stock requests from customers (via WhatsApp/email). | S |
| FR-INV-012 | The system shall release reserved stock for unpaid online-payment orders after a configurable timeout (default 30 minutes). | M |

### 3.6 Storefront & Shopping Experience (STF)

**Description:** The customer-facing website of each store.

| ID | Requirement | Priority |
|---|---|---|
| FR-STF-001 | The storefront shall be fully responsive, mobile-first, and render correctly in Arabic (RTL) and English (LTR), with a language switcher if both are enabled. | M |
| FR-STF-002 | The storefront shall provide: home page, category/collection pages, product page, search results, cart, checkout, order confirmation, order tracking, static pages, and 404 page. | M |
| FR-STF-003 | The storefront shall provide product search with Arabic-aware matching (normalizing alef/hamza variants, taa marbuta/haa, and diacritics) and typo tolerance. | M |
| FR-STF-004 | The storefront shall support filtering (price, category, variant options, availability) and sorting (newest, price, best-selling). | M |
| FR-STF-005 | The product page shall display image gallery with zoom, variant selector with dynamic price/stock/image, quantity selector, "Add to cart", "Buy now", and "Order via WhatsApp" buttons. | M |
| FR-STF-006 | The storefront shall show a floating WhatsApp chat button linking to the merchant's WhatsApp number with a pre-filled message (configurable). | M |
| FR-STF-007 | The cart shall persist for at least 30 days for guests (browser storage) and indefinitely for logged-in customers. | M |
| FR-STF-008 | The storefront shall allow **guest checkout** with name, mobile number, and address only (email optional). | M |
| FR-STF-009 | The storefront should allow optional customer accounts with mobile OTP login, order history, saved addresses, and wishlist. | S |
| FR-STF-010 | The storefront shall allow customers to track orders by order number + mobile number without logging in. | M |
| FR-STF-011 | The storefront shall generate SEO-friendly URLs, sitemap.xml, robots.txt, canonical tags, Open Graph/Twitter cards, and hreflang tags for bilingual stores. | M |
| FR-STF-012 | The storefront should support a "Quick view" and sticky "Add to cart" bar on mobile. | S |
| FR-STF-013 | The storefront shall display trust elements configurable by the merchant (COD available, return policy, secure payments, delivery time). | M |
| FR-STF-014 | The storefront shall comply with cookie/consent requirements, showing a consent banner when marketing pixels are enabled. | M |

### 3.7 Checkout & Payments (PAY)

**Description:** Converts carts into orders and collects payments using Egypt-relevant methods.

| ID | Requirement | Priority |
|---|---|---|
| FR-PAY-001 | The checkout shall be a single-page, mobile-optimized flow capturing: full name, mobile number (Egyptian format validated), optional email, governorate, city/area, address details (street, building, floor, apartment, landmark), shipping method, payment method, and order notes. | M |
| FR-PAY-002 | Governorate and city/area shall be selectable from a maintained list covering all 27 Egyptian governorates, in Arabic and English. | M |
| FR-PAY-003 | The checkout shall display an itemized summary: subtotal, discounts, shipping fee, COD fee (if any), taxes (if enabled), and grand total in EGP. | M |
| FR-PAY-004 | The system shall support **Cash on Delivery (COD)** with optional COD fee, minimum/maximum order value limits, and governorate-level availability. | M |
| FR-PAY-005 | The system shall support online card payments (Visa, Mastercard, Meeza) via an integrated PSP (e.g., Paymob, Kashier) using hosted/iframe checkout and 3-D Secure. | M |
| FR-PAY-006 | The system shall support **mobile wallets** (Vodafone Cash, Orange Cash, Etisalat/e& Cash, WE Pay, etc.) via PSP integration. | M |
| FR-PAY-007 | The system shall support **Fawry** pay-at-outlet reference codes with configurable expiry. | S |
| FR-PAY-008 | The system shall support **InstaPay / bank transfer** as a manual method: show the merchant's InstaPay address/IBAN, allow customer to upload a payment receipt, and let the merchant confirm payment manually. | M |
| FR-PAY-009 | The system should support **BNPL / installments** (e.g., valU, Sympl, Souhoola, bank installments) through PSP integration. | S |
| FR-PAY-010 | Merchants shall be able to connect their **own PSP account** (API keys) so that funds settle directly to them; the system shall validate credentials upon connection. | M |
| FR-PAY-011 | The system could offer a Matjary-managed payment facility (aggregated merchant account with payouts) subject to regulatory approval. | C |
| FR-PAY-012 | The system shall process PSP webhooks/callbacks idempotently, verify their HMAC/signatures, and reconcile payment status (pending, paid, failed, refunded, partially refunded). | M |
| FR-PAY-013 | The system shall support partial deposit for COD orders (e.g., pay shipping fee online, rest on delivery) as a configurable option to reduce fake orders. | S |
| FR-PAY-014 | The system shall support full and partial refunds for online payments via PSP API where supported, otherwise record manual refunds. | M |
| FR-PAY-015 | The system shall apply anti-fraud controls at checkout: rate limiting, CAPTCHA on suspicious activity, phone-number blocklist per store, and order-velocity rules. | M |
| FR-PAY-016 | The system should allow optional OTP verification of the customer's mobile number at checkout (merchant setting) for COD orders. | S |
| FR-PAY-017 | The system shall allow merchants to set minimum order value and enable/disable each payment method. | M |

### 3.8 Order Management (ORD)

**Description:** Manages the complete order lifecycle.

| ID | Requirement | Priority |
|---|---|---|
| FR-ORD-001 | The system shall create an order with a unique, human-readable, store-scoped order number (e.g., `#1001`) upon checkout completion. | M |
| FR-ORD-002 | The system shall manage the order status lifecycle defined in [Section 7.3](#73-order-status-lifecycle), with separate **payment status** and **fulfilment status**. | M |
| FR-ORD-003 | The system shall notify the merchant of new orders in real time (in-app, push notification, email, and optional WhatsApp). | M |
| FR-ORD-004 | The system shall provide an order list with search (order no., customer name, phone), filters (status, payment method, date, governorate, source), and bulk actions (confirm, print, ship, export, change status). | M |
| FR-ORD-005 | The order detail view shall show items, customer details, address, payment info, shipping info, timeline/history, internal notes, and WhatsApp quick-contact button. | M |
| FR-ORD-006 | The system shall allow editing orders before shipment (add/remove items, change quantities, apply discount, change shipping fee/address) with automatic recalculation and inventory adjustment. | M |
| FR-ORD-007 | The system shall allow merchants to create **manual orders** (e.g., orders received via WhatsApp, Instagram, phone) from the dashboard, selecting the order source. | M |
| FR-ORD-008 | The system shall allow order cancellation with reason, restocking items and triggering refunds where applicable. | M |
| FR-ORD-009 | The system shall generate printable invoices/packing slips (A4 and thermal 80 mm) with store logo, in Arabic/English. | M |
| FR-ORD-010 | The system shall support returns & exchanges: create a return request, select items/reasons, approve/reject, restock, refund or exchange. | S |
| FR-ORD-011 | The system shall record a full, immutable order timeline (status changes, edits, notes, messages, user who acted, timestamp). | M |
| FR-ORD-012 | The system shall track COD collection status (collected by courier, settled to merchant) per order. | S |
| FR-ORD-013 | The system shall flag high-risk orders (e.g., customer with prior refused deliveries, blocklisted phone, unusual quantity) with a risk indicator. | S |
| FR-ORD-014 | The system shall allow exporting orders to CSV/Excel with selectable columns. | M |
| FR-ORD-015 | The system should support order tags and assignment of orders to staff members. | S |
| FR-ORD-016 | The system should allow customers to request cancellation from the tracking page before the order is shipped. | S |

### 3.9 Shipping & Delivery (SHP)

**Description:** Defines shipping rates and integrates with Egyptian couriers.

| ID | Requirement | Priority |
|---|---|---|
| FR-SHP-001 | The system shall allow defining shipping zones by governorate (and optionally city/area) with flat rates per zone. | M |
| FR-SHP-002 | The system shall support rate rules: free shipping above an order value, weight-based rates, and per-item surcharges. | M |
| FR-SHP-003 | The system shall allow setting estimated delivery time per zone displayed at checkout. | M |
| FR-SHP-004 | The system shall support **self-delivery** (merchant's own delivery) and **store pickup** methods. | M |
| FR-SHP-005 | The system shall integrate with at least one Egyptian courier in MVP (e.g., Bosta) and additional couriers in later releases (Mylerz, Aramex, J&T Express, etc.) via a courier adapter interface. | M |
| FR-SHP-006 | Merchants shall connect their own courier account (API key) and create shipments from an order (single or bulk) with auto-filled details, COD amount, package size, and notes. | M |
| FR-SHP-007 | The system shall retrieve and store the AWB/tracking number and allow printing courier shipping labels (single and bulk). | M |
| FR-SHP-008 | The system shall receive courier status updates (webhooks or polling) and update order fulfilment status automatically (picked up, in transit, out for delivery, delivered, failed attempt, returned). | M |
| FR-SHP-009 | The system shall display tracking status on the customer tracking page and send notifications on key events (shipped, out for delivery, delivered). | M |
| FR-SHP-010 | The system should request pickups from couriers through the dashboard. | S |
| FR-SHP-011 | The system could provide real-time rate comparison between connected couriers. | C |
| FR-SHP-012 | The system should support partial fulfilment (shipping some items of an order separately). | S |

### 3.10 WhatsApp Integration (WAP)

**Description:** Enables merchants to communicate with customers through WhatsApp — Matjary's core differentiator.

**Tiers of integration**

| Tier | Mechanism | Cost to merchant | Plans |
|---|---|---|---|
| **Basic** | `wa.me` click-to-chat links with pre-filled messages (no API) | Free | All plans |
| **Automated** | WhatsApp Cloud API via Matjary as Tech Provider/BSP, using merchant's own WABA connected through Meta **Embedded Signup** | Meta messaging fees + plan quota | Mid/high plans |

| ID | Requirement | Priority |
|---|---|---|
| FR-WAP-001 | The system shall allow the merchant to configure a WhatsApp contact number used for click-to-chat buttons on the storefront. | M |
| FR-WAP-002 | The storefront shall offer an "Order via WhatsApp" button that opens WhatsApp with a pre-filled message containing product name, variant, quantity, price, and product link. | M |
| FR-WAP-003 | The system should allow a **WhatsApp checkout mode** where the full cart summary and customer details are sent to the merchant's WhatsApp and a corresponding order is created in the dashboard with status "Pending (WhatsApp)". | S |
| FR-WAP-004 | The system shall allow merchants to connect their WhatsApp Business Account via Meta Embedded Signup, including phone number registration and display-name approval status. | M |
| FR-WAP-005 | The system shall send automated, template-based WhatsApp notifications to customers on order events: order placed, order confirmed, shipped (with tracking link), out for delivery, delivered, cancelled. Each notification shall be individually toggleable by the merchant. | M |
| FR-WAP-006 | The system shall support **COD order confirmation**: send an interactive message with "Confirm" / "Cancel" quick-reply buttons; the customer's reply shall update the order status automatically. Unanswered orders shall be flagged after a configurable time. | M |
| FR-WAP-007 | The system shall provide a library of pre-built, Meta-compliant message templates in Arabic and English, with variables (customer name, order number, total, tracking link), and submit them for Meta approval, displaying approval status. | M |
| FR-WAP-008 | The system shall allow merchants to create custom templates (marketing, utility) subject to Meta approval. | S |
| FR-WAP-009 | The system should provide a **shared team inbox** in the dashboard for two-way WhatsApp conversations, linked to customer profile and order history, with assignment to staff and quick replies. | S |
| FR-WAP-010 | The system should send **abandoned cart recovery** messages via WhatsApp to customers who entered their phone number and gave marketing consent. | S |
| FR-WAP-011 | The system should allow **broadcast campaigns** to opted-in customer segments with scheduling, and report delivery/read/click metrics. | S |
| FR-WAP-012 | The system shall record message delivery statuses (sent, delivered, read, failed) and display them on the order timeline. | M |
| FR-WAP-013 | The system shall enforce WhatsApp opt-in: capture explicit consent at checkout for marketing messages, honor opt-out keywords (e.g., "STOP", "إيقاف"), and never send marketing messages to opted-out customers. | M |
| FR-WAP-014 | The system shall meter WhatsApp messages per store against plan quotas and display usage and estimated costs. | M |
| FR-WAP-015 | The system could sync the product catalog to a WhatsApp Business catalog (Meta Commerce Manager). | C |
| FR-WAP-016 | The system could provide a simple WhatsApp chatbot (auto-replies for order status, store hours, FAQs). | C |
| FR-WAP-017 | The system should notify merchants of new orders and low-stock alerts on their own WhatsApp number. | S |

### 3.11 Customer Management / CRM (CRM)

| ID | Requirement | Priority |
|---|---|---|
| FR-CRM-001 | The system shall automatically create/update a customer record on every order, deduplicated by normalized mobile number per store. | M |
| FR-CRM-002 | The customer profile shall show contact details, addresses, total orders, total spent, average order value, last order date, order history, notes, tags, and marketing consent status. | M |
| FR-CRM-003 | The system shall support search, filter, and export of customers. | M |
| FR-CRM-004 | The system should support customer segments (e.g., new, repeat, VIP, inactive > 60 days, refused-delivery) for marketing. | S |
| FR-CRM-005 | The system shall allow blocking a customer phone number from placing COD orders (store-level blocklist). | M |
| FR-CRM-006 | The system shall support importing customers via CSV (with consent attestation). | S |
| FR-CRM-007 | The system shall support data-subject requests (access, correction, deletion) for customer personal data in line with PDPL. | M |
| FR-CRM-008 | The system could provide a loyalty points program. | C |

### 3.12 Marketing & Promotions (MKT)

| ID | Requirement | Priority |
|---|---|---|
| FR-MKT-001 | The system shall support discount codes: percentage, fixed amount, free shipping; with conditions (minimum order, specific products/categories, customer eligibility), usage limits (total, per customer), and validity dates. | M |
| FR-MKT-002 | The system should support automatic discounts (no code), including "Buy X Get Y" and tiered quantity discounts. | S |
| FR-MKT-003 | The system should provide abandoned checkout tracking and recovery (WhatsApp/email) with configurable delays. | S |
| FR-MKT-004 | The system shall support integration of tracking pixels: Meta Pixel (+ Conversions API), Google Analytics 4, Google Ads, TikTok Pixel, Snapchat Pixel — with standard e-commerce events (ViewContent, AddToCart, InitiateCheckout, Purchase). | M |
| FR-MKT-005 | The system should support newsletter sign-up collection and export. | S |
| FR-MKT-006 | The system could offer email marketing campaigns. | C |
| FR-MKT-007 | The system should allow social sharing buttons on product pages. | S |
| FR-MKT-008 | The system could support affiliate/influencer tracking links with commission reports. | C |

### 3.13 Analytics & Reports (ANL)

| ID | Requirement | Priority |
|---|---|---|
| FR-ANL-001 | The dashboard home shall display key metrics for a selectable period: total sales, number of orders, average order value, visitors, conversion rate, and comparison with the previous period. | M |
| FR-ANL-002 | The system shall provide sales reports by day/week/month, by product, by category, by payment method, and by governorate. | M |
| FR-ANL-003 | The system shall provide order-funnel metrics: sessions → add-to-cart → checkout → purchase. | S |
| FR-ANL-004 | The system shall provide COD performance reports: confirmation rate, delivery success rate, refusal/return rate, by governorate and courier. | S |
| FR-ANL-005 | The system shall provide top products, low performers, and inventory reports. | M |
| FR-ANL-006 | The system shall provide customer reports: new vs. returning, top customers, retention. | S |
| FR-ANL-007 | The system should provide profit reports using cost price (gross margin). | S |
| FR-ANL-008 | All reports shall be exportable to CSV/Excel; reports shall use the store's time zone (default `Africa/Cairo`). | M |
| FR-ANL-009 | The system should provide traffic source analytics (direct, social, search, referral, campaigns via UTM). | S |

### 3.14 Staff Accounts & Permissions (ACC)

| ID | Requirement | Priority |
|---|---|---|
| FR-ACC-001 | The merchant (owner) shall be able to invite staff by email or mobile number, subject to plan limits. | M |
| FR-ACC-002 | The system shall provide predefined roles: **Owner**, **Admin**, **Order Manager**, **Inventory Manager**, **Marketing**, **Support Agent**, plus custom roles with granular permissions (view/create/edit/delete per module). | M |
| FR-ACC-003 | The system shall restrict sensitive actions (billing, payment settings, store deletion, staff management, data export) to Owner/Admin by default. | M |
| FR-ACC-004 | The system shall log all staff actions in an activity log (who, what, when, before/after values for key fields) viewable by the owner. | M |
| FR-ACC-005 | The owner shall be able to deactivate staff instantly, terminating active sessions. | M |
| FR-ACC-006 | The system shall allow transferring store ownership to another verified user. | S |

### 3.15 Notifications (NTF)

| ID | Requirement | Priority |
|---|---|---|
| FR-NTF-001 | The system shall support notification channels: in-app, web push (PWA), email, SMS, and WhatsApp. | M |
| FR-NTF-002 | Merchants shall configure which events notify them and through which channels. | M |
| FR-NTF-003 | Merchants shall be able to customize customer-facing notification content (email/SMS; WhatsApp within approved templates) in Arabic and English. | S |
| FR-NTF-004 | The system shall send customer notifications in the language used during checkout. | M |
| FR-NTF-005 | The system shall implement fallback: if a WhatsApp message fails, optionally send SMS (merchant setting). | S |
| FR-NTF-006 | The system shall queue and retry failed notifications with exponential backoff and record final status. | M |

### 3.16 Store Settings & Localization (SET)

| ID | Requirement | Priority |
|---|---|---|
| FR-SET-001 | The system shall allow configuring store profile: name, logo, contact email, phone, WhatsApp, address, social media links, and business hours. | M |
| FR-SET-002 | The system shall allow selecting store languages (Arabic, English, or both) and the default language. | M |
| FR-SET-003 | The system shall allow tax settings: prices inclusive/exclusive of VAT, tax rate (default 14%), tax registration number display on invoices, and tax-exempt products. | M |
| FR-SET-004 | The system shall allow configuring order number prefix/starting number, checkout fields (required/optional/hidden), and order notes. | S |
| FR-SET-005 | The system shall support numerals display preference (Western Arabic `123` or Eastern Arabic `١٢٣`) for the Arabic storefront. | S |
| FR-SET-006 | The system should support ETA e-receipt/e-invoice integration for merchants registered with the ETA. | C |
| FR-SET-007 | The system shall provide a data export of all store data (products, orders, customers) on request (data portability). | M |

### 3.17 Platform Administration (ADM)

**Description:** Internal console for Matjary staff.

| ID | Requirement | Priority |
|---|---|---|
| FR-ADM-001 | The admin console shall list all stores/tenants with search and filters (plan, status, creation date, GMV, country/governorate, category). | M |
| FR-ADM-002 | Admins shall be able to view store details, suspend/reactivate stores, extend trials, change plans, and apply credits — each action requiring a reason and being audited. | M |
| FR-ADM-003 | Admins shall manage plans, pricing, feature flags, limits, and add-ons without code deployment. | M |
| FR-ADM-004 | The console shall provide platform metrics: active stores, trials, conversions, MRR, churn, GMV, orders, WhatsApp usage and cost. | M |
| FR-ADM-005 | Support staff should be able to **impersonate** a merchant dashboard in read-only mode, only with the merchant's explicit time-boxed consent, with full audit logging. | S |
| FR-ADM-006 | The console shall support content moderation: review flagged stores/products, enforce acceptable-use policy (prohibited items such as weapons, drugs, counterfeit goods), and take down content. | M |
| FR-ADM-007 | The console shall manage themes, templates, global WhatsApp template library, governorates/cities list, and courier/PSP integration configs. | M |
| FR-ADM-008 | The console should integrate a support ticketing / live chat tool and display merchant context. | S |
| FR-ADM-009 | The console shall support platform-wide announcements to merchants (in-app banners, email). | S |
| FR-ADM-010 | Admin access shall require SSO or 2FA, IP allow-listing (optional), and RBAC (Support, Finance, Compliance, Super Admin). | M |
| FR-ADM-011 | The console shall manage subscription payments, failed payments, refunds, and invoice records. | M |

### 3.18 Integrations & Public API (INT)

| ID | Requirement | Priority |
|---|---|---|
| FR-INT-001 | The system shall implement provider-agnostic adapters for payments, shipping, SMS, email, and WhatsApp. | M |
| FR-INT-002 | The system should provide outgoing webhooks for key events (order created/updated, product updated, customer created) for merchant integrations. | C |
| FR-INT-003 | The system could provide a documented public REST API with API keys / OAuth 2.0 scopes and rate limits. | C |
| FR-INT-004 | The system should integrate with Google Sheets export for orders (popular with Egyptian SMEs). | C |
| FR-INT-005 | The system could provide an app marketplace for third-party extensions. | W |

---

## 4. External Interface Requirements

### 4.1 User Interfaces

| ID | Requirement |
|---|---|
| UI-001 | All interfaces shall support Arabic (RTL, default) and English (LTR) with mirrored layouts, Arabic-optimized typography, and correct bidirectional text rendering for mixed content (e.g., Arabic text with phone numbers/SKUs). |
| UI-002 | The merchant dashboard shall be mobile-first: every core task (add product, process order, reply on WhatsApp, view sales) shall be fully completable on a 360 px-wide screen. |
| UI-003 | The dashboard shall use a consistent design system (components, spacing, colors, icons) with light mode (dark mode optional, C). |
| UI-004 | Navigation shall include: Home, Orders, Products, Inventory, Customers, WhatsApp/Inbox, Marketing, Analytics, Online Store (Themes, Pages, Domains), Settings, and Plan & Billing. |
| UI-005 | Empty states shall guide users with a clear next action and help link. |
| UI-006 | Errors shall be shown inline, in plain language (Arabic/English), with guidance on resolution; no raw technical errors shall be displayed. |
| UI-007 | Destructive actions shall require confirmation; bulk destructive actions shall require typing a confirmation or show item count. |
| UI-008 | Forms shall autosave drafts where data loss is likely (product editor, page editor). |
| UI-009 | Prices shall be formatted per locale (e.g., `1,250.00 ج.م` / `EGP 1,250.00`); dates shall use the store's time zone and locale format. |

### 4.2 Hardware Interfaces

| ID | Requirement |
|---|---|
| HW-001 | The system shall support printing invoices/packing slips/labels on standard A4/A6 printers and 80 mm thermal printers via the browser print dialog. |
| HW-002 | The dashboard should support barcode scanning via device camera (mobile) or USB scanner (keyboard input) for product lookup and stock adjustments. (S) |
| HW-003 | The PWA shall access device camera/gallery for product image uploads on mobile. |

### 4.3 Software Interfaces

| Interface | Purpose | Protocol / Notes | Priority |
|---|---|---|---|
| **Paymob** | Cards, wallets, Meeza, BNPL, kiosk | REST API, hosted checkout/iframe, HMAC-signed callbacks | M |
| **Kashier** | Alternative card/wallet PSP | REST API, hosted checkout, signed webhooks | S |
| **Fawry (FawryPay)** | Reference-code and card payments | REST API, signed callbacks | S |
| **Bosta** | Courier: shipment creation, AWB, tracking, COD | REST API, webhooks | M |
| **Mylerz / Aramex / J&T Express** | Additional couriers | REST/SOAP APIs, webhooks/polling | S |
| **Meta WhatsApp Cloud API** | Messaging, templates, Embedded Signup, webhooks | Graph API (HTTPS/JSON), webhook signature verification | M |
| **SMS gateway** (local Egyptian provider or global e.g., Twilio/Vonage) | OTP & fallback notifications | REST API; sender ID registration in Egypt | M |
| **Email service** (e.g., Amazon SES, SendGrid, Postmark) | Transactional emails | SMTP/REST; SPF, DKIM, DMARC configured | M |
| **CDN / DNS / SSL** (e.g., Cloudflare, Let's Encrypt) | Edge caching, custom domains, automatic certificates | ACME protocol, DNS APIs | M |
| **Object storage** (S3-compatible) | Product images, files, exports | HTTPS, signed URLs | M |
| **Image processing** | Resize, compress, WebP/AVIF | On-the-fly or upload-time processing | M |
| **Google Analytics 4 / Meta Pixel & CAPI / TikTok Pixel** | Merchant marketing analytics | Client scripts + server-side events | M |
| **Google Merchant Center / Meta Catalog** | Product feeds | XML/CSV feed URLs | S |
| **Google Maps / Places API** | Optional address autocomplete & pin location | JS SDK / REST | C |
| **Error tracking & APM** (e.g., Sentry, Datadog, OpenTelemetry) | Monitoring | SDKs | M |
| **ETA E-Invoice / E-Receipt API** | Tax compliance | REST, digital signature | C |

### 4.4 Communication Interfaces

| ID | Requirement |
|---|---|
| COM-001 | All client–server and server–third-party communication shall use HTTPS with TLS 1.2 or higher (TLS 1.3 preferred); HSTS shall be enabled. |
| COM-002 | Internal APIs shall be REST (JSON) and/or GraphQL; real-time dashboard updates (new orders, inbox messages) shall use WebSockets or Server-Sent Events. |
| COM-003 | All incoming webhooks shall be authenticated (signature/HMAC verification, secret tokens) and processed idempotently through a durable queue. |
| COM-004 | Outgoing emails shall be authenticated with SPF, DKIM, and DMARC; merchants on custom domains may optionally verify their own sending domain (S). |
| COM-005 | Web push notifications shall use the standard Web Push protocol (VAPID). |

---

## 5. Non-Functional Requirements

### 5.1 Performance

| ID | Requirement |
|---|---|
| NFR-PERF-001 | Storefront pages shall achieve Core Web Vitals "Good" thresholds on mobile at the 75th percentile: **LCP ≤ 2.5 s**, **INP ≤ 200 ms**, **CLS ≤ 0.1**, measured on a mid-range Android device over 4G. |
| NFR-PERF-002 | Storefront initial page weight (excluding product images below the fold) should be ≤ 500 KB compressed; images shall be lazy-loaded and served in responsive sizes and modern formats. |
| NFR-PERF-003 | Core API endpoints shall respond within **p95 ≤ 300 ms** and **p99 ≤ 1 s** under normal load (excluding third-party call latency). |
| NFR-PERF-004 | Checkout order placement (excluding external payment redirection) shall complete within **2 s** at p95. |
| NFR-PERF-005 | Dashboard pages shall become interactive within **3 s** on 4G mobile. |
| NFR-PERF-006 | Storefront search results shall return within **500 ms** at p95 for catalogs up to 10,000 products. |
| NFR-PERF-007 | New-order notifications shall reach the merchant dashboard within **5 s** of order placement. |
| NFR-PERF-008 | Bulk import shall process 5,000 product rows within 5 minutes as a background job with progress indication. |

### 5.2 Scalability & Capacity

| ID | Requirement |
|---|---|
| NFR-SCAL-001 | The architecture shall support **10,000 active stores** in year one and scale horizontally to **100,000** stores without re-architecture. |
| NFR-SCAL-002 | The system shall support up to **50,000 products** per store (plan-dependent) and **1,000 orders/minute** platform-wide at peak. |
| NFR-SCAL-003 | The system shall handle seasonal peaks (Ramadan, Eid, White Friday, back-to-school) of **5× average traffic** via auto-scaling. |
| NFR-SCAL-004 | One tenant's traffic spike shall not degrade other tenants' performance (per-tenant rate limiting, noisy-neighbor protection). |

### 5.3 Availability & Reliability

| ID | Requirement |
|---|---|
| NFR-AVL-001 | Storefront and checkout availability shall be **≥ 99.9%** monthly (≤ ~43 min downtime/month), excluding scheduled maintenance. |
| NFR-AVL-002 | The dashboard availability shall be **≥ 99.5%** monthly. |
| NFR-AVL-003 | Scheduled maintenance shall be announced ≥ 48 hours in advance and performed in low-traffic windows (e.g., 03:00–06:00 Cairo time). |
| NFR-AVL-004 | Data backups shall be taken continuously (point-in-time recovery) with daily snapshots retained for 30 days; **RPO ≤ 15 minutes**, **RTO ≤ 4 hours**. |
| NFR-AVL-005 | Backups shall be stored encrypted in a separate location/region and restore drills performed at least quarterly. |
| NFR-AVL-006 | Failure of a third-party provider (PSP, courier, WhatsApp) shall not prevent order placement; affected operations shall be queued and retried, and COD shall remain available. |
| NFR-AVL-007 | Storefront product and category pages should remain viewable from CDN cache during backend degradation (stale-while-revalidate). |

### 5.4 Security

| ID | Requirement |
|---|---|
| NFR-SEC-001 | Passwords shall be hashed with a modern adaptive algorithm (Argon2id or bcrypt with appropriate cost). |
| NFR-SEC-002 | Authentication shall use secure, HttpOnly, SameSite cookies or short-lived tokens with refresh rotation; sessions shall expire after inactivity (dashboard: 7 days "remember me", 12 h otherwise; admin: 1 h). |
| NFR-SEC-003 | The system shall enforce strict **tenant isolation** at the data-access layer (tenant-scoped queries and/or row-level security); automated tests shall verify no cross-tenant data access. |
| NFR-SEC-004 | Authorization shall be enforced server-side for every request using RBAC. |
| NFR-SEC-005 | The system shall protect against OWASP Top 10 risks (injection, XSS, CSRF, SSRF, broken access control, etc.); merchant-provided HTML/CSS shall be sanitized. |
| NFR-SEC-006 | Data in transit shall be encrypted with TLS 1.2+; data at rest (databases, backups, object storage) shall be encrypted with AES-256. |
| NFR-SEC-007 | Secrets (PSP keys, courier keys, WhatsApp tokens) shall be encrypted at rest using a key management service and never exposed to the client or logs. |
| NFR-SEC-008 | The system shall implement rate limiting and bot protection on login, OTP, checkout, and search endpoints; OTP attempts shall be limited (e.g., 5 attempts / 15 min). |
| NFR-SEC-009 | The system shall maintain tamper-evident audit logs for security-relevant events (logins, permission changes, payment setting changes, data exports, admin actions) retained for at least 1 year. |
| NFR-SEC-010 | Card data shall never touch Matjary servers (PCI DSS SAQ-A scope via hosted payment pages). |
| NFR-SEC-011 | Uploaded files shall be type-validated, size-limited, and malware-scanned; served from a separate domain. |
| NFR-SEC-012 | An independent penetration test shall be performed before public launch and at least annually thereafter; critical vulnerabilities shall be remediated within 7 days. |
| NFR-SEC-013 | The platform shall provide a responsible disclosure / security contact. |
| NFR-SEC-014 | Dependencies shall be scanned continuously for known vulnerabilities (SCA) and container images scanned before deployment. |

### 5.5 Privacy & Data Protection

| ID | Requirement |
|---|---|
| NFR-PRV-001 | The platform shall comply with Egypt's **PDPL (Law 151/2020)** and its executive regulations, including obtaining required licenses/registrations from the Personal Data Protection Center when applicable. |
| NFR-PRV-002 | Roles shall be defined: the **merchant is the data controller** for its customers' data; **Matjary is the processor** (and controller for merchant account data). A Data Processing Agreement shall be part of the merchant Terms. |
| NFR-PRV-003 | The system shall collect only data necessary for order fulfilment (data minimization). |
| NFR-PRV-004 | Marketing consent (WhatsApp, SMS, email) shall be explicit, granular, timestamped, and revocable. |
| NFR-PRV-005 | The system shall support data-subject rights: access, rectification, erasure, and objection, within statutory timelines. |
| NFR-PRV-006 | Cross-border transfer of personal data (e.g., cloud hosting outside Egypt) shall follow PDPL requirements; hosting location shall be reviewed with legal counsel. |
| NFR-PRV-007 | Personal data breaches shall be reported according to PDPL timelines, and affected merchants notified without undue delay. |
| NFR-PRV-008 | Personal data in non-production environments shall be anonymized/masked. |

### 5.6 Usability

| ID | Requirement |
|---|---|
| NFR-USA-001 | A first-time merchant with basic smartphone skills shall be able to sign up and publish a store with one product in **≤ 15 minutes** without assistance (validated by usability testing with ≥ 10 target users). |
| NFR-USA-002 | A first-time shopper shall be able to complete a COD checkout in **≤ 60 seconds** on mobile. |
| NFR-USA-003 | Core dashboard tasks shall require no more than 3 navigation steps from the home screen. |
| NFR-USA-004 | The Arabic copy shall use clear Modern Standard Arabic suitable for Egyptian users (with Egyptian-friendly terminology where appropriate), reviewed by native copywriters — not machine-translated. |
| NFR-USA-005 | Contextual help shall be available on every major screen. |

### 5.7 Accessibility

| ID | Requirement |
|---|---|
| NFR-ACC-001 | Storefront themes and the dashboard shall conform to **WCAG 2.1 Level AA** where feasible (contrast, keyboard navigation, focus states, alt text, form labels, ARIA for RTL). |
| NFR-ACC-002 | Touch targets shall be at least 44×44 px on mobile. |

### 5.8 Localization & Internationalization

| ID | Requirement |
|---|---|
| NFR-L10N-001 | All UI strings shall be externalized in resource files; no hard-coded text. |
| NFR-L10N-002 | The system shall store all timestamps in UTC and display them in the store's time zone (default `Africa/Cairo`, handling DST changes). |
| NFR-L10N-003 | The architecture shall allow adding new languages, currencies, and countries (e.g., KSA, UAE) in the future without major refactoring. |
| NFR-L10N-004 | Text search, sorting, and collation shall correctly handle Arabic script. |

### 5.9 Maintainability & Supportability

| ID | Requirement |
|---|---|
| NFR-MNT-001 | The codebase shall follow a modular architecture with clear domain boundaries (catalog, orders, payments, shipping, messaging, billing). |
| NFR-MNT-002 | Automated test coverage shall be ≥ 70% for core business logic (orders, inventory, payments, billing), with end-to-end tests for critical journeys (sign-up, checkout, order processing). |
| NFR-MNT-003 | The system shall use CI/CD with automated tests, linting, security scans, and zero-downtime deployments (blue-green or rolling). |
| NFR-MNT-004 | Feature flags shall allow gradual rollout and per-plan enablement. |
| NFR-MNT-005 | Database schema changes shall use versioned, backward-compatible migrations. |
| NFR-MNT-006 | Centralized structured logging, metrics, distributed tracing, and alerting shall be in place; on-call alerts shall fire for SLO breaches. |
| NFR-MNT-007 | API and architecture documentation shall be maintained alongside the code. |

### 5.10 Portability & Compatibility

| ID | Requirement |
|---|---|
| NFR-POR-001 | Services shall be containerized and cloud-agnostic where practical to avoid vendor lock-in. |
| NFR-POR-002 | Merchants shall be able to export all their data in open formats (CSV/JSON) at any time. |

### 5.11 Legal & Regulatory Compliance

| ID | Requirement |
|---|---|
| NFR-LEG-001 | The platform shall publish Terms of Service, Privacy Policy, Acceptable Use Policy, and Data Processing Agreement for merchants. |
| NFR-LEG-002 | Storefront templates shall help merchants comply with **Consumer Protection Law No. 181/2018** (clear seller identity, prices inclusive of taxes and fees, return/exchange policy, delivery terms). |
| NFR-LEG-003 | The platform shall prohibit listing of illegal or restricted goods per Egyptian law and Meta Commerce Policy (for WhatsApp features) and provide reporting mechanisms. |
| NFR-LEG-004 | WhatsApp usage shall comply with the WhatsApp Business Messaging Policy (opt-in, template categories, quality ratings). |
| NFR-LEG-005 | Platform invoices for subscriptions shall comply with Egyptian VAT and ETA e-invoicing requirements. |
| NFR-LEG-006 | Logs and records required for legal purposes shall be retained as required by applicable law (e.g., Law 175/2018). |

---

## 6. Data Requirements

### 6.1 Logical Data Model (Core Entities)

```mermaid
erDiagram
    MERCHANT_USER ||--o{ STORE_MEMBER : "belongs to"
    STORE ||--o{ STORE_MEMBER : has
    STORE ||--|| SUBSCRIPTION : has
    SUBSCRIPTION }o--|| PLAN : "based on"
    SUBSCRIPTION ||--o{ BILLING_INVOICE : generates
    STORE ||--o{ DOMAIN : has
    STORE ||--|| THEME_CONFIG : uses
    STORE ||--o{ PAGE : has
    STORE ||--o{ CATEGORY : has
    STORE ||--o{ PRODUCT : has
    PRODUCT ||--o{ VARIANT : has
    PRODUCT ||--o{ PRODUCT_MEDIA : has
    PRODUCT }o--o{ CATEGORY : "classified in"
    VARIANT ||--o{ STOCK_MOVEMENT : records
    STORE ||--o{ CUSTOMER : has
    CUSTOMER ||--o{ ADDRESS : has
    CUSTOMER ||--o{ ORDER : places
    STORE ||--o{ ORDER : receives
    ORDER ||--o{ ORDER_ITEM : contains
    ORDER_ITEM }o--|| VARIANT : references
    ORDER ||--o{ PAYMENT : "paid by"
    ORDER ||--o{ SHIPMENT : "fulfilled by"
    ORDER ||--o{ ORDER_EVENT : "history"
    ORDER }o--o| DISCOUNT : applies
    STORE ||--o{ SHIPPING_ZONE : defines
    STORE ||--o{ INTEGRATION : connects
    STORE ||--o{ WA_TEMPLATE : owns
    CUSTOMER ||--o{ WA_MESSAGE : "exchanges"
    ORDER ||--o{ WA_MESSAGE : "related to"
    STORE ||--o{ AUDIT_LOG : records
```

### 6.2 Key Entity Descriptions

| Entity | Key Attributes |
|---|---|
| **Store** | id, name, subdomain, status (trial, active, suspended, closed), default_language, languages, currency (EGP), timezone, contact info, settings (JSON), created_at |
| **MerchantUser** | id, name, email, phone (E.164), password_hash, 2FA settings, status, last_login |
| **StoreMember** | user_id, store_id, role_id, permissions, status |
| **Plan / Subscription** | plan code, price, cycle, limits, features; subscription status, current_period_start/end, payment method, trial_end |
| **Product** | id, store_id, title (i18n), description (i18n), slug, status, tags, SEO fields, options |
| **Variant** | id, product_id, option values, SKU, barcode, price, compare_at_price, cost, weight, track_inventory, stock_qty, allow_backorder |
| **StockMovement** | id, variant_id, delta, reason, reference (order/adjustment), user_id, created_at |
| **Customer** | id, store_id, name, phone (normalized), email, marketing_consent (channel, timestamp, source), tags, stats, blocked flag |
| **Order** | id, store_id, number, customer_id, source (storefront, WhatsApp, manual, social), status, payment_status, fulfilment_status, currency, subtotal, discount_total, shipping_total, cod_fee, tax_total, grand_total, shipping address snapshot, language, risk_score, timestamps |
| **OrderItem** | order_id, variant_id, product/variant snapshot (title, options, SKU, image), unit_price, qty, line_total |
| **Payment** | order_id, method (COD, card, wallet, Fawry, InstaPay, BNPL), provider, provider_ref, amount, status, raw callback reference |
| **Shipment** | order_id, carrier, AWB, label_url, COD_amount, status, tracking events |
| **WAMessage** | store_id, customer_id, order_id, direction, template_name, content, wa_message_id, status (sent/delivered/read/failed), cost category, timestamps |
| **AuditLog** | store_id, actor (user/admin/system), action, entity, before/after, IP, user agent, timestamp |

### 6.3 Data Rules

| ID | Rule |
|---|---|
| DR-001 | Monetary amounts shall be stored as integers in the smallest unit (piasters) or fixed-precision decimals — never floating point. |
| DR-002 | Orders shall store **snapshots** of product, price, and address data at the time of purchase; later product edits shall not alter historical orders. |
| DR-003 | Every tenant-owned record shall carry `store_id`; all queries shall be scoped by it. |
| DR-004 | Phone numbers shall be normalized to E.164; Egyptian mobile numbers validated against prefixes `010`, `011`, `012`, `015`. |
| DR-005 | Soft delete shall be used for products, customers, and orders to preserve referential integrity; hard deletion occurs per retention policy or data-subject request. |

### 6.4 Data Retention

| Data | Retention |
|---|---|
| Active store data | For the life of the subscription |
| Suspended store (non-payment) | Retained for 90 days, then merchant notified and data deleted after an additional 30 days unless renewed |
| Closed store (merchant request) | 30-day grace period, then permanent deletion (except records required by law) |
| Financial/billing records | As required by Egyptian tax law (minimum 5 years) |
| Audit & security logs | ≥ 1 year (or longer if required by law) |
| WhatsApp message content | 12 months (configurable), metadata as needed for billing |
| Backups | 30 days rolling |

---

## 7. Key Use Cases & Process Flows

### 7.1 Use Case Summary

| ID | Use Case | Primary Actor |
|---|---|---|
| UC-01 | Sign up and launch store | Merchant |
| UC-02 | Add product with variants | Merchant / Inventory Manager |
| UC-03 | Customize store theme | Merchant |
| UC-04 | Place order with COD | Customer |
| UC-05 | Place order with online payment | Customer |
| UC-06 | Confirm COD order via WhatsApp | Customer / System |
| UC-07 | Process and ship order | Merchant / Order Manager |
| UC-08 | Track order | Customer |
| UC-09 | Create manual order from WhatsApp chat | Merchant / Support Agent |
| UC-10 | Handle return / refund | Merchant |
| UC-11 | Upgrade subscription | Merchant |
| UC-12 | Suspend abusive store | Platform Admin |

### 7.2 Detailed Use Cases

#### UC-01: Sign Up and Launch Store

| Field | Description |
|---|---|
| **Actor** | Merchant |
| **Preconditions** | None |
| **Main Flow** | 1. Merchant opens matjary.com and taps "Start free trial". 2. Enters mobile number; receives and enters OTP. 3. Sets password and name. 4. Wizard: store name → subdomain (auto-suggested) → category → language → WhatsApp number → logo (optional). 5. System provisions store with default theme and COD enabled. 6. Merchant adds first product. 7. Merchant taps "Launch store"; system removes password protection. |
| **Alternative Flows** | 2a. OTP not received → resend after 60 s, or choose WhatsApp OTP. 4a. Subdomain taken → system suggests alternatives. |
| **Postconditions** | Store is live at `<subdomain>.matjary.com`; trial period started. |
| **Acceptance Criteria** | Completed in ≤ 15 min by a target user; welcome message sent by email/WhatsApp. |

#### UC-04: Place Order with Cash on Delivery

| Field | Description |
|---|---|
| **Actor** | Customer |
| **Preconditions** | Store active; product in stock; COD enabled for the customer's governorate |
| **Main Flow** | 1. Customer browses and adds product to cart. 2. Proceeds to checkout. 3. Enters name, mobile, governorate, city, address. 4. System calculates shipping and shows total. 5. Selects COD and (optionally) opts in to WhatsApp updates. 6. Taps "Place order". 7. System validates stock, reserves inventory, creates order (#number), shows confirmation page. 8. System notifies merchant and sends customer confirmation (WhatsApp/SMS/email). |
| **Alternative Flows** | 7a. Item became out of stock → show message and update cart. 7b. Phone blocklisted → COD hidden; online payment offered. |
| **Postconditions** | Order in "Pending confirmation" (if WhatsApp confirmation enabled) or "New" status. |

#### UC-06: Confirm COD Order via WhatsApp

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant S as Storefront
    participant API as Matjary Core
    participant Q as Message Queue
    participant WA as WhatsApp Cloud API
    actor M as Merchant

    C->>S: Place COD order
    S->>API: Create order
    API->>API: Validate stock, reserve inventory
    API-->>S: Order #1045 created
    API->>Q: Enqueue "order_confirmation" event
    API-->>M: Real-time new order notification
    Q->>WA: Send template with Confirm / Cancel buttons
    WA-->>C: WhatsApp message
    alt Customer taps Confirm
        C->>WA: "Confirm"
        WA->>API: Webhook (button reply)
        API->>API: Status = Confirmed
        API-->>M: Order confirmed by customer
    else Customer taps Cancel
        C->>WA: "Cancel"
        WA->>API: Webhook (button reply)
        API->>API: Status = Cancelled, restock items
        API-->>M: Order cancelled by customer
    else No reply within configured time
        API->>API: Flag "Unconfirmed - needs call"
        API-->>M: Follow-up reminder
    end
```

#### UC-07: Process and Ship Order

| Field | Description |
|---|---|
| **Actor** | Merchant / Order Manager |
| **Preconditions** | Order confirmed; courier account connected (or self-delivery) |
| **Main Flow** | 1. Opens Orders → filters "Confirmed". 2. Selects one or multiple orders → "Create shipment". 3. System sends shipment requests to courier with COD amount; receives AWB numbers. 4. Merchant prints labels and invoices. 5. Courier picks up; webhook updates status to "Shipped". 6. Customer receives WhatsApp with tracking link. 7. Courier marks delivered; order becomes "Delivered"; COD marked "Collected by courier". |
| **Alternative Flows** | 3a. Courier API error → shipment queued for retry; merchant alerted. 7a. Delivery failed/refused → status "Returned to sender"; merchant can restock. |
| **Postconditions** | Order fulfilled; inventory and reports updated. |

### 7.3 Order Status Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PendingPayment: Online payment initiated
    [*] --> PendingConfirmation: COD order (confirmation enabled)
    [*] --> New: COD order (no confirmation) / Manual order

    PendingPayment --> New: Payment succeeded
    PendingPayment --> Cancelled: Payment failed / timeout

    PendingConfirmation --> Confirmed: Customer confirms (WhatsApp / call)
    PendingConfirmation --> Cancelled: Customer cancels / unreachable

    New --> Confirmed: Merchant confirms
    New --> Cancelled: Merchant cancels

    Confirmed --> Processing: Preparing / packing
    Processing --> ReadyToShip: Packed
    ReadyToShip --> Shipped: Courier pickup / out with own driver
    Shipped --> OutForDelivery
    OutForDelivery --> Delivered
    OutForDelivery --> FailedAttempt
    FailedAttempt --> OutForDelivery: Re-attempt
    FailedAttempt --> ReturnedToSender: Refused / max attempts

    Delivered --> ReturnRequested: Customer requests return
    ReturnRequested --> Returned: Return received
    Returned --> Refunded

    Delivered --> Completed: Return window closed
    Cancelled --> [*]
    Completed --> [*]
    Refunded --> [*]
    ReturnedToSender --> [*]
```

**Payment status values:** `pending`, `awaiting_manual_verification`, `paid`, `partially_paid`, `failed`, `refunded`, `partially_refunded`, `cod_pending`, `cod_collected`.

**Fulfilment status values:** `unfulfilled`, `partially_fulfilled`, `fulfilled`, `returned`.

---

## 8. Subscription Plans & Feature Matrix

> [!NOTE]
> Plan names, prices, and limits below are **indicative** for requirements purposes and must be validated by market research and pricing analysis before launch.

| Feature | **Free Trial** (14 days) | **Starter** | **Growth** | **Pro** |
|---|---|---|---|---|
| Indicative price (EGP / month) | 0 | ~299 | ~699 | ~1,499 |
| Annual discount | — | 2 months free | 2 months free | 2 months free |
| Products | 25 | 100 | 1,000 | Unlimited* |
| Staff accounts | 1 | 2 | 5 | 15 |
| Orders / month | 50 | Unlimited | Unlimited | Unlimited |
| Matjary subdomain + SSL | ✅ | ✅ | ✅ | ✅ |
| Custom domain | ❌ | ✅ | ✅ | ✅ |
| Themes | Free themes | Free themes | All themes | All themes + custom CSS |
| Transaction fee by Matjary | 0% | 0% | 0% | 0% |
| COD, InstaPay (manual) | ✅ | ✅ | ✅ | ✅ |
| Online payments (own PSP) | ❌ | ✅ | ✅ | ✅ |
| Courier integration | ❌ | 1 courier | All couriers | All couriers |
| WhatsApp click-to-chat & order via WhatsApp | ✅ | ✅ | ✅ | ✅ |
| WhatsApp automated notifications & COD confirmation | Limited demo | ❌ / add-on | ✅ (quota) | ✅ (higher quota) |
| WhatsApp team inbox & broadcasts | ❌ | ❌ | Inbox | Inbox + broadcasts |
| Discount codes | ✅ | ✅ | ✅ | ✅ |
| Abandoned cart recovery | ❌ | ❌ | ✅ | ✅ |
| Analytics | Basic | Basic | Advanced | Advanced + profit |
| Marketing pixels | ✅ | ✅ | ✅ (+ CAPI) | ✅ (+ CAPI) |
| Remove "Powered by Matjary" | ❌ | ❌ | ✅ | ✅ |
| Support | Help center | Chat (business hours) | Priority chat | Dedicated success manager |

\* Subject to fair-use policy. Meta WhatsApp messaging fees may be passed through to merchants beyond included quotas.

---

## 9. Release Scope & Roadmap

```mermaid
flowchart LR
    R1["Release 1 - MVP<br/>Months 0-4"] --> R2["Release 2 - Growth<br/>Months 5-8"] --> R3["Release 3 - Scale<br/>Months 9-12+"]
```

| Release | Scope (requirement priorities) | Highlights |
|---|---|---|
| **Release 1 — MVP** | All **M** requirements | Sign-up & wizard, plans & billing, 5 themes + visual editor, subdomain & custom domain, products/variants/categories, inventory, mobile storefront (AR/EN), checkout with COD + card/wallet (1 PSP) + InstaPay manual, order management, shipping zones + 1 courier (Bosta), WhatsApp click-to-chat + automated notifications + COD confirmation, discount codes, pixels, core analytics, staff roles, admin console |
| **Release 2 — Growth** | All **S** requirements | Additional PSPs (Kashier, Fawry), BNPL, more couriers, WhatsApp team inbox, broadcasts, abandoned cart recovery, returns & exchanges, automatic discounts, reviews, customer accounts, segments, advanced analytics, product feeds, 2FA, theme versioning |
| **Release 3 — Scale** | **C** requirements | Multi-location inventory, public API & webhooks, WhatsApp catalog sync & chatbot, AI product descriptions, loyalty, affiliate tracking, blog, ETA e-receipt integration, domain purchasing, native merchant mobile app, expansion readiness (KSA/UAE) |

### 9.1 MVP Acceptance (Definition of Done)

1. All **M** functional requirements implemented and passing acceptance tests.
2. NFR targets for performance (NFR-PERF-001, -003, -004), availability monitoring, and security (NFR-SEC-001 to -011) met.
3. Penetration test completed with no open critical/high findings.
4. Usability test with ≥ 10 target merchants: ≥ 80% launch a store unaided within 15 minutes.
5. Arabic and English content reviewed by native copywriters.
6. Legal documents (ToS, Privacy Policy, DPA, AUP) approved by counsel.
7. Meta Tech Provider/BSP onboarding approved and WhatsApp template library approved.
8. At least one PSP and one courier integration certified in production.

---

## 10. Assumptions, Dependencies, Risks & Open Issues

### 10.1 Assumptions

| ID | Assumption |
|---|---|
| A-1 | Most merchants and shoppers access the platform via smartphones. |
| A-2 | Cash on Delivery will remain the dominant payment method for target merchants in the near term. |
| A-3 | Merchants will open their own accounts with PSPs and couriers (funds settle directly to merchants) in v1.0. |
| A-4 | Merchants already use WhatsApp to communicate with customers and value automation. |
| A-5 | Merchants are responsible for the legality of products they sell and for their own tax obligations. |

### 10.2 Dependencies

| ID | Dependency |
|---|---|
| D-1 | Approval of Matjary as a Meta Tech Provider or partnership with a WhatsApp Business Solution Provider. |
| D-2 | Availability and stability of PSP and courier APIs, and their merchant onboarding timelines. |
| D-3 | SMS sender ID registration with Egyptian mobile operators for OTP delivery. |
| D-4 | Cloud hosting and CDN availability in/near the region. |
| D-5 | Legal review of PDPL licensing and cross-border data transfer requirements. |

### 10.3 Risks

| ID | Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|---|
| RK-1 | High COD refusal / fake orders reduce merchant profitability | High | High | WhatsApp confirmation, OTP at checkout, blocklists, risk scoring, partial deposits |
| RK-2 | WhatsApp policy changes or pricing increases by Meta | High | Medium | Abstraction layer, SMS fallback, transparent cost pass-through, quota management |
| RK-3 | Merchant numbers banned due to low-quality messaging | Medium | Medium | Enforce opt-in, rate limits, quality-rating monitoring, template best practices |
| RK-4 | PSP/courier API outages | Medium | Medium | Queues, retries, multiple providers, COD always available |
| RK-5 | Price sensitivity / competition from social commerce and regional platforms (e.g., Shopify, Zid, Salla, YouCan, Easy Orders) | High | High | Aggressive local pricing, Egypt-specific features, Arabic-first UX, local support |
| RK-6 | Cross-tenant data leakage | Critical | Low | Enforced tenant scoping, RLS, automated isolation tests, pen testing |
| RK-7 | Regulatory changes (PDPL enforcement, e-commerce taxation, e-receipts) | Medium | Medium | Legal monitoring, configurable compliance features |
| RK-8 | Currency volatility affects cloud and third-party costs (USD-priced) | Medium | High | Cost optimization, annual plans, periodic price review |

### 10.4 Open Issues / Decisions Required

| ID | Question | Owner |
|---|---|---|
| OI-1 | Final technology stack and hosting region (in light of PDPL cross-border rules)? | CTO / Legal |
| OI-2 | Become Meta Tech Provider directly or partner with a BSP? | Product / CTO |
| OI-3 | Will Matjary offer its own payment facilitation (Matjary Payments) in a later release, and what licensing is required from the Central Bank of Egypt? | CEO / Legal |
| OI-4 | Final plan pricing, limits, and whether a permanent free plan is offered. | CEO / Product |
| OI-5 | Which courier to prioritize for MVP (Bosta vs. Mylerz vs. others) based on merchant demand and API maturity? | Product |
| OI-6 | Should WhatsApp messaging costs be bundled into plans or billed as pass-through credits? | Product / Finance |
| OI-7 | Requirement for ETA e-receipt integration timing for merchants. | Product / Legal |

---

## 11. Appendices

### Appendix A — Egyptian Governorates (for shipping zones)

Cairo, Giza, Alexandria, Qalyubia, Sharqia, Dakahlia, Gharbia, Monufia, Beheira, Kafr El Sheikh, Damietta, Port Said, Ismailia, Suez, North Sinai, South Sinai, Faiyum, Beni Suef, Minya, Asyut, Sohag, Qena, Luxor, Aswan, Red Sea, New Valley, Matrouh.

### Appendix B — Default WhatsApp Template Library (MVP)

| Template | Category | Example (English) | Variables |
|---|---|---|---|
| `order_placed` | Utility | "Hi {{1}}, thank you for your order #{{2}} from {{3}}. Total: EGP {{4}}." | name, order no., store, total |
| `cod_confirmation` | Utility | "Hi {{1}}, please confirm your order #{{2}} (EGP {{3}}) to be delivered to {{4}}." + [Confirm] [Cancel] | name, order no., total, city |
| `order_shipped` | Utility | "Your order #{{1}} has been shipped with {{2}}. Track it here: {{3}}" | order no., courier, link |
| `out_for_delivery` | Utility | "Your order #{{1}} is out for delivery today. Please keep EGP {{2}} ready." | order no., COD amount |
| `order_delivered` | Utility | "Your order #{{1}} has been delivered. We'd love your feedback: {{2}}" | order no., link |
| `order_cancelled` | Utility | "Your order #{{1}} has been cancelled. Contact us for any questions." | order no. |
| `abandoned_cart` | Marketing | "You left items in your cart at {{1}}. Complete your order: {{2}}" | store, link |
| `back_in_stock` | Marketing / Utility | "Good news! {{1}} is back in stock: {{2}}" | product, link |

Arabic versions of all templates shall be provided and set as default for Arabic stores.

### Appendix C — Requirements Traceability (Business Objectives → Modules)

| Business Objective | Supporting Modules / Requirements |
|---|---|
| BO-1 Quick store launch | ONB-001…007, STB-001…008, CAT-001…003, NFR-USA-001 |
| BO-2 Affordability | SUB-001…008, Section 8 plans, NFR-POR-002 |
| BO-3 Reduce COD failure | WAP-005, WAP-006, PAY-013, PAY-015, PAY-016, ORD-013, CRM-005, ANL-004 |
| BO-4 Merchant retention | ANL-*, MKT-*, WAP-009…011, ADM-008, NFR-AVL-* |
| BO-5 Scale reliably | NFR-SCAL-*, NFR-AVL-*, NFR-PERF-*, NFR-MNT-* |

### Appendix D — Approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Product Owner | | | |
| CTO / Tech Lead | | | |
| QA Lead | | | |
| Legal / Compliance | | | |
| CEO / Sponsor | | | |

---

*End of Document*
