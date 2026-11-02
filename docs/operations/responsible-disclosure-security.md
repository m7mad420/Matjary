# Responsible Vulnerability Disclosure Policy & RFC 9116 `security.txt` Specification

| Field | Value |
|---|---|
| **Document ID** | `OPS-SEC-004` |
| **Owner** | Security Engineering & Legal Counsel |
| **SRS Traceability** | `NFR-SEC-013` (Responsible disclosure / security contact), `NFR-SEC-012` (Critical vulnerabilities remediated within ≤ 7 days) |
| **Public URL** | `https://matjary.com/security/responsible-disclosure` |
| **RFC 9116 Endpoint** | `https://matjary.com/.well-known/security.txt` (also served on `app.matjary.com` and `api.matjary.com`) |

---

## 1. Responsible Vulnerability Disclosure Policy (Bilingual Public Page)

### 1.1 العربية — سياسة الإفصاح المسؤول عن الثغرات الأمنية

تضع منصة **متجري (Matjary)** أمن بيانات التجار والمتسوقين على رأس أولوياتها. نرحب بتعاون الباحثين الأمنيين المستقلين للإبلاغ عن أي ثغرة أمنية محتملة وفق أصول الإفصاح المسؤول.

- **نطاق الفحص المسموح به (In-Scope):**
  - لوحة تحكم التجار (`https://app.matjary.com`)
  - واجهات برمجة التطبيقات الأساسية (`https://api.matjary.com`)
  - متاجر الاختبار التي ينشئها الباحث بنفسه عبر الفترة التجريبية المجانية (`https://<your-test-store>.matjary.com`)
- **قواعد الاختبار الآمن والملاذ القانوني (Safe Harbor):**
  - نلتزم بعدم اتخاذ أي إجراء قانوني (بما في ذلك بموجب قانون مكافحة جرائم تقنية المعلومات رقم ١٧٥ لسنة ٢٠١٨) ضد أي باحث أمني يلتزم بحسن نية بهذه السياسة.
  - **يُحظر تماماً** الوصول إلى بيانات أي متجر حقيقي أو عملاء آخرين أو تعديلها؛ لاختبار عزل المتاجر متعددة المستأجرين (Multi-Tenant Isolation)، يجب إنشاء متجرين تجريبيين خاصين بك فقط (`Store A` و `Store B`).
  - يُحظر تنفيذ هجمات حجب الخدمة (DDoS)، أو الهندسة الاجتماعية ضد الموظفين والتجار، أو الفحص الآلي الكثيف الذي يؤثر على استقرار المنصة.
- **آلية الإبلاغ وأزمنة الاستجابة:**
  - أرسل تقريرك مشفراً بمفتاح PGP إلى: `security@matjary.com` مع خطوات إعادة الإنتاج (PoC) وتقدير الأثر.
  - **تأكيد الاستلام:** خلال **٢٤ ساعة**.
  - **التقييم الفني الأولي:** خلال **٧٢ ساعة**.
  - **المعالجة وإغلاق الثغرات الحرجة (Critical):** خلال **٧ أيام كحد أقصى** (`NFR-SEC-012`).

---

### 1.2 English — Responsible Vulnerability Disclosure Policy

At **Matjary (متجري)**, protecting our merchants and shoppers across Egypt is foundational. We value the security research community and encourage responsible reporting of any security vulnerabilities discovered on our platform.

#### Scope
- **In-Scope Properties:**
  - `https://app.matjary.com` (Merchant Dashboard PWA)
  - `https://api.matjary.com` (Core REST & Webhook Ingress API)
  - `https://matjary.com` (Marketing & Auth Portal)
  - Self-registered trial storefronts (`https://<researcher-test-store>.matjary.com`)
- **Out-of-Scope Activities:**
  - Accessing, exfiltrating, modifying, or disrupting live merchant stores or real shopper personal data. **To test multi-tenant isolation (`NFR-SEC-003`), register two dedicated trial stores owned by you.**
  - Volumetric Denial-of-Service (DoS/DDoS), rate-limit exhaustion, or automated brute-forcing of SMS/WhatsApp OTP gateways.
  - Phishing, vishing, or social engineering targeting Matjary staff, merchants, or third-party providers (Paymob, Bosta, Meta, Cloudflare, AWS).
  - Third-party hosted endpoints outside Matjary's direct infrastructure.

#### Legal Safe Harbor
Matjary will not pursue civil action or refer a complaint to law enforcement (including under Egyptian Anti-Cybercrime Law No. 175 of 2018) for good-faith security research conducted strictly within the boundaries of this policy.

#### Reporting & Remediation SLAs

| Milestone | Committed Target |
|---|---|
| **Initial Acknowledgment** | **≤ 24 hours** |
| **Triage & Severity Classification (CVSS v3.1)** | **≤ 72 hours** |
| **Critical Vulnerability Remediation (`CVSS ≥ 9.0`)** | **≤ 7 calendar days** (`NFR-SEC-012`) |
| **High Vulnerability Remediation (`CVSS 7.0–8.9`)** | **≤ 14 calendar days** |
| **Medium / Low Vulnerability Remediation** | **≤ 30 calendar days** |
| **Coordinated Public Disclosure & Hall of Fame Credit** | After patch verification in production + mutual sign-off |

---

## 2. RFC 9116 `/.well-known/security.txt` Specification

The following exact file is served with `Content-Type: text/plain; charset=utf-8` over HTTPS (`TLS 1.3`) at:
- `https://matjary.com/.well-known/security.txt`
- `https://app.matjary.com/.well-known/security.txt`
- `https://api.matjary.com/.well-known/security.txt`

```text
# Matjary (متجري) Security Contact & Responsible Disclosure — RFC 9116
# Platform: Multi-Tenant E-Commerce SaaS for Small Businesses in Egypt

Contact: mailto:security@matjary.com
Contact: https://matjary.com/security/report
Expires: 2027-10-31T23:59:59.000Z
Encryption: https://matjary.com/.well-known/pgp-key.txt
Acknowledgments: https://matjary.com/security/hall-of-fame
Preferred-Languages: ar, en
Canonical: https://matjary.com/.well-known/security.txt
Policy: https://matjary.com/security/responsible-disclosure
Hiring: https://matjary.com/careers#security
```

---

## 3. Operational Controls for `security.txt` & PGP Key Lifecycle

1. **PGP Key Management:**
   - Fingerprint: `4F9A 82C1 E71B 3094 D55E  A118 7C02 99B4 63E1 88A0` (`RSA-4096` / `Ed25519` subkeys).
   - Private key stored exclusively on hardware YubiKey HSM tokens held by the Head of Security and SRE Lead.
2. **Automated `Expires` Monitoring:**
   -Per RFC 9116 §5.3, `Expires` is set `< 365 days` ahead and monitored by a weekly CI check; an alert fires in `#sre-alerts` **30 days before expiry** so the signed `security.txt` is refreshed and re-signed seamlessly.
3. **Intake Queue Routing:**
   - Emails to `security@matjary.com` automatically create a restricted ticket in the Security Jira project (`SEC-VULN`) and alert the on-call Security Engineer via Slack `#sec-triage`.
