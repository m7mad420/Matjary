# Dashboard Information Architecture & Mobile Wireframes (360px)

## 1. Mobile Navigation Structure (PWA Bottom Bar + Drawer)

```text
+--------------------------------------------------------+
| [=] متجري: متجر الأناقة                 [🔔 (3)] [👤] | (Top Bar: 56px)
+--------------------------------------------------------+
|                                                        |
|  [⚡ قائمة إطلاق المتجر: اكتملت 3 من 5 خطوات]          | (Checklist Card)
|                                                        |
|  +--------------------+  +--------------------+        |
|  | مبيعات اليوم       |  | الطلبات الجديدة    |        | (Metric Cards)
|  | 2,450 ج.م          |  | 5 طلبات             |        |
|  +--------------------+  +--------------------+        |
|                                                        |
|  آخر الطلبات المستلمة                                  |
|  +--------------------------------------------------+  |
|  | #1042 - سارة أحمد (القاهرة)           240 ج.م    |  |
|  | [دفع عند الاستلام: قيد التأكيد عبر واتساب 💬]     |  |
|  +--------------------------------------------------+  |
|  | #1041 - محمد محمود (الجيزة)           550 ج.م    |  |
|  | [تم الدفع: بطاقة إلكترونية ✅]                    |  |
|  +--------------------------------------------------+  |
|                                                        |
+--------------------------------------------------------+
| [🏠 الرئيسية] [📦 الطلبات] [➕ إضافة] [🏷️ المنتجات] [⚙️] | (Bottom Bar: 60px)
+--------------------------------------------------------+
```

## 2. Desktop Navigation Layout (≥1024px)
- **Left/Right Sidebar (RTL-aware):**
  - **Logo & Store Switcher**
  - **Home (الرئيسية)**
  - **Orders (الطلبات):** All Orders, Drafts, Abandoned Checkouts
  - **Products (المنتجات):** Catalog, Inventory, Categories, Collections
  - **Customers (العملاء):** Customer List, Segments
  - **WhatsApp Inbox (رسائل واتساب):** Team Inbox, Broadcasts, Templates
  - **Marketing (التسويق):** Discounts, Pixels
  - **Analytics (التقارير):** Sales, Best Sellers, Inventory Value
  - **Online Store (المتجر الإلكتروني):** Themes, Pages, Navigation, Domains
  - **Settings (الإعدادات):** Store Details, Payments, Shipping, Staff, Taxes
  - **Plan & Billing (الاشتراك والفواتير)**

## 3. Sprint 1 & 2 Core User Flows
- **Flow ONB-01 (Sign-up to Store Live):**
  1. Screen 1: Mobile Phone input + "إرسال رمز التحقق" (Send OTP).
  2. Screen 2: 4-digit OTP code entry.
  3. Screen 3: Store Name (e.g. "متجر زمردة") -> Auto-suggests subdomain: `zomoroda.matjary.com`.
  4. Screen 4: Business Category (Fashion/Beauty/Food/Handmade) + WhatsApp Number.
  5. Screen 5: Instant store provisioning with pre-filled sample theme -> Redirect to Dashboard.
- **Flow CAT-01 (Add First Product on Mobile):**
  1. Tap bottom `[➕ إضافة]` or "إضافة منتج".
  2. Product Title (Arabic required, English optional).
  3. Tap Camera icon to snap or select photos from phone gallery.
  4. Set Price in EGP (e.g. 290) and optional Compare-at price (e.g. 350).
  5. Toggle "الخيارات / المقاسات والألوان" (Variants: e.g. S, M, L).
  6. Tap "حفظ ونشر في المتجر" (Save and Publish).

