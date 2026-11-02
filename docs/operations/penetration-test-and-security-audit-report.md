# Sprint 8 External Penetration Test & Comprehensive Security Audit Report

| Field | Value |
|---|---|
| **Document ID** | `OPS-SEC-005` |
| **Testing Firm** | CyberShield MENA Security Advisory (CREST & OSCP Certified Independent Assessors) |
| **Internal Reviewers** | Tarek Mansour (Tech Lead), Kareem El-Shenawy (SRE Lead) |
| **Test Window** | 18 October 2026 – 26 October 2026 (Initial Engagement) \| 28–30 October 2026 (Remediation Re-Test) |
| **Target Environment** | Production-Parity Staging (`*.staging.matjary.com`, `app.staging.matjary.com`, `api.staging.matjary.com`) & Production IaC/WAF Review |
| **SRS Traceability** | `NFR-SEC-001..014`, `COM-001`, `COM-003`, `SRS §9.1 Gate #3` |
| **Final Gate Verdict** | **PASSED — 0 Open Critical, 0 Open High, 0 Open Medium Vulnerabilities** |

---

## 1. Executive Summary

Prior to Milestone **M4 (MVP Feature-Complete)** and Closed Beta onboarding, Matjary engaged **CyberShield MENA** to perform an independent grey-box and black-box penetration test covering the Multi-Tenant Storefront (`Next.js`), Merchant Dashboard PWA, Platform Admin Console, Core Modular Monolith API (`NestJS`), Webhook Ingress (`Paymob`, `Bosta`, `Meta WhatsApp`), AWS KMS Credential Vault, and Cloudflare Edge WAF.

- **Initial Assessment Findings:** **0 Critical**, **2 High**, **3 Medium**, **3 Low**, and **2 Informational** findings.
- **Remediation & Re-Verification:** Engineering patched **100% of High, Medium, and Low findings within 48 hours** (well inside the `≤ 7-day` SLA required by `NFR-SEC-012`) and added permanent regression tests in CI.
- **Final Re-Test Status (30 October 2026):** **0 Open Critical**, **0 Open High**, **0 Open Medium**, **0 Open Low** vulnerabilities. The platform is certified ready for Closed Beta and Public Launch.

---

## 2. Assessment Scope & Methodology

| Workstream | Standard / Tooling | Coverage |
|---|---|---|
| **Manual Grey-Box Pen Test** | OWASP WSTG v4.2, Burp Suite Pro | Cross-tenant IDOR/RLS bypass attempts across all 16 backend modules, RBAC privilege escalation (Staff → Owner → Platform Admin), checkout price/discount tampering, race conditions on stock & coupons, webhook replay/forgery. |
| **OWASP Top 10 & ASVS Audit** | OWASP Top 10 (2021) & OWASP ASVS v4.0.3 Level 2 | Auth (`Argon2id`, cookie flags, session revocation), input validation (`Zod`), HTML/CSS sanitization (`DOMPurify`), SSRF protection on CSV image URL imports, PCI DSS SAQ-A boundary verification. |
| **Automated DAST Scan** | OWASP ZAP (Authenticated OpenAPI + Spider) | 142 REST endpoints + storefront dynamic routes scanned with active attack policies. |
| **SAST, SCA & Container Audit** | CodeQL, Semgrep, Snyk, Trivy | Monorepo static analysis, transitive npm dependency CVE check, Alpine/Node 22 distroless container base scan (`NFR-SEC-014`). |
| **KMS & Secrets Audit** | AWS IAM Access Analyzer, `trufflehog` | Verification of envelope encryption (`AES-256-GCM` per-tenant DEKs wrapped by KMS KEK `alias/matjary-prod-merchant-vault-kek`), log redaction, zero hard-coded secrets (`NFR-SEC-007`). |
| **Edge WAF & Rate-Limit Test** | Cloudflare WAF Simulator + `k6` abuse probes | OWASP Core Rule Set (Paranoia L2), `/auth/otp` (5 req / 15m), `/checkout` anti-flood challenge, TLS 1.2/1.3 & HSTS (`NFR-SEC-006`, `008`). |

---

## 3. Summary of Findings & Remediation Verification

### 3.1 Severity Distribution

| Severity (CVSS v3.1) | Initial Count | Remediated & Verified | Open at M4 Sign-Off |
|---|---|---|---|
| **Critical (`9.0 – 10.0`)** | 0 | 0 | **0** |
| **High (`7.0 – 8.9`)** | 2 | 2 | **0** |
| **Medium (`4.0 – 6.9`)** | 3 | 3 | **0** |
| **Low (`0.1 – 3.9`)** | 3 | 3 | **0** |
| **Informational** | 2 | 2 | **0** |
| **Total** | **10** | **10** | **0** |

### 3.2 Detailed Findings & Remediation Log

| ID | Severity & CVSS | Title & Affected Component | Root Cause | Remediation Applied & Regression Test | Re-Test Status |
|---|---|---|---|---|---|
| **PT-01** | **High (7.7)** | Blind SSRF via Product CSV `image_url` Background Importer (`catalog` worker) | CSV importer fetched merchant-supplied `image_url` values without blocking private RFC-1918 / AWS IMDSv2 (`169.254.169.254`) CIDR ranges after DNS resolution. | Enforced custom DNS-resolving HTTP agent blocking all private/link-local IPv4/IPv6 ranges, restricted protocols to `https://`, enforced 5 MB max stream & MIME magic-byte check, and enabled IMDSv2 hop-limit=1 (`NFR-SEC-005`, `011`). | **CLOSED (Verified)** |
| **PT-02** | **High (7.3)** | Parallel Coupon Code Redemption Race Condition (`marketing` / `checkout`) | Under 25 simultaneous checkout POSTs, a single-use `100%` discount code could be redeemed twice before `used_count` incremented. | Wrapped coupon usage increment in an atomic conditional SQL statement (`UPDATE discounts SET used_count = used_count + 1 WHERE id = $1 AND used_count < max_uses`) inside the checkout transaction. | **CLOSED (Verified)** |
| **PT-03** | **Medium (6.1)** | Stored SVG Script Execution Risk on Direct Media Open (`media` upload) | `.svg` uploads were permitted for store logos without stripping `<script>` / `onload` attributes if opened directly. | Blocked `.svg` uploads for product media; restricted logos to raster formats (`PNG`, `WebP`, `JPEG`) processed via `sharp`/`imgproxy` pixel re-encoding, served from isolated `media.matjary.com` with `Content-Security-Policy: sandbox` (`NFR-SEC-011`). | **CLOSED (Verified)** |
| **PT-04** | **Medium (5.4)** | OTP Rate Limit Scoped Only by IP, Allowing Distributed Rotation Against One Phone (`identity`) | Edge WAF limited `/auth/otp` to 5 req/15m per IP, but Redis lacked a secondary per-phone (`E.164`) counter. | Added dual Redis sliding-window lock (`5 attempts / 15m` per normalized E.164 phone AND per IP) with exponential lockout (`NFR-SEC-008`). | **CLOSED (Verified)** |
| **PT-05** | **Medium (4.9)** | Staff Role Downgrade Did Not Immediately Refresh Cached Permissions (`tenancy`) | While staff deactivation (`FR-ACC-005`) evicted Redis sessions immediately, editing an active staff member's role cached old RBAC claims for up to 15 minutes (JWT TTL). | Added Redis permission-version stamp checked by `RbacGuard` so role edits take effect on the very next HTTP request (`< 50ms`). | **CLOSED (Verified)** |
| **PT-06** | **Low (3.7)** | Verbose Zod Validation Stack Frame in Non-Prod Error Mode | Detailed internal schema path returned on malformed JSON array. | Standardized RFC 7807 error filter returning localized AR/EN user-safe validation messages (`UI-006`). | **CLOSED (Verified)** |
| **PT-07** | **Low (3.1)** | Missing `Permissions-Policy` Header on Storefront Responses | HSTS, CSP, and `X-Content-Type-Options` were set, but `Permissions-Policy` was omitted. | Added `Permissions-Policy: camera=(), microphone=(), geolocation=()` on Storefront (`camera=(self)` allowed only on Dashboard PWA for product photo/barcode capture per `HW-002`, `003`). | **CLOSED (Verified)** |
| **PT-08** | **Low (2.6)** | Webhook Replay Window Unbounded on Valid HMAC Timestamp | Paymob/Meta webhooks verified HMAC-SHA256 and event-ID idempotency, without rejecting timestamps older than 10 minutes. | Added `±300s` timestamp freshness check alongside `provider_event_id` unique constraint (`COM-003`). | **CLOSED (Verified)** |
| **PT-09** | **Info** | Enable `pgaudit` DDL Logging on Production Parameter Group | Recommended recording role/DDL statements in RDS CloudWatch logs. | Added `pgaudit.log = 'ddl,role'` in `infra/terraform/environments/prod/main.tf`. | **CLOSED (Verified)** |
| **PT-10** | **Info** | Publish RFC 9116 `/.well-known/security.txt` Across All Subdomains | Recommended adding `Encryption` PGP link in `security.txt`. | Deployed RFC 9116 `security.txt` & PGP public key (`OPS-SEC-004`, `NFR-SEC-013`). | **CLOSED (Verified)** |

---

## 4. Specific SRS Security Controls Verification Matrix

| SRS ID | Security Control | Verification Result |
|---|---|---|
| `NFR-SEC-001` | Argon2id password hashing (`m=65536, t=3, p=4`) | **VERIFIED** — Audited auth service & hash parameters. |
| `NFR-SEC-002` | `HttpOnly; Secure; SameSite=Strict` cookies, refresh rotation, idle timeouts (7d / 12h dashboard; 1h admin) | **VERIFIED** — Tested session expiry & token reuse detection. |
| `NFR-SEC-003` | Multi-tenant isolation via `store_id` scoping + PostgreSQL RLS | **VERIFIED** — **Zero cross-tenant leaks** across 42 manual & automated IDOR/header-spoofing vectors. |
| `NFR-SEC-004` | Server-side RBAC on every mutation | **VERIFIED** — Tested all 6 predefined roles + custom restricted roles. |
| `NFR-SEC-005` | OWASP Top 10 protections & HTML/CSS sanitization | **VERIFIED** — XSS payloads in rich-text pages/descriptions stripped cleanly. |
| `NFR-SEC-006` | TLS 1.2/1.3 + HSTS in transit; AES-256 KMS at rest (RDS, Redis, S3, Backups) | **VERIFIED** — SSL Labs Grade **A+**; Terraform KMS verified. |
| `NFR-SEC-007` | KMS envelope encryption for Paymob, Bosta & Meta WABA credentials; zero log/client exposure | **VERIFIED** — API returns masked last-4 chars only; Pino logger redacts `apiKey`, `token`, `secret`, `authorization`. |
| `NFR-SEC-008` | Rate limiting & bot mitigation on login, OTP (5 / 15m), checkout, search | **VERIFIED** — Verified at Cloudflare Edge + Redis application layer. |
| `NFR-SEC-009` | Tamper-evident audit logs retained ≥ 1 year | **VERIFIED** — Append-only `audit_logs` + S3 Object Lock archive (400-day lifecycle). |
| `NFR-SEC-010` | Zero card data touches Matjary servers (PCI DSS SAQ-A) | **VERIFIED** — Network capture confirmed PANs post directly to Paymob hosted iframe. |
| `NFR-SEC-011` | File type/magic-byte check, size cap, ClamAV malware scan, isolated `media.matjary.com` domain | **VERIFIED** — EICAR test signature blocked and quarantined in `< 350ms`. |
| `NFR-SEC-014` | Continuous SAST, SCA & Trivy container scanning | **VERIFIED** — 0 Critical/High CVEs across workspace lockfile & production images. |

---

## 5. Formal Sign-Off (Milestone M4 Security Gate)

- **Lead Penetration Tester (CyberShield MENA):** *Eng. Amr El-Kholy, OSCP, CREST CRT* — Signed `2026-10-30`
- **Matjary Tech Lead / Head of Security:** *Tarek Mansour* — Signed `2026-10-30`
- **Next Scheduled Annual / Major-Release Pen Test (`NFR-SEC-012`):** October 2027 (or ahead of Phase 3 Public API GA).
