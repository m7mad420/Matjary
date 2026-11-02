# سياسة الخصوصية وحماية البيانات الشخصية — Privacy Policy (Egypt PDPL Law No. 151/2020)

| البند / Field | التفاصيل / Details |
|---|---|
| **الوثيقة / Document** | سياسة الخصوصية وحماية البيانات الشخصية (`LEG-PRV-002`) |
| **المرجعية التشريعية / Statutory Basis** | قانون حماية البيانات الشخصية المصري رقم ١٥١ لسنة ٢٠٢٠ ولائحته التنفيذية |
| **مسؤول حماية البيانات / DPO Contact** | `dpo@matjary.com` |
| **مرجعية المواصفات / SRS Mapping** | `NFR-PRV-001..008`, `FR-CRM-007`, `FR-WAP-013`, `FR-STF-014`, `ADR-005`, `SRS §6.4` |

---

## القسم الأول: النص العربي (سياسة الخصوصية المتوافقة مع القانون رقم ١٥١ لسنة ٢٠٢٠)

### ١. الأدوار القانونية (المتحكم في البيانات ومعالج البيانات — `NFR-PRV-002`)
تلتزم منصة **متجري (Matjary)** بأحكام قانون حماية البيانات الشخصية المصري رقم ١٥١ لسنة ٢٠٢٠ (**"PDPL"**)، وتُحدد الأدوار القانونية بوضوح كما يلي:
1. **بيانات التجار وموظفيهم:** تعمل "متجري" بصفتها **المتحكم في البيانات (Data Controller)** فيما يخص بيانات حسابات التجار، الفوترة، وسجلات الدخول.
2. **بيانات المتسوقين (عملاء المتاجر):** يُعد **التاجر صاحب المتجر هو المتحكم في البيانات (Data Controller)** لبيانات عملائه، وتعمل "متجري" بصفتها **معالج البيانات (Data Processor)** نيابةً عن التاجر وبموجب تعليماته المحددة في اتفاقية معالجة البيانات (`DPA`).

### ٢. البيانات الشخصية التي نعالجها ومبدأ تقليل البيانات (`NFR-PRV-003`)
نجمع الحد الأدنى اللازم فقط لتشغيل المتجر وتنفيذ الطلبات:
- **من التجار والموظفين:** الاسم، رقم الهاتف المحمول بصيغة (`E.164`)، البريد الإلكتروني، اسم ونشاط المتجر، بيانات الفوترة الضريبية، وسجلات الأمان (`IP` ونوع المتصفح).
- **من المتسوقين عند إتمام الطلب:** الاسم الكامل، رقم الموبايل المصري للتحقق والتوصيل، عنوان التوصيل (المحافظة، المدينة، الشارع، العلامة المميزة)، البريد الإلكتروني (اختياري)، تفاصيل الطلبات، وحالة الموافقة التسويقية.
- **بيانات البطاقات البنكية (`CON-2` / `NFR-SEC-010`):** **لا تقوم "متجري" بتخزين أو معالجة أو تمرير أرقام البطاقات البنكية** على خوادمها نهائياً؛ تتم معالجة الدفع الإلكتروني مباشرة عبر صفحات مشفرة ومعتمدة (`PCI DSS`) لدى بوابة الدفع (`Paymob`).

### ٣. الأساس القانوني والموافقة التسويقية الصريحة (`NFR-PRV-004`, `FR-WAP-013`)
- تُعالج بيانات الطلبات لتنفيذ عقد البيع والتوصيل وإرسال إشعارات حالة الطلب الضرورية.
- **الرسائل التسويقية عبر واتساب أو الرسائل النصية أو البريد:** لا تُرسل إلا بناءً على **موافقة صريحة ومحددة وموثقة زمنياً (`Opt-In`)** يمنحها المتسوق عند الشراء، مع ضمان حق إلغاء الموافقة الفوري في أي وقت عبر إرسال كلمة **"إيقاف"** أو **"STOP"** على واتساب.

### ٤. أمن البيانات والاستضافة السحابية والنقل عبر الحدود (`NFR-PRV-006`, `ADR-005`)
- تُستضاف قواعد البيانات الأساسية في منطقة الشرق الأوسط السحابية (`AWS me-central-1`) مع نسخ احتياطية مشفرة ومعزولة في (`eu-central-1`) وشبكة توزيع محتوى (`Cloudflare`) داخل مصر، وفق الضوابط القانونية والتعاقدية المعتمدة لنقل وحماية البيانات بموجب القانون ١٥١ لسنة ٢٠٢٠.
- تُشفر جميع البيانات أثناء النقل ببروتوكول `TLS 1.3` وأثناء التخزين بمعيار `AES-256` عبر خدمة إدارة المفاتيح (`AWS KMS`)، مع عزل صارم لبيانات كل متجر عبر سياسات أمن الصفوف (`PostgreSQL RLS`).
- يُحظر استخدام أي بيانات شخصية حقيقية في بيئات التطوير والاختبار (`NFR-PRV-008`).

### ٥. مدد الاحتفاظ بالبيانات (`SRS §6.4`)
| فئة البيانات | مدة الاحتفاظ القانونية والتشغيلية |
|---|---|
| بيانات المتجر النشط | طوال مدة سريان اشتراك التاجر |
| المتجر المعلق لعدم السداد | ٩٠ يوماً، ثم إشعار التاجر بمهلة ٣٠ يوماً إضافية قبل الحذف النهائي |
| المتجر المغلق بطلب التاجر | فترة سماح ٣٠ يوماً ثم حذف نهائي |
| الفواتير والسجلات المالية والضريبية | ٥ سنوات على الأقل وفق القوانين الضريبية المصرية |
| سجلات الأمان والتدقيق الجنائي الرقمي | سنة واحدة على الأقل (٣٦٥–٤٠٠ يوم) عملاً بالقانون رقم ١٧٥ لسنة ٢٠١٨ |
| النسخ الاحتياطية المشفرة | ٣٠ يوماً بنظام التدوير التلقائي |

### ٦. حقوق صاحب البيانات الشخصية (`NFR-PRV-005`, `FR-CRM-007`)
يكفل القانون رقم ١٥١ لسنة ٢٠٢٠ لكل صاحب بيانات الحق في: **(١) العلم والاطلاع** على بياناته، **(٢) التصحيح والتحديث**، **(٣) المحو/الحذف ("الحق في النسيان")** ما لم يتعارض مع التزام قانوني بالاحتفاظ، **(٤) الاعتراض أو سحب الموافقة التسويقية**، و**(٥) الحصول على نسخة قابلة للنقل**.
- للمتسوقين: يمكن تقديم الطلب مباشرة للمتجر المعني، وتوفر "متجري" للتاجر أداة تنفيذ فورية لطلبات أصحاب البيانات داخل لوحة التحكم.
- للتجار أو للاستفسارات المباشرة: عبر مسؤول حماية البيانات `dpo@matjary.com` (يُبت في الطلبات خلال المواعيد القانونية وبحد أقصى ١٥ يوم عمل).

### ٧. ملفات تعريف الارتباط وبكسلات التسويق (`FR-STF-014`)
تستخدم واجهات المتاجر ملفات تعريف ارتباط أساسية فقط لحفظ سلة المشتريات (`30 يوماً`) واللغة. وفي حال تفعيل التاجر لبكسلات الإعلانات (`Meta Pixel`, `GA4`, `TikTok`, `Snapchat`)، يعرض المتجر شريط موافقة واضحاً، ولا يتم تحميل أي بكسل تسويقي إلا بعد موافقة الزائر.

---

## Part II: English Parallel Text (Platform & Storefront Privacy Policy)

### 1. Controller & Processor Roles Under Egypt PDPL (`NFR-PRV-001`, `002`)
Matjary complies with **Egypt's Personal Data Protection Law No. 151 of 2020 (PDPL)**:
- **Merchant & Staff Data:** Matjary acts as **Data Controller** for merchant account registration, billing, support, and security telemetry.
- **Shopper (End-Customer) Data:** Each **Merchant is the Data Controller** for its shoppers' personal data; Matjary acts strictly as **Data Processor** under the Merchant Data Processing Agreement (`DPA`).

### 2. Data Minimization & Categories Processed (`NFR-PRV-003`)
- **Merchants & Staff:** Name, E.164 mobile number, email, store profile, tax/billing details, and security audit logs.
- **Shoppers:** Full name, validated Egyptian E.164 mobile phone, delivery address (governorate, city, street, landmark), optional email, order items/history, and timestamped marketing consent flags.
- **Zero Card Data Storage (`CON-2`, `NFR-SEC-010`):** Matjary never collects, processes, or stores raw payment card numbers (PAN/CVV); card transactions execute exclusively inside PCI DSS-certified PSP hosted pages (Paymob).

### 3. Lawful Basis & Granular Marketing Opt-In (`NFR-PRV-004`, `FR-WAP-013`)
- Transactional order processing and delivery updates rely on contractual performance.
- Marketing messages (WhatsApp, SMS, email) require **explicit, unchecked-by-default, timestamped consent** at checkout and honor instant revocation via `"STOP"` or `"إيقاف"`.

### 4. Security Safeguards & Cross-Border Cloud Hosting (`NFR-PRV-006`, `ADR-005`)
- Hosted in AWS Middle East (`me-central-1`) with encrypted disaster-recovery backups in `eu-central-1` and Cairo Cloudflare Edge caching, protected by TLS 1.3 in transit, KMS `AES-256` at rest, envelope encryption for third-party tokens, and PostgreSQL Row-Level Security (RLS) tenant isolation.
- Non-production environments strictly prohibit real PII (`NFR-PRV-008`).

### 5. Retention Schedule (`SRS §6.4`)
Active store data is retained for the subscription lifetime; suspended stores for 90 + 30 days notice; merchant-closed stores for a 30-day grace period; tax/financial invoices for ≥ 5 years; tamper-evident security logs for ≥ 1 year (Law 175/2018); rolling backups for 30 days.

### 6. Data Subject Rights & DPO Contact (`NFR-PRV-005`, `FR-CRM-007`)
Data subjects may exercise rights of **access, rectification, erasure, portability, objection, and consent withdrawal** via the relevant Merchant (assisted by Matjary's built-in CRM DSR tooling) or by contacting Matjary's Data Protection Officer at **`dpo@matjary.com`**.

### 7. Cookies & Tracking Pixels (`FR-STF-014`)
Essential storage persists the shopping cart and locale. When a merchant configures marketing pixels (`Meta`, `GA4`, `TikTok`, `Snapchat`), a PDPL-compliant consent banner blocks pixel execution until explicit shopper opt-in.
