# Design System v0 — Matjary (متجري)

## 1. Design Principles
1. **Arabic-First & RTL-Native:** All components are engineered with logical properties (`start`, `end`, `margin-inline`) for effortless bidirectional rendering.
2. **Mobile-First for 360px:** Small merchants in Egypt manage orders predominantly on sub-$150 Android smartphones (Samsung Galaxy A-series, Redmi, Realme). Minimum viewport width is 360px.
3. **High Affordance & Speed:** Clear visual contrast, minimum 48px touch targets, low data usage, legible Arabic typography.

## 2. Color Palette
- **Primary Brand (Emerald Green - Trust & Commerce):**
  - `primary-50`: `#ECFDF5`
  - `primary-100`: `#D1FAE5`
  - `primary-500`: `#10B981` (Primary CTA)
  - `primary-600`: `#059669` (Hover / Active)
  - `primary-900`: `#064E3B`
- **WhatsApp Accent:**
  - `whatsapp-green`: `#25D366`
  - `whatsapp-dark`: `#128C7E`
- **Neutrals (Slate):**
  - `slate-50`: `#F8FAFC` (App background)
  - `slate-100`: `#F1F5F9` (Card / Section background)
  - `slate-200`: `#E2E8F0` (Border)
  - `slate-500`: `#64748B` (Muted text / icons)
  - `slate-900`: `#0F172A` (Headings & body text)
- **Status Colors:**
  - Success (Paid, Delivered): `#16A34A`
  - Warning (Pending COD, Low Stock): `#D97706`
  - Danger (Cancelled, Failed Payment): `#DC2626`
  - Info (In Transit, Shipped): `#2563EB`

## 3. Typography
- **Primary Arabic Font:** `Cairo` (Google Font - highly legible numerals and modern baseline).
- **Secondary Arabic / Display Font:** `Readex Pro` or `Alexandria`.
- **Primary Latin Font:** `Inter` (paired with Cairo).
- **Type Scale:**
  - `Display`: 28px / 36px (Bold)
  - `Heading 1`: 22px / 28px (Bold)
  - `Heading 2`: 18px / 24px (Semi-Bold)
  - `Body Regular`: 15px / 22px (Regular)
  - `Body Medium`: 15px / 22px (Medium)
  - `Caption / Meta`: 12px / 16px (Regular)

## 4. Spacing & Touch Targets
- Base unit: 4px grid.
- Touch target minimum: `48px` x `48px` for buttons, inputs, tabs, and toggles on mobile.
- Form field height: `48px`.

