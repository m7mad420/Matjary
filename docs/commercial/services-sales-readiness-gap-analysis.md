# Matjary — Services Sales Readiness & Gap Analysis
**Document Reference:** `MATJARY-DOC-SERVICES-GAP-2026-V1.0`  
**Classification:** Strategic Product & Commercial Analysis  
**Target Market:** Egypt & MENA  

---

## Executive Summary

To successfully sell services, there are two distinct dimensions that must be evaluated:

```mermaid
flowchart TD
    subgraph D1 ["Dimension 1: Platform Capabilities (Selling Services ON Matjary)"]
        D1A["Can merchants use Matjary to sell consultations, bookings, agency, or digital services?"]
        D1B["Current State: Platform is 100% hardcoded for physical retail e-commerce."]
    end

    subgraph D2 ["Dimension 2: Commercial Readiness (Selling Matjary AS A Service / SaaS)"]
        D2A["Can you sell Matjary subscriptions & managed setup services to clients right now?"]
        D2B["Current State: Core tech is complete, but public SaaS marketing, live Paymob recurring billing, & sales pipeline need activation."]
    end

    D1 --> GAPS1["Technical & Product Feature Gaps"]
    D2 --> GAPS2["Commercial, Legal & Sales Gaps"]
```

This document breaks down:
1. **What is missing in the Matjary platform** to support selling **services, bookings, and digital deliverables** (instead of only physical retail items with couriers and shipping).
2. **What is missing commercially, operationally, and technically** to sell **Matjary itself as a SaaS subscription and managed service** to paying Egyptian business clients today.
3. **High-ticket value-added services (VAS)** you can package and sell immediately to generate cash flow.
4. **A 30-day prioritized execution roadmap**.

---

## Section 1: Readiness Scorecard & Gap Matrix

| Domain | Current Readiness | Core Blocker / What is Missing | Priority |
|---|---|---|---|
| **Service Product Type (Catalog)** | 🔴 10% | Database and UI only support physical products with inventory counts, SKU, and weight in grams. | **P0** (If selling services on platform) |
| **Service Checkout Experience** | 🔴 15% | Checkout forces mandatory Egyptian shipping address (Governorate, City, Street) and calculates courier fees. | **P0** (If selling services on platform) |
| **Booking & Scheduling Engine** | 🔴 0% | No calendar picker, slot availability management, or meeting link generation (Zoom/Google Meet/WhatsApp). | **P1** (If selling consultations/appointments) |
| **Service Fulfillment & Delivery Portal** | 🔴 20% | Orders only track physical courier states (`unfulfilled`, `courier_picked_up`, `delivered`). No milestone or file handoff portal. | **P1** (If selling digital services/freelance) |
| **Public SaaS Marketing Website** | 🟡 40% | No dedicated marketing homepage (`matjary.com`) presenting plans, features, ROI calculator, and self-serve signup. | **P0** (For selling Matjary to merchants) |
| **Live Payment Gateway in Production** | 🟡 60% | Paymob recurring card tokenization and live webhook injection need production credentials verification. | **P0** (For automated subscription collection) |
| **Legal & Fiscal Compliance (Egypt)** | 🟡 70% | ETA e-invoicing for SaaS subscription billing requires live production certificate; merchant service contracts needed. | **P1** (Commercial legality) |
| **Sales Enablement & Outbound Funnel** | 🔴 25% | No dedicated sales pitch deck, demo environment, WhatsApp sales bot, or outbound prospecting pipeline. | **P1** (Client acquisition) |
| **High-Ticket Onboarding Packages (VAS)** | 🟡 30% | Productized service offerings (e.g., "Done-For-You Store Launch in 48 Hours") not yet formalized. | **P0** (Immediate revenue generator) |

---

## Section 2: Technical Gaps — Selling Services ON the Platform

Currently, Matjary's schema (`schema.prisma`), API (`apps/api`), storefront (`apps/storefront`), and merchant dashboard (`apps/dashboard`) are designed strictly for physical retail:

```
Current Flow: Product -> Stock Qty -> Weight (g) -> Governorate Shipping Zone -> Bosta Courier AWB -> COD / Paymob -> Delivery Slip
```

To enable selling services (e.g. consulting, home maintenance, design, training, medical appointments, legal advice, photography, or digital services), the following components are missing:

### 2.1 Data Model & Catalog Gaps (`packages/database` & `apps/api`)
- **Product Type Attribute**: `Product` and `ProductVariant` need a `type` enum:
  - `PHYSICAL` (requires shipping, inventory tracking, weight, courier).
  - `SERVICE` (no shipping, appointment/booking date, duration, intake questionnaire).
  - `DIGITAL` (instant download, license key, or file attachment).
- **Service Capacity vs. Inventory**: Services do not have "stock on shelf". They have **time capacity** (e.g. 5 client sessions per day, or maximum 2 concurrent projects). The system currently decrements `stockQty` atomically on order creation, which causes artificial out-of-stock errors for services.
- **Service Duration & Location**: Fields for service duration (e.g., 30 mins, 60 mins), delivery format (`online_meeting`, `at_customer_location`, `at_business_location`), and practitioner/staff assignment.

### 2.2 Checkout & Intake Flow Gaps (`apps/storefront`)
- **Frictionless Zero-Shipping Checkout**:
  - The storefront checkout page (`apps/storefront/src/app/checkout/page.tsx`) currently requires selecting an Egyptian governorate and city to compute shipping fees.
  - When an order contains only services, the checkout must automatically:
    1. Suppress all shipping address fields and courier options.
    2. Set `shippingPiasters = 0` and `shippingMethod = 'none'`.
    3. Require only: Customer Name, WhatsApp Phone Number, Email, and Intake Notes.
- **Custom Intake Questionnaire / Brief Form**:
  - Service clients need to provide specifications (e.g., project requirements, vehicle model for car detailing, medical history, brand assets).
  - Missing: Configurable intake questions or file attachments collected during or immediately after checkout.

### 2.3 Booking, Scheduling & Calendar Integration
- **Interactive Calendar & Slot Picker**:
  - Customers cannot pick appointment dates or available time slots.
  - Missing: Working hours definition per staff member, buffer times between sessions, and blocked holidays.
- **Automated Meeting Link Generation**:
  - For online services (consulting, tutoring, advisory), the system should automatically generate a Google Meet, Zoom, or WhatsApp video call link and include it in the confirmation message.

### 2.4 Service Fulfillment & Deliverable Portal
- **Service State Machine**:
  - Orders currently transition through courier states: `pending_confirmation` -> `confirmed` -> `processing` -> `shipped` -> `delivered`.
  - Service orders need dedicated lifecycle statuses:
    `booked` -> `intake_completed` -> `in_progress` -> `delivered_for_review` -> `revision_requested` -> `completed`.
- **Digital File Handoff & Customer Portal**:
  - No mechanism for the merchant to upload completed deliverables (PDF reports, design files, audit summaries) for the customer to download securely from their order tracking page.

### 2.5 Pricing Models for Services
- **Split Payments & Retainers**:
  - Full upfront payment is often unsuitable for high-ticket services (EGP 5,000+).
  - Missing: **50% Deposit / 50% on Completion** milestone payment logic.
  - Missing: **"Request a Custom Quote"** button that bypasses instant checkout and initiates a WhatsApp negotiation flow.

---

## Section 3: Commercial Gaps — Selling Matjary AS A Service (SaaS)

If you are looking to sell Matjary subscriptions to merchants and brand owners across Egypt, the core software is ready, but the commercial sales engine has the following gaps:

```mermaid
flowchart LR
    A["Public SaaS Landing Page"] --> B["Self-Serve 14-Day Free Trial"]
    B --> C["Automated WhatsApp Onboarding"]
    C --> D["Paymob Live Recurring Billing"]
    D --> E["ETA Compliant VAT Invoice"]
```

### 3.1 Public Marketing & Pricing Landing Page
- **Missing Standalone Marketing Front (`matjary.com`)**:
  - While `apps/storefront` renders individual tenant stores and `apps/dashboard` is the merchant admin, there is no public-facing marketing homepage that sells Matjary to prospective merchants.
  - **Required Marketing Elements**:
    1. **Hero Section**: Clear Egyptian value proposition (*"أنشئ متجرك الإلكتروني في ١٥ دقيقة بدون عمولة مبيعات"*).
    2. **Interactive Plan Comparison**: Starter (299 EGP/mo), Growth (699 EGP/mo), Pro (1,499 EGP/mo) highlighting WhatsApp automation and 0% transaction fees.
    3. **Live Interactive Demo Store**: A "Click here to test as a customer" link showcasing the ultra-fast mobile checkout.
    4. **ROI Calculator**: Demonstrating how much money merchants save compared to Shopify (no dollar fees) and Salla/Zid (no expensive Saudi riyal pricing).
    5. **Social Proof & Testimonials**: Showcasing early beta stores, Egyptian payment logos (Meeza, Paymob, Vodafone Cash, InstaPay), and courier logos (Bosta, Mylerz).

### 3.2 Production Payment Gateway Activation (Paymob)
- **Live Recurring Card Tokenization**:
  - The billing system in `apps/api` has subscription logic, but must be switched from Paymob Sandbox to **Paymob Production**.
  - Recurring billing requires Paymob's **Saved Card / Tokenization Integration** so monthly renewals happen automatically without merchant intervention.
- **Alternative Egyptian B2B Payment Methods**:
  - Many small business owners in Egypt do not have corporate credit cards.
  - Missing: Automated reconciliation for **Fawry Pay merchant reference numbers** and **InstaPay direct transfers** for 3-month, 6-month, or annual subscription prepayments.

### 3.3 Legal, Fiscal & Regulatory Shield (Egypt)
- **Official Company Profile**:
  - Commercial Registration (سجل تجاري) and Tax Card (بطاقة ضريبية) issued for Software / SaaS services.
- **ETA E-Invoicing (منظومة الفاتورة والإيصال الإلكتروني)**:
  - When collecting subscription fees, Egyptian B2B clients will demand a valid 14% VAT electronic invoice (الفاتورة الإلكترونية) featuring their Tax ID (رقم التسجيل الضريبي).
  - Integration with the Egyptian Tax Authority (ETA) e-invoicing portal via an e-seal token (Egypt Trust or MCDR) must be active for the billing module.
- **Service Level Agreement (SLA) & B2B Contract**:
  - Standard enterprise contract template for larger merchants specifying 99.9% uptime, backup guarantees, and 2-hour emergency support response.

### 3.4 Outbound Sales & Distribution Engine
- **Dedicated Outbound Prospecting**:
  - Micro and small merchants on Instagram and TikTok rarely sign up via organic Google search; they must be actively prospected.
  - Missing: Outbound sales playbook targeting Egyptian social sellers with 5k–100k followers who currently take orders via DMs and manual spreadsheets.
- **WhatsApp Sales Bot**:
  - An automated WhatsApp sales funnel where prospective merchants can message `+20...` and receive an instant 60-second video demo, pricing guide, and free trial activation link.

---

## Section 4: High-Ticket Value-Added Services (VAS) You Can Sell Immediately

In the Egyptian market, pure self-serve software often faces resistance because merchants lack the time or technical skill to configure products, themes, and shipping zones. 

By packaging **Managed Services** alongside the Matjary software, you can charge immediate upfront cash fees (EGP 2,500 – 15,000 per client) while securing recurring SaaS subscriptions:

```mermaid
flowchart TD
    M["Prospective Client"] --> VAS1["Package 1: Done-For-You Store Launch (EGP 3,500)"]
    M --> VAS2["Package 2: Catalog Migration & Copywriting (EGP 2,500 - 6,000)"]
    M --> VAS3["Package 3: Meta & TikTok Pixel/CAPI Setup (EGP 2,000)"]
    M --> VAS4["Package 4: WhatsApp Automation & Funnel (EGP 2,500)"]
    VAS1 & VAS2 & VAS3 & VAS4 --> SUB["Automatic Annual Matjary SaaS Subscription (Recurring ARR)"]
```

### Packaged Service 1: "Done-For-You Store Launch in 48 Hours"
- **Price:** EGP 3,500 – 5,000 (one-time) + Matjary Annual Subscription.
- **Deliverables:**
  - Complete store setup with customized brand colors, typography, and banner graphics.
  - Setup of 27 governorates shipping rates and Bosta courier integration.
  - Paymob payment gateway integration and InstaPay receipt configuration.
  - Domain connection (`storename.com`) and Cloudflare SSL setup.
  - 1-hour live training call on WhatsApp/Google Meet for merchant staff.

### Packaged Service 2: "Catalog Migration & Arabic Copywriting"
- **Price:** EGP 20 – 35 per product (Minimum EGP 2,500).
- **Deliverables:**
  - Exporting products from Instagram, Facebook, WooCommerce, or Excel.
  - Professional Arabic product titles, persuasive benefit-driven descriptions, and SEO meta tags.
  - Image background cleanup and mobile compression.
  - Creation of smart collections and promotional badges.

### Packaged Service 3: "Marketing Tracking & Conversion API (CAPI) Integration"
- **Price:** EGP 2,000 – 3,500 (one-time).
- **Deliverables:**
  - Meta Pixel + Meta Conversions API (server-side tracking) to bypass iOS 14.5+ ad tracking blocks.
  - TikTok Pixel and Google Analytics 4 (GA4) e-commerce purchase events.
  - Google Merchant Center & Meta Catalog XML/JSON feed generation.

### Packaged Service 4: "WhatsApp Sales & COD Confirmation Automation"
- **Price:** EGP 2,500 – 4,000 (one-time).
- **Deliverables:**
  - Meta Business Manager verification assistance.
  - WhatsApp Business Cloud API setup and pre-approved Arabic interactive message templates.
  - Automated COD 2-way confirmation buttons (*"تأكيد الطلب"* / *"إلغاء الطلب"*), proven to slash delivery return rates from 25% down to under 8%.

---

## Section 5: Prioritized 30-Day Implementation Roadmap

```mermaid
timeline
    title 30-Day Services Sales Activation Roadmap
    Week 1 (Days 1–7) : Launch Public SaaS Marketing Page : Formalize 4 Done-For-You Service Packages : Produce Sales One-Pager & Arabic Pitch Deck
    Week 2 (Days 8–15) : Switch Paymob to Production Keys : Implement Service Product Flag in Catalog : Suppress Shipping for Service Checkouts
    Week 3 (Days 16–22) : Launch WhatsApp Sales Direct Line : Initiate Outbound Campaign to 100 Social Sellers : Set Up ETA E-Invoicing for SaaS Fees
    Week 4 (Days 23–30) : Sign First 5 Managed Service Clients : Deliver Turnkey Stores : Measure Churn & Feedback
```

### Week 1: Commercial Packaging & Collateral (Days 1–7)
- [ ] **Public Landing Page**: Deploy a dedicated SaaS homepage at `matjary.com` featuring plans, customer benefits, and free trial button.
- [ ] **Service Packages Menu**: Create a branded 2-page PDF document detailing the 4 Done-For-You service packages with clear pricing and delivery SLAs.
- [ ] **Sales One-Pager (Arabic)**: Prepare a comparison sheet (*"لماذا متجري أفضل لبزنسك من شوبيفاي وسلة"*).

### Week 2: Core Platform Adjustments (Days 8–15)
- [ ] **Service Product Mode**: Add `isService: boolean` or `productType: 'physical' | 'service'` to `packages/database` and `apps/api`.
- [ ] **Dynamic Checkout Optimization**: In `apps/storefront`, check cart items; if all items are services, hide shipping address inputs and skip courier rate calculation.
- [ ] **Production Paymob Verification**: Ensure live card tokenization is enabled for automatic monthly subscription debits.

### Week 3: Outbound Sales & Distribution (Days 16–22)
- [ ] **Direct Outreach**: Source 100 active Egyptian fashion, cosmetic, and service brands on Instagram/TikTok taking manual orders.
- [ ] **Offer Irresistible Hook**: *"سنبني لك متجرك الإلكتروني بالكامل مجاناً، وتدفع فقط بعد أن ترى المتجر جاهزاً وتستقبل أول طلب"*.
- [ ] **WhatsApp Business Live Channel**: Set up a dedicated sales WhatsApp number with quick replies and interactive catalogs.

### Week 4: Execution & Cash Generation (Days 23–30)
- [ ] **Close 5–10 Managed Service Deals**: Focus on high-touch service delivery to build reference case studies.
- [ ] **Automate Invoicing**: Issue compliant Egyptian tax invoices for all collected setup fees.
- [ ] **Collect Video Testimonials**: Record 30-second merchant video reviews to embed on the homepage.

---

## Conclusion & Recommended Next Step

To sell your services immediately:
1. **If your goal is to sell your own agency/consulting services using Matjary:** Implement the frictionless zero-shipping checkout toggle and intake fields so clients can pay online without being forced to enter a delivery address.
2. **If your goal is to sell Matjary and onboard Egyptian businesses:** Do not wait for purely self-serve organic traffic. Package **Matjary Software + 48-Hour Setup Service** as a turnkey bundle. In Egypt, business owners happily pay for the peace of mind of having experts set up their store, payment gateway, and WhatsApp automation.
