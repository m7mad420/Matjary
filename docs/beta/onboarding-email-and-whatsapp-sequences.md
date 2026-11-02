# Matjary Automated Merchant Onboarding Sequences (AR / EN)

**Document Reference:** `MATJARY-ONB-SEQUENCES-2026-v1.0`  
**Channels:** WhatsApp Business Notifications + Transactional Email (Amazon SES)  
**Objective:** Guide new merchants from sign-up to first live sale in ≤ 7 days.

---

## 1. Sequence Overview

```mermaid
flowchart TD
    D0["Day 0: Welcome + Wizard (15m to Live)"] --> D1["Day 1: Catalog & Themes (Add 5 Products)"]
    D1 --> D3["Day 3: Payments & Courier (Enable COD & Paymob)"]
    D3 --> D7["Day 7: Launch Marketing & WhatsApp Automation"]
    D7 --> D14["Day 14: Mid-Beta Optimization & Growth Tips"]
```

---

## 2. Sequence Templates

### Stage 1: Day 0 — Welcome & Rapid Launch (Within 5 minutes of sign-up)
- **WhatsApp Template:** `merchant_onboarding_welcome_v1`
  > أهلاً بك في عائلة متجري يا {{1}}! 🎉  
  > متجرك الإلكتروني أصبح جاهزاً الآن: {{2}}.  
  > افتح لوحة التحكم وابدأ إضافة أول منتج لك خلال دقائق: {{3}}  
  > فريقنا جاهز لمساعدتك عبر هذه المحادثة في أي وقت!
- **Email Subject:** `مرحباً بك في متجري — متجرك الإلكتروني جاهز للانطلاق! 🚀`
  > عزيزي/عزيزتي {{merchant_name}}،  
  > تهانينا! خطوتك الأولى نحو إدارة وتنمية تجارتك الإلكترونية في مصر بدأت اليوم.  
  > لقد قمنا بتجهيز متجرك بقالب عصري، وتفعيل الدفع عند الاستلام افتراضياً.  
  > [افتح لوحة التحكم الآن]({{dashboard_url}})

---

### Stage 2: Day 1 — Catalog & Products (24 hours after sign-up)
- **Trigger:** Store has < 3 products uploaded.
- **WhatsApp Template:** `merchant_onboarding_catalog_v1`
  > صباح الخير يا {{1}} ☀️  
  > نصيحة سريعة لمضاعفة مبيعاتك: المتاجر التي تضيف ٣ منتجات على الأقل مع صور واضحة تحقق أول عملية بيع خلال ٤٨ ساعة!  
  > يمكنك أيضاً رفع منتجاتك دفعة واحدة عبر ملف Excel بضغطة زر.  
  > [إضافة منتج جديد]({{catalog_url}})

---

### Stage 3: Day 3 — Shipping & Payments Verification
- **Trigger:** Store has products, but no custom shipping zones or online payment connected.
- **WhatsApp Template:** `merchant_onboarding_shipping_v1`
  > عملاؤك مستعدون للطلب! 📦  
  > هل قمت بتحديد أسعار التوصيل لمحافظاتك؟  
  > يمكنك الآن تفعيل الربط التلقائي مع شركة بوسطة أو تحديد تسعيرة شحن ثابتة لكل محافظة، بالإضافة لتفعيل الدفع الإلكتروني بالفيزا ومحافظ فودافون كاش عبر Paymob.  
  > [ضبط إعدادات الشحن والدفع]({{settings_url}})

---

### Stage 4: Day 7 — Store Launch & WhatsApp Automation
- **WhatsApp Template:** `merchant_onboarding_launch_v1`
  > مبروك وصول متجرك لأسبوعه الأول! 🎯  
  > لا تنس تفعيل ميزة "تأكيد الطلب عبر الواتساب" لتقليل مرتجعات الشحن بنسبة تتجاوز ٥٠٪، ونشر رابط متجرك على إنستجرام وفيسبوك.  
  > [تفعيل إشعارات الواتساب التلقائية]({{whatsapp_url}})

---

### Stage 5: Day 14 — Performance Review & Analytics Check
- **WhatsApp Template:** `merchant_onboarding_review_v1`
  > مرحباً {{1}} 📊  
  > قمنا بتجهيز تقرير أداء مبيعات متجرك خلال أول أسبوعين في لوحة التحكم.  
  > اطلع على المنتجات الأكثر طلباً ومعدلات إتمام الطلبات لتحسين حملاتك القادمة: {{2}}

