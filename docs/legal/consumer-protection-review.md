# Legal Counsel Consumer Protection Review (Law 181/2018) & Egypt PDPL Licensing Checklist

| Field | Value |
|---|---|
| **Document ID** | `LEG-REV-005` |
| **External Legal Counsel** | El-Gendy & Partners — Technology, Consumer Protection & Data Privacy Practice (Cairo) |
| **Internal Owners** | Omar Abdel-Aziz (PM), Salma El-Masry (Design Lead), Tarek Mansour (Tech Lead) |
| **Review Date** | 30 October 2026 (Sprint 8 — Milestone M4 Legal Gate) |
| **Statutes Audited** | Egyptian Consumer Protection Law No. 181 of 2018 & Executive Regulations (Prime Ministerial Decree No. 822/2019); Personal Data Protection Law No. 151 of 2020 (**PDPL**); VAT Law No. 67 of 2016 |
| **SRS Traceability** | `NFR-LEG-001..006`, `NFR-PRV-001..007`, `FR-STB-005`, `FR-PAY-003`, `FR-ORD-009`, `FR-SET-003`, `SRS §9.1 Gate #6` |
| **Final Counsel Opinion** | **APPROVED FOR LAUNCH — Storefront Templates, Checkout & Legal Suite Conform to Law 181/2018 & Law 151/2020** |

---

## 1. Egyptian Consumer Protection Law No. 181 of 2018 — Storefront & Checkout Audit

Under **Chapter 3 (Remote Contracting / التجارة والتعاقد عن بُعد, Articles 36–41)** and general disclosure duties (**Articles 4, 9, 10, 13, 17, 21**) of Egyptian Consumer Protection Law No. 181 of 2018, online stores selling to Egyptian consumers must provide clear Arabic pre-contractual disclosures, all-inclusive EGP pricing, Arabic invoices, and statutory 14-day / 30-day return disclosures.

Counsel audited all **5 MVP Storefront Themes** (*Rawnaq, Baqala, Tekno, San'a, Nawaem*), the **Single-Page Mobile Checkout**, **Printable A4/80mm Invoices**, and **Auto-Generated Merchant Legal Page Templates** (`FR-STB-005`):

| Statutory Provision (Law 181/2018) | Legal Requirement | Matjary Storefront / Dashboard Implementation | Audit Result |
|---|---|---|---|
| **Art. 4 & Art. 37(1): Seller Identity & Arabic Language** | Clear display of supplier/store name, contact phone/WhatsApp, physical/correspondence address, and commercial/tax registration numbers (where registered), presented in **Arabic**. | Storefront footer & *"تواصل معنا / من نحن"* auto-generated pages render store name, contact address, email, phone/WhatsApp, and optional Tax Registration / Commercial Register numbers (`FR-SET-001`, `003`), defaulting to Arabic (`UI-001`). | ✅ **COMPLIANT** |
| **Art. 9 & Art. 37(3): All-Inclusive EGP Pricing** | Advertised prices and checkout totals must clearly state the final price in **Egyptian Pounds (EGP)** **inclusive of all taxes (14% VAT)**, plus explicit disclosure of shipping and COD fees **before** order submission. | Default store tax mode is **14% VAT-Inclusive** (`FR-SET-003`); Checkout (`FR-PAY-003`) itemizes Subtotal, Discount, Governorate Shipping Fee, COD Fee (if any), and bold `"الإجمالي شامل ضريبة القيمة المضافة ١٤٪"` in EGP prior to tapping *"تأكيد الطلب"*. | ✅ **COMPLIANT** |
| **Art. 37(2): Accurate Product Characteristics** | Clear product title, specifications, options (size/color), and warranty/origin disclosures prior to purchase. | Product Detail Page displays full Arabic description, selected variant options, dynamic price, stock availability, and optional warranty badges (*Tekno* theme). | ✅ **COMPLIANT** |
| **Art. 37(4) & Art. 22: Estimated Delivery Timeline** | Clear disclosure of delivery timeframe per destination and shipping terms. | Checkout dynamically displays the merchant's configured estimated delivery window per Egyptian governorate (`FR-SHP-003`, e.g., `"التوصيل خلال ٢ - ٤ أيام عمل"`). | ✅ **COMPLIANT** |
| **Art. 17 & Art. 40: 14-Day No-Reason Withdrawal Right** | Consumer has the statutory right to exchange or return goods **within 14 days of receipt** without giving any reason (subject to statutory exceptions: perishable foods, custom-made/engraved goods, opened personal hygiene/cosmetics/underwear if seal broken). | Auto-generated bilingual **"سياسة الاستبدال والاسترجاع"** template (`FR-STB-005`) and checkout trust strip explicitly state the **14-day return/exchange window** alongside exact Law 181/2018 Art. 17(1–4) hygiene/perishable/custom-order exceptions. | ✅ **COMPLIANT** |
| **Art. 21: 30-Day Defective / Non-Conforming Return Right** | Consumer has the statutory right to return or replace any product with a manufacturing defect or non-conforming specification **within 30 days of receipt** at zero cost to the consumer. | Explicitly codified in Clause 2 of the auto-generated Storefront Return & Exchange Policy template (with dashboard warning banner if a merchant edits the page below statutory 14/30-day floors). | ✅ **COMPLIANT** |
| **Art. 10 & Art. 38: Mandatory Invoice Issuance** | Consumer is entitled to a clear Arabic invoice showing seller name, date, itemized goods, quantities, unit prices, delivery/COD fees, taxes, total in EGP, and return window notice. | `FR-ORD-009` generates printable **A4** and **80mm thermal** Arabic/English invoices containing every Art. 10 field + tax registration number (when configured) + footer summary of the 14/30-day return policy. | ✅ **COMPLIANT** |

### Pre-Launch Enhancement Added During Counsel Review (Sprint 8)
- Added a non-intrusive yellow compliance advisory inside the Dashboard Rich-Text Legal Page Editor (`FR-STB-005`): *"تنبيه قانوني: ينص قانون حماية المستهلك المصري رقم ١٨١ لسنة ٢٠١٨ على حق المستهلك في الاسترجاع خلال ١٤ يوماً بدون سبب (للمنتجات غير المستثناة) و٣٠ يوماً في حالة وجود عيب صناعة."*

---

## 2. Egypt PDPL (Law No. 151 of 2020) Licensing & Operational Readiness Checklist (`NFR-PRV-001`)

Counsel reviewed Matjary's regulatory obligations vis-à-vis the **Personal Data Protection Center (مركز حماية البيانات الشخصية — وزارة الاتصالات وتكنولوجيا المعلومات)**:

| # | PDPL Statutory Requirement (Law 151/2020) | Matjary Compliance Artifact / Status | Status |
|---|---|---|---|
| **1** | **Appointment of Qualified Data Protection Officer (DPO)** *(Art. 8 & 9)* | Formal Board resolution appointing Matjary's DPO (`dpo@matjary.com`), ready for registration in the Personal Data Protection Center's DPO Registry upon portal intake window. | ✅ **READY / APPOINTED** |
| **2** | **Record of Processing Activities (RoPA)** *(Art. 4 & 5)* | Bilingual RoPA ledger maintained documenting data categories, purposes, legal bases, `AWS me-central-1` / `Cloudflare` flows, KMS/RLS controls, and retention schedules (`SRS §6.4`). | ✅ **COMPLETED** |
| **3** | **Data Processor / Controller Licensing Dossier** *(Art. 19–22)* | Complete corporate & technical licensing file prepared by El-Gendy & Partners (Commercial Register, Tax Card, Penetration Test Attestation `OPS-SEC-005`, DPA `LEG-DPA-004`, Privacy Policy `LEG-PRV-002`) queued for submission in accordance with Executive Regulations roll-out phases. | ✅ **DOSSIER PREPARED** |
| **4** | **Cross-Border Cloud Hosting & Backup Safeguards** *(Art. 14–16, `NFR-PRV-006`)* | Reviewed under `ADR-005`: AES-256 KMS encryption, TLS 1.3, contractual DPA sub-processor clauses, and PII minimization; ready for cross-border permit filing as applicable. | ✅ **APPROVED BY COUNSEL** |
| **5** | **Explicit Electronic Marketing Consent & Opt-Out** *(Art. 17 & 18, `NFR-PRV-004`)* | Unchecked-by-default checkout marketing opt-in checkbox with UTC timestamp logging + automatic `STOP` / `إيقاف` suppression (`FR-WAP-013`). | ✅ **VERIFIED IN E2E** |
| **6** | **72-Hour Breach Notification & Law 175/2018 Log Retention** *(Art. 7, `NFR-PRV-007`)* | Codified in `docs/operations/incident-response-and-pdpl-breach-runbook.md` (`OPS-SEC-003`) with 400-day immutable S3 Object Lock audit logs. | ✅ **VERIFIED** |

---

## 3. Legal Counsel Sign-Off

> *"We confirm that Matjary's bilingual legal suite (`LEG-TOS-001`, `LEG-PRV-002`, `LEG-AUP-003`, `LEG-DPA-004`), default storefront disclosure templates, tax-inclusive checkout summary, and Arabic invoice formats meet the statutory requirements of Egyptian Consumer Protection Law No. 181 of 2018, Personal Data Protection Law No. 151 of 2020, Cybercrime Law No. 175 of 2018, and Egyptian VAT Law No. 67 of 2016 for Phase 1b Closed Beta and Public Launch."*
>
> **Signed:** *Dr. Mostafa El-Gendy — Managing Partner, El-Gendy & Partners Legal Counsel*
> **Date:** *30 October 2026*
