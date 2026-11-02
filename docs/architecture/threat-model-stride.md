# STRIDE Threat Model & Security Architecture

## 1. Scope & Trust Boundaries
- **Untrusted:** Public Internet, Shopper Mobile Browsers, External Webhooks (Paymob, Bosta, WhatsApp).
- **Semi-Trusted:** Merchant Dashboard PWA, Authenticated Store Staff.
- **Trusted:** Internal Matjary VPC, Microservices, Worker Nodes, Admin Console with MFA.

## 2. STRIDE Threat Analysis & Mitigations

### 1. Spoofing
- **Threat:** Attacker spoofs merchant identity or staff account.
- **Mitigation:**
  - Argon2id password hashing with modern salt parameters.
  - Mobile OTP with 15-minute rate-limiting (maximum 5 attempts).
  - Short-lived JWTs (15m) + secure rotating refresh tokens in `HttpOnly, Secure, SameSite=Strict` cookies.
  - Admin access requires mandatory TOTP 2FA.

### 2. Tampering
- **Threat:** Attacker manipulates product price in client checkout request or tampers with payment webhook.
- **Mitigation:**
  - Server-side price authority: Prices are fetched directly from database at checkout transaction start; client prices are ignored.
  - Webhooks from Paymob, Bosta, and Meta require mandatory HMAC-SHA256 signature verification before ingestion.
  - Immutable audit logs (`audit_logs`) and order events (`order_events`).

### 3. Repudiation
- **Threat:** Merchant denies placing an order cancellation or refunding a customer.
- **Mitigation:**
  - Audit logging of all critical merchant actions with actor ID, IP address, user agent, and timestamp.
  - Complete order state transition logs in `order_events`.

### 4. Information Disclosure
- **Threat:** Tenant A accesses Tenant B's customer data, orders, or sales metrics.
- **Mitigation:**
  - PostgreSQL Row-Level Security (RLS) enabled on all tenant tables.
  - Tenant context middleware automatically binds `store_id` from validated JWT/Session.
  - Automated CI test suite verifies that cross-tenant read/write queries throw an RLS error.
  - PCI SAQ-A compliance: Card details are never transmitted through or stored on Matjary servers (hosted Paymob iframe/redirection).

### 5. Denial of Service
- **Threat:** Bot attacks storefront with fake orders, coupon brute-forcing, or search query flooding.
- **Mitigation:**
  - Cloudflare WAF + Bot Management at edge.
  - Redis token-bucket rate-limiting per IP and per store on checkout and OTP endpoints.
  - Search caching in Meilisearch with query throttling.
  - COD velocity limits per customer phone number.

### 6. Elevation of Privilege
- **Threat:** Regular store staff member performs store deletion or alters billing subscription.
- **Mitigation:**
  - Server-side Role-Based Access Control (RBAC) guards on all sensitive mutations.
  - Owner-only permission checks for billing, store credentials, and deletion.
  - Separate platform admin application with strict IP allow-listing and MFA.

