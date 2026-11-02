# Matjary (متجري) — Track A Production Deployment Guide

**Target Audience:** DevOps Engineers, System Administrators, and Founders deploying Matjary into production.  
**Architecture Track:** Track A (Managed PaaS / Containerized Microservices Stack).

---

## 1. Quick Start: Choose Your Deployment Architecture

Matjary is designed as a modern TypeScript monorepo with 5 decoupled application services. You can deploy it using one of three proven production patterns:

| Option | Best For | Estimated Monthly Cost | Setup Time | Guide |
|---|---|---|---|---|
| **Option 1: 1-Click VPS Docker Compose** | Single Ubuntu VPS (Hetzner, DigitalOcean, Lightsail) | **\$10 – \$25 / mo** | 15 minutes | [VPS Docker Guide](./vps-docker-compose-guide.md) |
| **Option 2: Managed PaaS (Railway / Render)** | Zero server management, automated git deploys | **\$25 – \$65 / mo** | 20 minutes | [Railway & Render Guide](./railway-render-guide.md) |
| **Option 3: Hybrid (Vercel + Cloud Containers)** | Global edge speed for storefronts + managed backend | **\$20 – \$50 / mo** | 25 minutes | [Vercel & Cloudflare Guide](./vercel-cloudflare-guide.md) |

---

## 2. Monorepo Service Ports & Routing Architecture

When deploying the full stack, services map to the following subdomains:

```mermaid
flowchart TD
    User["Merchant / Shopper"] --> Edge["Cloudflare Edge (*.matjary.com)"]
    Edge --> Router["Nginx Gateway / PaaS Routing"]
    
    Router -->|api.matjary.com or /api/*| API["Core REST API (Port 4000)"]
    Router -->|app.matjary.com| Dash["Merchant Dashboard PWA (Port 80)"]
    Router -->|admin.matjary.com| Admin["Platform Admin Console (Port 80)"]
    Router -->|*.matjary.com & custom domains| Storefront["Multi-Tenant Storefront (Port 3000)"]
    
    API -.->|Async Jobs| Worker["BullMQ Background Worker"]
    API --> Postgres[("PostgreSQL 16 + RLS")]
    API --> Redis[("Redis 7 Cache")]
    Worker --> Postgres
    Worker --> Redis
```

---

## 3. Deployment Phases Checklist

- [x] **Phase 1: Codebase & Monorepo Build Alignment:** `master` and `main` branches synchronized and pushed to GitHub.
- [x] **Phase 2: Production Containerization:** Multi-stage Dockerfiles created for API, Worker, Storefront, Dashboard, and Admin.
- [x] **Phase 3: Production Docker Compose:** Single-command production stack defined in [`docker-compose.prod.yml`](../../docker-compose.prod.yml).
- [ ] **Phase 4: Database Provisioning:** Run PostgreSQL 16 and apply [`init-rls.sql`](../../packages/database/prisma/init-rls.sql).
- [ ] **Phase 5: Environment Variables:** Populate production secrets from [`.env.production`](../../.env.production).
- [ ] **Phase 6: Domain & Edge Routing:** Configure wildcard DNS (`*.matjary.com`) and Cloudflare SSL.
- [ ] **Phase 7: Live Credentials Injection:** Replace sandbox keys with production Paymob, Bosta, Meta WhatsApp, and SMS tokens when certified.

