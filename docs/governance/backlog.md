# Product Backlog — Phase 1 (MVP Epics & Stories)

All stories mapped to SRS Functional Requirements (FR) and prioritized for Sprints 1–8.

## Epic 1: Onboarding & Account Management (ONB)
- **STORY-ONB-01**: Merchant Sign-up via mobile OTP, email/pass, or Google (`FR-ONB-001`, `FR-ONB-002`, `FR-ONB-003`)
- **STORY-ONB-02**: Store Provisioning Wizard (Store name, subdomain validation, default setup) (`FR-ONB-004`, `FR-ONB-005`, `FR-ONB-006`)
- **STORY-ONB-03**: Merchant Onboarding Checklist & Launch Mode (`FR-ONB-007`, `FR-ONB-014`)
- **STORY-ONB-04**: Store Closure & Graceful Data Retention (`FR-ONB-013`)

## Epic 2: Staff Accounts & Role-Based Access Control (ACC)
- **STORY-ACC-01**: Staff Invitation & Role Assignment (`FR-ACC-001`, `FR-ACC-002`)
- **STORY-ACC-02**: Sensitive Action Guards & Instant Session Revocation (`FR-ACC-003`, `FR-ACC-005`)
- **STORY-ACC-03**: Comprehensive Audit Log for Tenant Actions (`FR-ACC-004`, `NFR-SEC-009`)

## Epic 3: Product Catalog & Media (CAT)
- **STORY-CAT-01**: Product & Variant CRUD with Bilingual Fields (AR/EN) (`FR-CAT-001`, `FR-CAT-002`, `FR-CAT-010`)
- **STORY-CAT-02**: Category Hierarchy & Manual Collections (`FR-CAT-005`, `FR-CAT-007`)
- **STORY-CAT-03**: Direct S3 Media Pipeline with Optimization & Security (`FR-CAT-003`, `NFR-SEC-011`)
- **STORY-CAT-04**: Bulk Operations & CSV/Excel Catalog Import/Export (`FR-CAT-008`, `FR-CAT-009`)

## Epic 4: Inventory Management (INV)
- **STORY-INV-01**: Real-time Stock Tracking & Atomic Decrement on Checkout (`FR-INV-001`, `FR-INV-002`, `FR-INV-003`)
- **STORY-INV-02**: Manual Stock Adjustments & Movement Audit Trail (`FR-INV-005`, `FR-INV-006`)
- **STORY-INV-03**: Low-Stock Alerts & Reservation Expiry Automation (`FR-INV-007`, `FR-INV-012`)

## Epic 5: Storefront & Shopping Experience (STF)
- **STORY-STF-01**: Multi-tenant Next.js Storefront with Arabic RTL & English LTR (`FR-STF-001`, `FR-STF-002`)
- **STORY-STF-02**: Arabic Typo-Tolerant Search & Dynamic Filters (`FR-STF-003`, `FR-STF-004`)
- **STORY-STF-03**: Interactive Product Page with WhatsApp CTA & Guest Cart (`FR-STF-005`, `FR-STF-006`, `FR-STF-007`)
- **STORY-STF-04**: Self-service Order Tracking Page (`FR-STF-010`)

## Epic 6: Store Builder & Custom Themes (STB)
- **STORY-STB-01**: 5 Responsive Core Themes for Egypt E-Commerce (`FR-STB-001`)
- **STORY-STB-02**: Drag-and-Drop Visual Section Editor with Live Preview (`FR-STB-002`, `FR-STB-003`)
- **STORY-STB-03**: Custom Pages & Bilingual Legal Policy Templates (`FR-STB-004`, `FR-STB-005`, `FR-STB-006`)
- **STORY-STB-04**: Subdomain & Automated Custom Domain SSL Provisioning (`FR-STB-007`, `FR-STB-008`)

## Epic 7: Checkout & Payments (PAY)
- **STORY-PAY-01**: 1-Page Mobile Checkout with Egyptian Address Validation (`FR-PAY-001`, `FR-PAY-002`, `FR-PAY-003`, `FR-STF-008`)
- **STORY-PAY-02**: Cash on Delivery (COD) Rules & Anti-Fraud Controls (`FR-PAY-004`, `FR-PAY-015`, `FR-PAY-017`)
- **STORY-PAY-03**: Manual InstaPay & Bank Transfer with Receipt Verification (`FR-PAY-008`)
- **STORY-PAY-04**: Paymob Payment Gateway Integration (Cards, Meeza, Wallets, Webhooks, Refunds) (`FR-PAY-005`, `FR-PAY-006`, `FR-PAY-010`, `FR-PAY-012`, `FR-PAY-014`)

## Epic 8: Order Lifecycle & Fulfilment (ORD)
- **STORY-ORD-01**: Store-Scoped Order Numbering & State Machine (`FR-ORD-001`, `FR-ORD-002`, `FR-ORD-011`)
- **STORY-ORD-02**: Order Management Dashboard (Filters, Editing, Manual Orders, Cancellations) (`FR-ORD-004`, `FR-ORD-005`, `FR-ORD-006`, `FR-ORD-007`, `FR-ORD-008`)
- **STORY-ORD-03**: Thermal 80mm & A4 Invoices and Packaging Slips (`FR-ORD-009`, `FR-ORD-014`)

## Epic 9: Shipping & Logistics Integration (SHP)
- **STORY-SHP-01**: Governorate Shipping Zones & Rate Calculation (`FR-SHP-001`, `FR-SHP-002`, `FR-SHP-003`, `FR-SHP-004`)
- **STORY-SHP-02**: Bosta Courier API Integration (Shipments, AWB Labels, Webhooks) (`FR-SHP-005`, `FR-SHP-006`, `FR-SHP-007`, `FR-SHP-008`, `FR-SHP-009`)

## Epic 10: WhatsApp Integration & Automation (WAP)
- **STORY-WAP-01**: Click-to-Chat `wa.me` Direct Buying CTA (`FR-WAP-001`, `FR-WAP-002`)
- **STORY-WAP-02**: Meta Embedded Signup WABA Connection & Template Management (`FR-WAP-004`, `FR-WAP-007`, `FR-WAP-012`)
- **STORY-WAP-03**: Automated Order Notifications & 2-Way COD WhatsApp Confirmation (`FR-WAP-005`, `FR-WAP-006`, `FR-WAP-013`, `FR-WAP-014`)

## Epic 11: CRM, Marketing & Analytics (CRM / MKT / ANL)
- **STORY-CRM-01**: Customer Profiles, Segmentation & DSR Privacy Compliance (`FR-CRM-001`, `FR-CRM-002`, `FR-CRM-005`, `FR-CRM-007`)
- **STORY-MKT-01**: Discount Codes Engine & Tracking Pixels (Meta CAPI, GA4, TikTok) (`FR-MKT-001`, `FR-MKT-004`)
- **STORY-ANL-01**: Real-time Analytics Dashboard, Sales & Inventory Reports (`FR-ANL-001`, `FR-ANL-002`, `FR-ANL-005`, `FR-ANL-008`)

## Epic 12: Subscriptions, Billing & Administration (SUB / ADM)
- **STORY-SUB-01**: Free Trial, Multi-tier Plans & Paymob Recurring Subscriptions (`FR-SUB-001`, `FR-SUB-002`, `FR-SUB-003`, `FR-SUB-004`, `FR-SUB-005`, `FR-SUB-006`, `FR-SUB-007`, `FR-SUB-008`, `FR-SUB-009`)
- **STORY-ADM-01**: Platform Admin Console (Tenant oversight, moderation, billing management) (`FR-ADM-001`, `FR-ADM-002`, `FR-ADM-004`, `FR-ADM-006`, `FR-ADM-007`, `FR-ADM-010`, `FR-ADM-011`)

