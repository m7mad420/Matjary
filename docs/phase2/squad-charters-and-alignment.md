# Phase 2 — Squad Charters & Engineering Alignment

| Field | Value |
|---|---|
| **Phase** | Phase 2 — Growth Release (Months 6–9) |
| **Document** | Squad Charters & Architecture Alignment |
| **Version** | 1.0 (Signed off) |
| **Exit Gate** | Milestone M7 (All SRS "Should" Requirements Accepted) |

---

## 1. Squad Structure & Mission

From Month 6 onwards, engineering scales by adding +1 BE, +1 FE, and +1 QA, splitting into two cross-functional squads:

```mermaid
flowchart TD
    TL["Tech Lead & Architect"]
    
    subgraph SquadA["Squad A — Commerce Core"]
        BE_A["Lead Backend (2 BE)"]
        FE_A["Lead Frontend (2 FE)"]
        QA_A["QA Automation Engineer (1 QA)"]
    end

    subgraph SquadB["Squad B — Growth & Engagement"]
        BE_B["Lead Backend (2 BE)"]
        FE_B["Lead Frontend (1 FE + PWA)"]
        QA_B["QA Specialist (1 QA)"]
    end

    TL --> SquadA
    TL --> SquadB
```

### Squad A — Commerce Core
- **Mission:** Maximize conversion, prevent checkout abandonment, expand payment options (Kashier, Fawry, BNPL), secure COD operations (deposits, OTP verification), expand courier logistics (Mylerz, Aramex, J&T), and build returns/exchanges.
- **Ownership Modules:**
  - `apps/api/src/payments/`
  - `apps/api/src/orders/`
  - `apps/api/src/shipping/`
  - `apps/api/src/catalog/`
  - `apps/storefront/` (Checkout, Customer Accounts, Product Detail)
  - `integrations/contracts/` (Payment gateways, Courier adapters)

### Squad B — Growth & Engagement
- **Mission:** Turn WhatsApp into the merchant's primary sales and retention channel, automate marketing sequences, deliver conversational commerce (Shared Team Inbox), enable broadcast campaigns, and provide actionable merchant analytics.
- **Ownership Modules:**
  - `apps/api/src/whatsapp/`
  - `apps/api/src/marketing/`
  - `apps/api/src/customers/`
  - `apps/api/src/analytics/`
  - `apps/dashboard/src/views/WhatsApp/`
  - `apps/dashboard/src/views/Analytics/`

---

## 2. Release Management & Branching Model

1. **Monorepo Harmony:** Both squads work within the single pnpm + Turborepo monorepo (`d:\Matjary`).
2. **Feature Flags:** Large features are gated behind tenant-level feature flags in `DbStore.settings` or subscription plan entitlements.
3. **Continuous Integration:** Every pull request runs the full automated test suite (all 27+ regression suites) with zero tolerance for tenant isolation leaks or performance regressions.
4. **Zero-Downtime Migration Policy:** Database migrations must always be backward-compatible (expand/contract pattern).
