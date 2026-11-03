# Phase 2 — Seasonal Readiness & Peak Traffic Plan (Ramadan, Eid, White Friday)

| Field | Value |
|---|---|
| **Phase** | Phase 2 — Growth Release |
| **Document** | Seasonal Readiness, Capacity Planning & Change Freeze Protocol |
| **Applicable Seasons** | Ramadan / Eid Al-Fitr / Eid Al-Adha / White Friday (November) |
| **SLO Target** | 99.95% Availability, < 300ms p95 API Latency under 10× Peak Traffic |

---

## 1. Egyptian E-Commerce Seasonal Peaks

E-commerce in Egypt exhibits distinct seasonal surges where daily transaction volumes increase by **4× to 10×**:

1. **White Friday (Last 2 weeks of November):**
   - Peak traffic: 10× normal load.
   - Heavy discount code redemption, flash sales, high cart concurrency.
2. **Ramadan (30 days leading to Eid Al-Fitr):**
   - Traffic shifts dramatically: daytime lull, massive evening surge (between 9:00 PM and 3:00 AM after Iftar/Taraweeh).
   - High demand for food, modest fashion, cosmetics, and gifting.
3. **Eid Al-Adha (Pre-holiday 10 days):**
   - Heavy courier congestion, urgent shipping cutoffs, high COD delivery confirmation volume.

---

## 2. Capacity & Scale Targets (10× Peak)

| Metric | Normal Operational Level | Peak Seasonal Target (10×) | Mitigation Architecture |
|---|---|---|---|
| **Simultaneous Storefront Visitors** | 1,000 req/sec | 10,000 req/sec | Cloudflare edge caching for static assets & ISR pages |
| **Concurrent Checkout Reservations** | 50 checkouts/sec | 500 checkouts/sec | Redis atomic stock reservation + BullMQ outbox |
| **WhatsApp Messages Ingest/Dispatch** | 5,000 msg/hour | 50,000 msg/hour | Rate-limited BullMQ workers with exponential backoff |
| **PostgreSQL Connection Pool** | 20 active connections | 150 pooled connections | PgBouncer / RDS Proxy connection pooling |
| **Database Read Replicas** | Single Primary | 1 Primary + 2 Read Replicas | Tenant RLS read queries routed to replicas |

---

## 3. Mandatory Change Freeze Windows

During peak commerce periods, a strict **Change Freeze** is enforced:
- **White Friday Freeze:** Monday 00:00 before White Friday through Sunday 23:59.
- **Ramadan Last 10 Days & Eid Freeze:** 20th of Ramadan 00:00 through 3rd day of Eid 23:59.

### Change Freeze Rules:
1. **No feature releases:** Only P1 hotfixes approved by both Tech Lead and CEO are deployed.
2. **Database Schema Freeze:** Zero destructive DDL changes, no table locks or large index builds.
3. **Elevated Monitoring:** On-call rotations doubled; 15-minute SLA on all operational alerts.
4. **Third-Party Provider Fallbacks Active:**
   - Paymob degradation ➔ Failover to Kashier.
   - Bosta courier surge/cutoff ➔ Failover to Mylerz/Aramex.
   - WhatsApp Cloud API rate limits ➔ Automatic SMS fallback.
