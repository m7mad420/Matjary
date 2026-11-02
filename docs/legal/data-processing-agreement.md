# اتفاقية معالجة البيانات الشخصية — Data Processing Agreement (DPA)

| البند / Field | التفاصيل / Details |
|---|---|
| **الوثيقة / Document** | اتفاقية معالجة البيانات بين التاجر ومنصة متجري (`LEG-DPA-004`) |
| **الأطراف / Parties** | التاجر (**المتحكم في البيانات / Data Controller**) ↔ شركة متجري (**معالج البيانات / Data Processor**) |
| **المرجعية التشريعية / Statutory Basis** | قانون حماية البيانات الشخصية المصري رقم ١٥١ لسنة ٢٠٢٠ (المواد ٤، ٥، ٦، ٧، ١٤) |
| **مرجعية المواصفات / SRS Mapping** | `NFR-PRV-002`, `NFR-PRV-005..007`, `NFR-SEC-003`, `006`, `007`, `009`, `FR-CRM-007`, `FR-ONB-013` |

> تُعد هذه الاتفاقية ملحقاً تعاقدياً ملزماً ومكملاً لـ **شروط وأحكام استخدام منصة متجري للتجار** فور إنشاء المتجر. / *This DPA forms an integral, binding addendum to the Matjary Merchant SaaS Terms of Service.*

---

## القسم الأول: النص العربي (اتفاقية معالجة البيانات الشخصية)

### ١. موضوع المعالجة وتحديد الأدوار (`NFR-PRV-002`)
1. يقر الطرفان بأنه فيما يتعلق بالبيانات الشخصية لعملاء متجر التاجر وموظفيه، يعمل **التاجر بصفته "المتحكم في البيانات" (Data Controller)** الذي يحدد أغراض ووسائل المعالجة، وتعمل **"متجري" بصفتها "معالج البيانات" (Data Processor)** عملاً بأحكام القانون المصري رقم ١٥١ لسنة ٢٠٢٠.
2. **نطاق المعالجة ومدتها:** تقتصر معالجة "متجري" للبيانات الشخصية على استضافة المتجر، إتمام الطلبات، إدارة المخزون والعملاء (`CRM`)، وتمرير البيانات اللازمة لبوابات الدفع وشركات الشحن ومنصة واتساب وفق إعدادات التاجر، وذلك طوال مدة سريان الاشتراك بالإضافة لفترات السماح القانونية.

### ٢. التزامات "متجري" بصفتها معالج البيانات
تلتزم "متجري" بما يلي:
1. **المعالجة بناءً على تعليمات التاجر فقط:** عدم استخدام بيانات عملاء التاجر لأي غرض تسويقي خاص بـ "متجري" أو بيعها أو مشاركتها مع أي طرف غير مصرح به.
2. **التزام السرية التام:** إلزام كافة المهندسين وموظفي الدعم المصرح لهم بتعهدات سرية تعاقدية صارمة وتقييد الوصول بمبدأ الحد الأدنى من الصلاحيات (`Least Privilege` + `2FA`).
3. **التدابير الأمنية التقنية والتنظيمية (`Annex A`):**
   - عزل بيانات كل تاجر عزلاً منطقياً صارماً في قاعدة البيانات عبر سياسات أمن الصفوف (`PostgreSQL 16 Row-Level Security`).
   - تشفير كافة البيانات أثناء النقل (`TLS 1.3`) وأثناء التخزين (`AES-256 KMS`)، وتشفير مفاتيح ربط التاجر (`Paymob / Bosta / Meta`) بتقنية التشفير المظروفي (`Envelope Encryption`).
   - حفظ سجلات تدقيق غير قابلة للتلاعب (`audit_logs`) لمدة لا تقل عن سنة كاملة عملاً بالقانون ١٧٥ لسنة ٢٠١٨.

### ٣. المعالجون الفرعيون المعتمدون (`Authorized Sub-Processors`)
يوافق التاجر على استعانة "متجري" بالمعالجين الفرعيين الضروريين لتشغيل الخدمة بموجب عقود تضمن ذات مستوى الحماية القانونية، وهم:
- **`Amazon Web Services (AWS)`:** البنية التحتية السحابية وقواعد البيانات المشفرة (`me-central-1` / `eu-central-1` للنسخ الاحتياطي).
- **`Cloudflare, Inc.`:** شبكة التوصيل (`CDN`)، جدار الحماية (`WAF`)، وشهادات `SSL` للدومينات المخصصة.
- **`Meta Platforms (WhatsApp Cloud API)` ومزود خدمة الأعمال المعتمد (`BSP`):** توصيل إشعارات وتأكيدات واتساب الرسمية.
- **`Amazon SES` وبوابة الرسائل النصية المصرية المرخصة:** إرسال رموز التحقق (`OTP`) والبريد الإجرائي.
*(ملاحظة: حسابات `Paymob` و`Bosta` يربطها التاجر مباشرةً بصفته متعاقداً أصيلاً معهما).*
تُخطر "متجري" التاجر قبل **١٥ يوماً** من إضافة أي معالج فرعي جوهري جديد.

### ٤. المساعدة في طلبات أصحاب البيانات والإخطار بالخروقات (`FR-CRM-007`, `NFR-PRV-007`)
- توفر "متجري" داخل لوحة التحكم أدوات خدمة ذاتية فورية تمكّن التاجر من تلبية طلبات عملائه (الاطلاع، التصحيح، الحذف، تصدير البيانات، وإيقاف الرسائل التسويقية) ضمن المواعيد القانونية.
- في حال وقوع أي خرق أمني للبيانات الشخصية على أنظمة "متجري"، تلتزم "متجري" بإخطار التاجر **دون تأخير غير مبرر وبحد أقصى ٤٨ ساعة** من اكتشافه، مع تقديم كافة التفاصيل الفنية اللازمة لتمكين الإخطار القانوني لمركز حماية البيانات الشخصية خلال مهلة الـ **٧٢ ساعة** المنصوص عليها في المادة (٧) من القانون ١٥١ لسنة ٢٠٢٠.

### ٥. النقل عبر الحدود وإرجاع وحذف البيانات عند انتهاء العقد (`NFR-PRV-006`, `FR-ONB-013`)
- تطبق "متجري" كافة الضمانات التشفيرية والتعاقدية اللازمة لاستضافة البيانات وحمايتها وفق متطلبات قانون حماية البيانات الشخصية المصري.
- عند إغلاق المتجر أو انتهاء الاشتراك، يتاح للتاجر خلال **٣٠ يوماً** تصدير كامل بياناته (`CSV / JSON`)، ثم تقوم "متجري" بحذف جميع البيانات الشخصية نهائياً من قواعد الإنتاج (وتُحذف من النسخ الاحتياطية المشفرة تلقائياً خلال دورة الـ ٣٠ يوماً)، باستثناء ما يوجب القانون المصري الاحتفاظ به.

---

## Part II: English Parallel Text (Data Processing Agreement)

### 1. Subject Matter & Roles (`NFR-PRV-002`)
1. Under **Egypt's Personal Data Protection Law No. 151 of 2020 (PDPL)**, **Merchant acts as Data Controller** of its shoppers' personal data, and **Matjary acts as Data Processor**.
2. **Scope & Duration:** Matjary processes shopper personal data (names, E.164 mobile numbers, delivery addresses, order records, and consent timestamps) solely to provide the hosted storefront, order management, CRM, and Merchant-configured third-party integrations for the term of Merchant's subscription plus applicable statutory grace windows.

### 2. Processor Obligations & Security Controls (`NFR-SEC-003..011`)
Matjary shall:
1. Process shopper data **exclusively on Merchant's documented instructions** and never sell, mine for cross-merchant advertising, or disclose shopper PII outside authorized sub-processors.
2. Bind all authorized personnel to strict confidentiality and MFA-enforced RBAC.
3. Maintain industry-grade Technical & Organizational Measures (**TOMs**):
   - Shared-schema tenant isolation enforced via **PostgreSQL 16 Row-Level Security (RLS)** and verified by automated CI cross-tenant tests.
   - `TLS 1.3` encryption in transit and **AWS KMS `AES-256`** encryption at rest across databases, Redis, S3 media, and off-site backups, plus envelope encryption for Merchant API credentials.
   - PCI DSS SAQ-A separation (no raw cardholder data touches Matjary servers) and tamper-evident `audit_logs` retained for ≥ 1 year.

### 3. Authorized Sub-Processors
Merchant authorizes Matjary to engage the following infrastructure sub-processors under written DPAs imposing equivalent PDPL obligations:
1. **Amazon Web Services (AWS)** — Compute, RDS PostgreSQL, Redis, S3 & KMS (`me-central-1` primary; `eu-central-1` encrypted DR backup vault).
2. **Cloudflare, Inc.** — Cairo/MENA Edge CDN, OWASP WAF, DDoS mitigation & Custom Hostnames SSL.
3. **Meta Platforms, Inc. / Certified WhatsApp BSP** — Official WhatsApp Cloud API delivery (when enabled by Merchant).
4. **Amazon SES & Licensed Egyptian SMS Aggregator** — Transactional email and OTP delivery.
Matjary will provide at least **15 days' prior notice** before onboarding any new material sub-processor.

### 4. Data Subject Requests & Breach Notification (`FR-CRM-007`, `NFR-PRV-007`)
- Matjary equips Merchant with built-in dashboard DSR tools to fulfill shopper requests for access, rectification, erasure, and marketing opt-out within PDPL timelines.
- In the event of a confirmed Personal Data Breach affecting Merchant's store data, Matjary will notify Merchant **without undue delay and within ≤ 48 hours** of discovery, providing full forensic scoping (`OPS-SEC-003`) to support timely **≤ 72-hour notification** to the **Egyptian Personal Data Protection Center**.

### 5. Cross-Border Safeguards, Audit Cooperation & Post-Termination Deletion (`NFR-PRV-006`, `FR-ONB-013`)
- Cross-border cloud storage adheres to `ADR-005` encryption, access-control, and PDPL compliance safeguards. Upon reasonable written request (up to once annually), Matjary makes available its independent penetration-test executive attestation (`OPS-SEC-005`) to demonstrate compliance.
- Following store closure, Merchant has **30 days** to export all data in `CSV/JSON` (`FR-SET-007`), after which Matjary permanently purges production records (and ages out encrypted backups within 30 days), save where retention is mandated by Egyptian tax or cybercrime law.
