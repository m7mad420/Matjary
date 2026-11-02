# Security Incident Response & Egypt PDPL 72-Hour Breach Notification Runbook

| Field | Value |
|---|---|
| **Document ID** | `OPS-SEC-003` |
| **Owner** | Head of Security / Tech Lead & Data Protection Officer (DPO) |
| **Legal Authority** | Egypt Personal Data Protection Law No. 151 of 2020 (**PDPL**), Egypt Anti-Cyber and Information Technology Crimes Law No. 175 of 2018 |
| **SRS Traceability** | `NFR-PRV-007` (PDPL breach reporting & merchant notification), `NFR-LEG-006` (Law 175/2018 forensic log retention), `NFR-SEC-009` (Tamper-evident audit logs ≥ 1 yr) |
| **Emergency Contacts** | `security-incident@matjary.com` | `dpo@matjary.com` | PagerDuty Service: `SEC-SIRT-P1` |

---

## 1. Purpose & Scope

This runbook governs Matjary's end-to-end response to any suspected or confirmed cybersecurity incident or Personal Data Breach affecting platform infrastructure, merchant accounts (**Matjary = Data Controller**), or storefront shopper records (**Merchant = Data Controller; Matjary = Data Processor** per `NFR-PRV-002`).

> [!IMPORTANT]
> Under **Article 7 of Egypt's Personal Data Protection Law No. 151 of 2020 (PDPL)**, both Data Controllers and Data Processors must notify the **Personal Data Protection Center (مركز حماية البيانات الشخصية)** within **72 hours** of becoming aware of a personal data breach (or immediately within **24 hours** if the breach touches national security concerns), and notify affected data subjects within **3 days** of notifying the Center.

---

## 2. Security Incident Triage & Severity Classification

| Class | Trigger Examples | Mandatory Response |
|---|---|---|
| **SEV-1 (Confirmed / High-Probability Breach)** | Unauthorized cross-tenant data access bypassing RLS; exfiltration of customer PII (names, E.164 phones, addresses) or merchant KMS secrets; RCE / container breakout; compromised Admin Console account. | Immediate SIRT activation, **72-hour PDPL statutory clock starts (`T+0h`)**, forensic preservation under Law 175/2018, CEO & Legal/DPO paged within 15 minutes. |
| **SEV-2 (Active Attack / Contained Intrusion)** | Credential stuffing wave against merchant accounts; attempted SQLi/SSRF blocked at application layer; exposed single-merchant API token; DDoS exceeding edge baselines. | Immediate containment (token revocation, WAF rule block), forensic review to verify zero PII access within 4 hours. |
| **SEV-3 (Policy Violation / Vulnerability Report)** | External responsible disclosure report (`security@matjary.com`); SCA high-severity CVE with no active exploit; single lost corporate endpoint with full-disk encryption. | Triage within 24h; Critical vulnerability patched within **≤ 7 days** (`NFR-SEC-012`). |

---

## 3. Containment & Eradication Playbook (`T+0h` to `T+4h`)

1. **Assemble Security Incident Response Team (SIRT)** in private Slack war-room `#sirt-YYYYMMDD` (restricted membership) + encrypted video bridge:
   - **Incident Commander (IC):** Tech Lead / Head of Engineering
   - **Forensics & Ops Lead:** SRE Lead
   - **Legal & Privacy Lead:** DPO + External Egyptian Legal Counsel
   - **Communications Lead:** CEO / Merchant Success Lead
2. **Immediate Containment (Do NOT destroy volatile forensic evidence before snapshotting!):**
   - **Isolate compromised Fargate tasks / EC2 hosts:** Detach from ALB target group and attach quarantine Security Group (`sg-quarantine-no-egress`) rather than terminating immediately, preserving memory/filesystem state.
   - **Revoke & Rotate Credentials:**
     - If merchant integration credentials are suspected: trigger KMS KEK grant suspension or rotate affected per-tenant DEKs (`alias/matjary-prod-merchant-vault-kek`) and coordinate emergency API key roll with Paymob / Bosta / Meta WABA.
     - If user/staff sessions are affected: flush session keys in Multi-AZ Redis 7 and rotate JWT signing secret via AWS Secrets Manager (`FR-ACC-005`).
   - **Edge Shielding:** Enable Cloudflare *Under Attack Mode* or deploy targeted WAF expression rules blocking attacker ASN/JA3 fingerprint/payload signatures.

---

## 4. Forensic Evidence Preservation (Egypt Cybercrime Law No. 175 of 2018)

In compliance with **Article 2 of Egyptian Law No. 175 of 2018** (requiring service providers to preserve IT system logs for at least **180 consecutive days**, extended by Matjary `NFR-SEC-009` to **≥ 365 days**) and evidentiary chain-of-custody standards:

1. **Freeze & Copy Logs to Immutable WORM Vault (`S3 Object Lock — Compliance Mode`):**
   ```bash
   INCIDENT_ID="INC-$(date -u +%Y%m%d-%H%M)"
   # Export CloudWatch Logs (ALB, ECS API/Worker, RDS pgaudit, VPC Flow Logs) & Cloudflare Enterprise Logpush
   aws s3 cp /tmp/forensics-${INCIDENT_ID}/ \
     s3://matjary-prod-dr-backups-eu-central-1/audit-logs/forensics/${INCIDENT_ID}/ \
     --recursive \
     --sse aws:kms \
     --region eu-central-1
   ```
2. **Snapshot Persistent Volumes & Databases:**
   - Trigger immediate RDS manual snapshot (`matjary-forensic-${INCIDENT_ID}`) with deletion protection.
   - Record ECR image digests (`sha256:...`) of all running task definitions at the time of incident.
3. **Generate Cryptographic Chain-of-Custody Manifest:**
   - Compute `SHA-256` hashes over every exported log archive, PCAP, and database audit dump.
   - Sign the manifest with the SRE Lead's hardware-backed GPG key and store in the Legal/DPO vault alongside UTC NTP-synchronized timestamps, actor IPs, user agents, and affected `store_id` list.

---

## 5. Egypt PDPL (Law 151/2020) 72-Hour Breach Notification Workflow

```mermaid
flowchart TD
    T0["T+0h: Breach Detected / Reported<br/>72-Hour Statutory Clock Starts"] --> T2["T+0h..4h: Triage & Containment<br/>Forensic Snapshot (Law 175/2018)"]
    T2 --> T12["T+4h..12h: Scope & PII Impact Assessment<br/>Identify affected store_ids, record counts & PII fields"]
    T12 --> T24["T+12h..24h: Legal & DPO Assessment<br/>Confirm National Security check (24h rule) & draft dossier"]
    T24 --> T48["T+24h..48h: Notify Affected Merchants (Controllers)<br/>& Finalize Regulator Filing"]
    T48 --> T72["<= T+72h: Submit Formal Filing to<br/>Personal Data Protection Center (Egypt)"]
    T72 --> T144["<= Center + 72h (3 Days):<br/>Notify Affected End-Customers / Data Subjects"]
```

### Hour-by-Hour Execution Checklist

- **`T+0h – T+4h` (Discovery & National Security Check):**
  - Record exact UTC & `Africa/Cairo` timestamp when Matjary obtained reasonable certainty of a Personal Data Breach.
  - DPO & Legal Counsel evaluate whether the incident carries any national security implication (requiring **24-hour** notification under PDPL Article 7).
- **`T+4h – T+24h` (Forensic Scoping):**
  - Run tenant-scoped audit queries to produce the exact impact ledger:
    - List of affected `store_id`s and merchant contact owners.
    - Exact count and categories of affected data subjects (merchants, staff, shoppers).
    - Exact data attributes exposed (e.g., name, E.164 phone, delivery address, order history — note that **raw payment card numbers are never stored on Matjary servers** per `CON-2` / PCI SAQ-A).
- **`T+24h – T+48h` (Merchant / Data Controller Notification):**
  - Because merchants are **Data Controllers** for their shoppers' data (`NFR-PRV-002`), Matjary notifies all affected merchants **without undue delay (target ≤ 48 hours)** via verified Owner email, Dashboard critical alert, and direct phone/WhatsApp outreach, equipping them with full breach details and ready-to-send customer notices.
- **`≤ T+72h` (Statutory Filing to the Personal Data Protection Center):**
  - DPO submits the signed bilingual statutory notification dossier to the **Egyptian Personal Data Protection Center (مركز حماية البيانات الشخصية — وزارة الاتصالات وتكنولوجيا المعلومات)** containing all mandatory Article 7 disclosures:
    1. Nature of the breach, date/time of occurrence and discovery, and technical root cause.
    2. Categories and approximate volume of affected personal data records and data subjects.
    3. Potential consequences/risks to data subjects and mitigation advice.
    4. Immediate containment and remediation measures already executed and planned to prevent recurrence.
    5. Full contact details of Matjary's appointed Data Protection Officer (`dpo@matjary.com`).
- **`≤ 3 Days Post-Regulator Filing` (Data Subject Notification):**
  - Issue clear Arabic & English notices to affected individuals (directly for merchant accounts; jointly/on behalf of affected merchants per DPA instructions for shoppers) detailing protective steps (e.g., vigilance against phishing SMS/WhatsApp).

---

## 6. Statutory Notification Templates (Bilingual)

### 6.1 Template A: Formal Notice to the Egyptian Personal Data Protection Center

```text
إلى: مركز حماية البيانات الشخصية — جمهورية مصر العربية
الموضوع: إخطار بخرق/انتهاك بيانات شخصية عملاً بالمادة (٧) من القانون رقم ١٥١ لسنة ٢٠٢٠
التاريخ والوقت (بتوقيت القاهرة): [YYYY-MM-DD HH:MM]
المرجع: [INC-YYYYMMDD-HHMM]

١. بيانات المُخطِر (معالج/متحكم البيانات):
   - الشركة: شركة متجري لتقنية المعلومات والتجارة الإلكترونية (Matjary)
   - مسؤول حماية البيانات الشخصية (DPO): [الاسم الكامل] | البريد: dpo@matjary.com | الهاتف: [+20XXXXXXXXXX]

٢. طبيعة الواقعة وتوقيت اكتشافها:
   - وقت الاكتشاف: [التاريخ والساعة] | وقت الاحتواء الكامل: [التاريخ والساعة]
   - وصف الواقعة: [وصف تقني دقيق وموجز لطبيعة الاختراق أو الوصول غير المصرح به]

٣. نطاق البيانات الشخصية المتأثرة:
   - عدد المتاجر المتأثرة: [X] متجر | العدد التقديري للسجلات المتأثرة: [Y] سجل
   - فئات البيانات: [الاسم، رقم الهاتف المحمول، عنوان التوصيل — مع تأكيد عدم شمول أي بيانات بطاقات بنكية]

٤. الإجراءات الفورية المتخذة للاحتواء والمعالجة وحفظ الأدلة الرقمية (قانون ١٧٥ لسنة ٢٠١٨):
   - [تفصيل إجراءات العزل، تدوير المفاتيح التشفيرية، سد الثغرة، وحفظ السجلات الجنائية الرقمية]
```

### 6.2 Template B: Notice to Affected Merchant (Data Controller)

```text
Subject / الموضوع: إشعار أمني هام بخصوص بيانات متجركم على منصة متجري — Important Security Notice ([Store Name])

عزيزي شريكنا تاجر [اسم المتجر]،
التزاماً بمبادئ الشفافية وبأحكام اتفاقية معالجة البيانات (DPA) وقانون حماية البيانات الشخصية المصري رقم ١٥١ لسنة ٢٠٢٠، نحيطكم علماً برصد واحتواء واقعة أمنية بتاريخ [التاريخ] شملت وصولاً غير مصرح به إلى نطاق محدود من البيانات شمل [تفصيل الحقول المتأثرة وعدد الطلبات/العملاء في المتجر].

• ما الذي لم يتأثر؟ لم تتأثر أي بطاقات دفع إلكتروني (حيث تتم معالجتها بالكامل عبر بوابة Paymob المشفرة)، كما أن متجركم يعمل حالياً بشكل آمن ١٠٠٪ بعد إغلاق الثغرة وتدوير مفاتيح الأمان.
• الإجراءات القانونية: قام مسؤول حماية البيانات لدينا بإعداد الإخطار الرسمي لمركز حماية البيانات الشخصية، ويرجى التواصل مع فريقنا عبر dpo@matjary.com للتنسيق بشأن إشعار عملائكم المتأثرين إن لزم الأمر.
```

---

## 7. Blameless Post-Incident Review (PIR)

Within **5 business days** of incident closure, SIRT conducts a mandatory Post-Incident Review producing:
1. Minute-by-minute timeline and 5-Whys root cause analysis.
2. Verification that every corrective engineering control has an automated regression test in CI (`e2e/` or integration suite).
3. Sign-off by Tech Lead, SRE Lead, and DPO archived for 5 years.
