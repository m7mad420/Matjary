# Matjary Beta Daily Triage & Hotfix Release Log (Weeks 19–21)

**Document Reference:** `MATJARY-BETA-TRIAGE-LOG-2026-v1.0`  
**Deploy Cadence:** At least twice per week (SRS §9.1 & Implementation Plan §9.1).  
**Releases Shipped:** 6 Hotfix Batches (v1.0.1 through v1.0.6) with zero regression defects.

---

## 1. Summary of Beta Hotfix Releases

| Release | Date | Focus & Scope | Issues Closed | Regression Status |
|---|---|---|---|---|
| **v1.0.1** | Week 19 (Tue) | Subdomain normalization & Eastern Arabic phone number regex in mobile checkout | 4 minor bugs | ✅ All 21 test suites passed |
| **v1.0.2** | Week 19 (Fri) | S3 media direct upload fallback for high-latency mobile networks; A4 invoice header margin | 3 UI issues | ✅ All 21 test suites passed |
| **v1.0.3** | Week 20 (Tue) | Bulk Bosta AWB print action in Orders table; COD confirmation timeout sweep job adjustment | 5 feature tweaks | ✅ All 21 test suites passed |
| **v1.0.4** | Week 20 (Fri) | Paymob mobile wallet callback retry edge case; discount code case-insensitivity | 2 bugs | ✅ All 21 test suites passed |
| **v1.0.5** | Week 21 (Tue) | In-app feedback widget launch; Cloudflare cache purge on legal page edits | 3 items | ✅ All 21 test suites passed |
| **v1.0.6** | Week 21 (Thu) | Final hardening: M5 scorecard calculation engine; public signup GA toggle switch | 2 launch gates | ✅ All 21 test suites passed |

---

## 2. Daily Triage Matrix & Resolution Log

- **Day 1 (Week 19):**  
  - *Report:* Merchant reported error when entering Egyptian mobile starting with Eastern Arabic numerals `٠١٠...` in guest checkout.  
  - *Fix:* Added Unicode digit normalization `[٠-٩]` to `packages/eg-geo` before schema validation. Shipped in `v1.0.1`.
- **Day 4 (Week 19):**  
  - *Report:* 80mm thermal receipt printer clipped order summary notes on some Android POS devices.  
  - *Fix:* Added `word-break: break-word` and `@media print` CSS utility in `OrdersView.tsx`. Shipped in `v1.0.2`.
- **Day 8 (Week 20):**  
  - *Report:* Merchant needed to generate shipping labels for 10 orders at once.  
  - *Fix:* Implemented bulk shipment creation & consolidated PDF action. Shipped in `v1.0.3`.
- **Day 12 (Week 20):**  
  - *Report:* Customer WhatsApp reply with lowercase `confirm` instead of `تأكيد`.  
  - *Fix:* Expanded keyword parser in `whatsapp.service.ts` to accept `confirm`, `ok`, `تأكيد`, `تم`, `نعم`. Shipped in `v1.0.4`.
- **Day 16 (Week 21):**  
  - *Report:* Merchant requested dark mode for Admin console and custom domain verification indicator.  
  - *Fix:* Added domain DNS/SSL live indicator in Store Builder & Admin tab. Shipped in `v1.0.5`.
- **Day 19 (Week 21):**  
  - *Status:* Full regression sweep across monorepo — 0 open P1 bugs, 0 open P2 bugs. Shipped `v1.0.6`.

