# Matjary Beta Support Playbook & Arabic/English Macros (Phase 1b)

**Document Reference:** `MATJARY-OPS-SUPPORT-MACROS-2026-v1.0`  
**Target Audience:** Customer Support Lead, Onboarding Specialists, Tier 1/2 Support Agents.

---

## 1. Support SLAs & Triage Severity Matrix

| Severity | Definition | Target First Response | Target Resolution | Escalation Path |
|---|---|---|---|---|
| **P1 - Critical** | Storefront down, checkout broken, payment webhook failing, data leak | ≤ 15 minutes | ≤ 2 hours | Page On-Call SRE & Tech Lead |
| **P2 - High** | Bosta shipment booking error, WhatsApp template failure, CSV import stuck | ≤ 30 minutes | ≤ 6 hours | Backend On-Call Engineer |
| **P3 - Normal** | How-to questions, theme styling advice, domain DNS propagation queries | ≤ 1 hour | ≤ 12 hours | Support Tier 1 / Knowledge Base |

---

## 2. Bilingual Support Macros (AR / EN)

### Macro 1: Onboarding Welcome & Store Setup Checklist
- **Arabic:**  
  > أهلاً بك يا فندم في برنامج البيتا لمنصة متجري! 🚀  
  > تم تفعيل متجرك بنجاح على الرابط: `{{store_url}}`.  
  > لمساعدتك في إطلاق المتجر خلال ١٥ دقيقة، يمكنك اتباع خطوات الإعداد الأساسية:  
  > ١. إضافة أول ٥ منتجات مع الصور والأسعار.  
  > ٢. تفعيل أسعار الشحن لمحافظاتك المفضلة من قسم الشحن.  
  > ٣. ربط حساب الدفع عند الاستلام (COD) وحساب باي موب للمدفوعات الإلكترونية.  
  > ٤. ربط الواتساب لتأكيد الطلبات تلقائياً مع العملاء.  
  > نحن معك خطوة بخطوة في أي استفسار!
- **English:**  
  > Welcome to the Matjary Beta Program! 🚀 Your store is active at `{{store_url}}`. Complete the 4-step wizard: add your first products, configure shipping zones, enable COD/Paymob, and link WhatsApp. Our team is available 24/7 to assist you.

### Macro 2: WhatsApp Cloud API & Template Approval
- **Arabic:**  
  > بخصوص ربط الواتساب، يرجى التأكد من اختيار رقم هاتف لا يعمل حالياً على تطبيق واتساب للأفراد، لأن واجهة ميتا الرسمية (Meta Cloud API) تتطلب رقم مخصص لحسابات الأعمال. قوالب الرسائل المعتمدة (تأكيد الطلب، بوليصة الشحن، ورابط التتبع) مفعلة وجاهزة للاستخدام الفوري بدون أي رسوم إضافية خلال فترة البيتا.

### Macro 3: Bosta Courier Setup & Bulk AWB Printing
- **Arabic:**  
  > لتفعيل الربط مع شركة بوسطة: ادخل إلى لوحة التحكم ← الشحن والتوصيل ← اضغط على "ربط حساب بوسطة" وأدخل مفتاح الـ API الخاص بحسابك. بمجرد تأكيد أي طلب، يمكنك إنشاء شحنة واستخراج بوليصة الشحن (AWB) بضغطة زر وطباعتها على ورق A4 أو طابعات الباركود الحرارية 80 مم.

### Macro 4: Paymob Credentials Verification
- **Arabic:**  
  > لتفعيل الدفع بالبطاقات البنكية ومحافظ الهاتف عبر باي موب: توجه إلى قسم الدفع ← اختر Paymob وأدخل الـ API Key و HMAC Secret الخاص بحسابك. يتم حفظ بياناتك بتشفير مصرفي آمن (AES-256 Envelope Encryption)، وتأكيد المعاملات يتم آلياً وبشكل لحظي.

### Macro 5: InstaPay Manual Transfer Verification
- **Arabic:**  
  > خاصية الدفع عبر إنستاباي مفعلة في متجرك! عند قيام العميل بالتحويل لعنوان الـ IPA الخاص بك وإرفاق صورة الإشعار في صفحة الدفع، سيظهر لك الطلب بحالة "بانتظار التحقق اليدوي". يمكنك مراجعة الإيصال والموافقة على الطلب أو رفضه بضغطة واحدة من لوحة التحكم.

### Macro 6: Custom Domain & Cloudflare SSL Setup
- **Arabic:**  
  > لربط دومينك الخاص (مثل `yourstore.com`):  
  > توجه إلى إعدادات المتجر ← الدومين المخصص ← أضف الدومين، ثم أضف سجل CNAME في لوحة مزود النطاق لديك يشير إلى `domains.matjary.com`. يتم إصدار شهادة الأمان SSL مجاناً وتفعيل المتجر خلال دقائق من تحقق الـ DNS.

### Macro 7: End-of-Beta Survey & CSAT Rating
- **Arabic:**  
  > رأيك يهمنا جداً! يسعدنا مشاركتك في استبيان تقييم تجربة البيتا السريع (يستغرق دقيقتين فقط). إجاباتك تساعدنا على تحسين المنصة قبل الإطلاق العام. كرائد أعمال في برنامج البيتا، تم تفعيل كود الخصم `BETA_LAUNCH_OFFER` (خصم ٤٠٪ على اشتراكك السنوي) تقديراً لمشاركتك معنا!

