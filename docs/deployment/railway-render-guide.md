# Matjary Deployment Guide: Railway & Render (Managed PaaS)

This guide explains how to deploy Matjary to modern PaaS providers like **Railway** or **Render** with automated Git deployments and managed database instances.

---

## 1. Railway Deployment (Recommended for PaaS)

Railway automatically detects Dockerfiles inside repository subdirectories and provides managed PostgreSQL and Redis plugins with automatic private networking.

### Architecture in Railway
1. **PostgreSQL Plugin:** Managed Postgres 16 instance.
2. **Redis Plugin:** Managed Redis 7 instance.
3. **Service 1 — API:** Points to `apps/api/Dockerfile` (Port 4000).
4. **Service 2 — Worker:** Points to `apps/worker/Dockerfile` (Background Worker).
5. **Service 3 — Storefront:** Points to `apps/storefront/Dockerfile` (Port 3000).
6. **Service 4 — Dashboard:** Static site or Docker (Port 80).
7. **Service 5 — Admin Console:** Static site or Docker (Port 80).

### Step-by-Step Setup
1. **Connect GitHub:** Open [Railway.app](https://railway.app), create a new project, and select `Deploy from GitHub repo` → select `m7mad420/Matjary`.
2. **Add PostgreSQL Database:** Click `New` → `Database` → `Add PostgreSQL`.
   - In Database settings, copy the `DATABASE_URL`.
   - Click `Data` tab → `Query` and run the contents of [`packages/database/prisma/init-rls.sql`](../../packages/database/prisma/init-rls.sql).
3. **Add Redis Database:** Click `New` → `Database` → `Add Redis`.
4. **Deploy the API Service:**
   - Click `New` → `GitHub Repo` → select `Matjary`.
   - In Settings:
     - Root Directory: `/`
     - Dockerfile Path: `apps/api/Dockerfile`
     - Port: `4000`
   - Set Environment Variables:
     - `DATABASE_URL`: `${{Postgres.DATABASE_URL}}`
     - `REDIS_URL`: `${{Redis.REDIS_URL}}`
     - `NODE_ENV`: `production`
     - `KMS_MASTER_KEY`: *generate 32-byte secret*
     - `JWT_SECRET`: *generate secret*
5. **Deploy the Worker Service:**
   - In Settings:
     - Dockerfile Path: `apps/worker/Dockerfile`
   - Set Environment Variables:
     - `DATABASE_URL`: `${{Postgres.DATABASE_URL}}`
     - `REDIS_URL`: `${{Redis.REDIS_URL}}`
     - `NODE_ENV`: `production`
6. **Deploy the Storefront Service:**
   - In Settings:
     - Dockerfile Path: `apps/storefront/Dockerfile`
     - Port: `3000`
   - Attach your custom domain or wildcard domain `*.matjary.com`.

---

## 2. Render Deployment

1. **Create Web Service for API:**
   - Runtime: `Docker`
   - Docker Command: Uses default `apps/api/Dockerfile`
   - Health Check Path: `/api/v1/health`
2. **Create Background Worker for Queue:**
   - Runtime: `Docker`
   - Docker Command: Uses default `apps/worker/Dockerfile`
3. **Create Static Sites for Dashboard and Admin:**
   - Build Command: `pnpm install && pnpm --filter @matjary/dashboard build`
   - Publish Directory: `apps/dashboard/dist`
   - Rewrite rule for SPA: `/*` → `/index.html`

