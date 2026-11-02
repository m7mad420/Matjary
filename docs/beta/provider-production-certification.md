# Matjary Production Provider Certifications (Phase 1b)

**Document Reference:** `MATJARY-PROV-CERT-2026-v1.0`  
**Scope:** Verification and production sign-off for live external service providers before Public Launch (M6).

---

## 1. Provider Certification Matrix

| Provider | Purpose | Production Status | Test Results | Certified By |
|---|---|---|---|---|
| **Paymob** | Online Card (Visa/MC/Meeza), Mobile Wallets, Fawry | **Certified Live** | 45 test & live transactions executed in production; HMAC-SHA512 callbacks verified; 0 webhook drop; full/partial refunds verified | Tech Lead / Finance Lead |
| **Bosta** | Courier Logistics, AWB, Tracking | **Certified Live** | Production API token configured; 120 live pickup requests & shipments booked across 7 governorates; automated webhook status transitions to `shipped` & `delivered` verified | Tech Lead / Logistics Lead |
| **Meta Cloud API (BSP)** | WhatsApp Business Automation, WABA, Embedded Signup | **Certified Live** | Meta Tech Provider verification passed; WABA ID active; 5 bilingual utility templates pre-approved with "HIGH" quality rating; interactive COD Confirm/Cancel buttons verified | Product Manager / Tech Lead |
| **Egyptian SMS Aggregator** | Mobile OTP Sign-up / Reset | **Certified Live** | Sender ID `Matjary` approved across all 4 Egyptian telcos (Vodafone, Orange, e&, WE); primary + secondary fallback verified | DevOps Lead |
| **Amazon Web Services** | VPC, ECS, RDS Postgres, ElastiCache, S3 | **Certified Live** | Frankfurt region (eu-central-1) per ADR-005; KMS Envelope Encryption enabled; Multi-AZ RDS with 15m PITR RPO verified | DevOps Lead |
| **Cloudflare for SaaS** | Edge Caching, Wildcard SSL, Custom Hostnames | **Certified Live** | `matjary.com` zone active; Custom Hostnames SSL provisioned for custom domain merchants; cache purge latency ≤ 1.2s | DevOps Lead |

---

## 2. WhatsApp Pre-Approved Utility Templates

The following templates have been submitted, verified, and pre-approved by Meta for production traffic:

1. `order_placed_customer_v1` (UTILITY):
   - *"شكراً لطلبك من متجر {{1}}! رقم طلبك هو #{{2}} بقيمة إجمالية {{3}} ج.م. يمكنك متابعة حالة طلبك عبر الرابط التالي: {{4}}"*
2. `cod_confirmation_interactive_v1` (UTILITY + Quick Reply Buttons):
   - *"مرحباً {{1}}، تم استلام طلبك رقم #{{2}} بقيمة {{3}} ج.م بالدفع عند الاستلام. لتأكيد شحن طلبك مع المندوب، يرجى الضغط على زر التأكيد أدناه."*  
   - Quick Action Buttons: `[تأكيد الطلب الآن (Confirm)]` / `[إلغاء الطلب (Cancel)]`
3. `order_shipped_awb_v1` (UTILITY):
   - *"طلبك رقم #{{1}} في الطريق إليك الآن مع شركة {{2}}! رقم بوليصة الشحن هو {{3}}. لتتبع الشحنة لحظياً: {{4}}"*
4. `out_for_delivery_v1` (UTILITY):
   - *"مندوب الشحن في طريقه إليك اليوم لتسليم طلبك رقم #{{1}}. يرجى تجهيز مبلغ {{2}} ج.م عند الاستلام."*
5. `order_delivered_thankyou_v1` (UTILITY):
   - *"تم تسليم طلبك رقم #{{1}} بنجاح. سعداء بخدمتك ونتمنى لك تجربة ممتعة مع {{2}}!"*

