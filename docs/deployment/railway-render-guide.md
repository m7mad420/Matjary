# Matjary Deployment Guide: Option A — Railway & Render (Managed PaaS)

This guide covers deploying the Matjary backend (`apps/api` and `apps/worker`) on **Railway** or **Render** and linking it to the three live Vercel frontends (`matjary-admin`, `matjary-dashboard`, and `storefront-alpha-wheat`).

> **Payment & Courier Credentials Optional at Launch ("Skip for Now" Ready):**
> Matjary's provider adapters (`PaymobGatewayAdapter`, `BostaCourierAdapter`, `WhatsAppCloudAdapter`, `EtaEInvoiceAdapter`) automatically detect whether live credentials are injected. When `PAYMOB_*` and `BOSTA_*` variables are omitted, the live API operates cleanly with **Cash on Delivery (COD)**, **InstaPay manual receipt verification**, **14-day free merchant trials**, **persistent multi-tenant state**, and **sandbox AWB/payment simulation**—allowing you to launch and onboard merchants immediately, then drop in live keys later with zero code changes.

---

## 1. Railway Deployment (Fastest Managed Setup — Uses `railway.json`)

The repository root includes [`railway.json`](../../railway.json), which automatically builds [`apps/api/Dockerfile`](../../apps/api/Dockerfile) and configures `/api/v1/health` health checks.

### Step-by-Step Setup (5 Minutes)
1. **Create Project:** Open [Railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo** → select `m7mad420/Matjary`.
2. **Add Managed Databases (Optional now, recommended for scale):**
   - Click **+ New** → **Database** → **Add PostgreSQL** (then run [`packages/database/prisma/init-rls.sql`](../../packages/database/prisma/init-rls.sql) in the Query tab).
   - Click **+ New** → **Database** → **Add Redis**.
3. **Attach Persistent Volume to `api` Service:**
   - Click the `Matjary` API service → **Volumes** → **Add Volume** mounted at `/app/data` (persists `MATJARY_STATE_FILE=/app/data/matjary-state.json` across restarts and deploys).
4. **Configure `api` Environment Variables:**
   ```env
   NODE_ENV=production
   PORT=4000
   MATJARY_STATE_FILE=/app/data/matjary-state.json
   SEED_DEMO=true

   # Core Encryption & Session Secrets (generate random 32+ char strings)
   KMS_MASTER_KEY=replace-with-32-byte-random-hex-secret
   JWT_SECRET=replace-with-strong-jwt-secret

   # Super Admin Console Lock (Required for https://matjary-admin.vercel.app)
   ADMIN_SUPER_TOKEN=replace-with-your-private-operator-token
   ADMIN_2FA_CODE=246810
   # Optional: set Base32 ADMIN_TOTP_SECRET for Google Authenticator rotating 6-digit codes
   ```
   *(Leave `PAYMOB_*`, `BOSTA_API_KEY`, `WHATSAPP_TOKEN`, and `ETA_*` blank for now until your merchant accounts are approved.)*
5. **Generate Public API Domain:**
   - Go to **Settings** → **Networking** → **Generate Domain** (e.g. `https://matjary-api-production.up.railway.app`) or attach `https://api.matjary.com`.
   - Verify health check: open `https://<your-railway-domain>/api/v1/health` → returns `200 OK`.
6. **(Optional) Add Background Worker Service:**
   - Click **+ New** → **GitHub Repo** → `m7mad420/Matjary` → **Settings** → **Dockerfile Path**: `apps/worker/Dockerfile`.

---

## 2. Render Blueprint Deployment (1-Click IaC — Uses `render.yaml`)

The repository root includes [`render.yaml`](../../render.yaml), which provisions `matjary-api` (with a 5 GB persistent disk at `/app/data`), `matjary-worker`, `matjary-postgres`, and `matjary-redis` automatically:

1. Open [Render Dashboard](https://dashboard.render.com) → **New +** → **Blueprint**.
2. Connect `m7mad420/Matjary` and click **Apply**.
3. Copy the auto-generated `ADMIN_SUPER_TOKEN` from `matjary-api` → **Environment** to sign into `matjary-admin.vercel.app`.

---

## 3. Connect Your 3 Vercel Frontends

Once your Railway or Render API URL is live (e.g. `https://matjary-api-production.up.railway.app`), add one environment variable to each Vercel project under **Settings → Environment Variables** and trigger a **Redeploy**:

| Vercel Deployment | Variable Name | Value |
|---|---|---|
| [`storefront-alpha-wheat.vercel.app`](https://storefront-alpha-wheat.vercel.app/) | `NEXT_PUBLIC_API_URL` | `https://<your-api-domain>/api/v1` |
| [`matjary-dashboard.vercel.app`](https://matjary-dashboard.vercel.app/) | `VITE_API_URL` | `https://<your-api-domain>/api/v1` |
| [`matjary-admin.vercel.app`](https://matjary-admin.vercel.app/) | `VITE_API_URL` | `https://<your-api-domain>/api/v1` |

> **Public SaaS Acquisition Funnel URL:**
> Your new merchant acquisition & Done-For-You packages landing page will be live immediately at `https://storefront-alpha-wheat.vercel.app/platform` (and linked from every storefront footer).
