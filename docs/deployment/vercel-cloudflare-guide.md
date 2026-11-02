# Matjary Deployment Guide: Vercel & Cloudflare Pages (Frontend Edge)

This guide covers deploying the Next.js Storefront to **Vercel** and the Dashboard/Admin SPAs to **Cloudflare Pages** or Vercel.

---

## 1. Deploying Storefront to Vercel (Next.js 15 App Router)

Vercel provides native edge caching, automatic image optimization, and serverless scaling for Next.js.

### Step-by-Step
1. Import `m7mad420/Matjary` into [Vercel](https://vercel.com).
2. Configure Project Settings:
   - **Framework Preset:** `Next.js`
   - **Root Directory:** `apps/storefront`
   - **Build Command:** `pnpm --filter @matjary/storefront build`
   - **Output Directory:** `.next`
3. Add Environment Variables:
   - `NEXT_PUBLIC_API_URL`: `https://api.matjary.com`
   - `NODE_ENV`: `production`
4. Configure Wildcard Domains:
   - In Vercel Project Settings → **Domains**:
   - Add `matjary.com`
   - Add `*.matjary.com`
   - Follow Vercel DNS instructions to set the `CNAME` in Cloudflare / your DNS provider.

---

## 2. Deploying Merchant Dashboard & Admin to Cloudflare Pages

Cloudflare Pages hosts Vite React Single Page Applications on a global edge CDN for free with instant cache invalidation.

### Dashboard Deployment:
1. In Cloudflare Dashboard, go to **Workers & Pages** → **Create application** → **Pages** → **Connect to Git**.
2. Select repository `m7mad420/Matjary`.
3. Configure Build Settings:
   - **Framework Preset:** `Vite`
   - **Build Command:** `pnpm --filter @matjary/dashboard build`
   - **Build Output Directory:** `apps/dashboard/dist`
   - **Root Directory:** `/`
4. Custom Domain: Set `app.matjary.com`.

### Admin Console Deployment:
1. Repeat the steps above for the Admin Console:
   - **Build Command:** `pnpm --filter @matjary/admin build`
   - **Build Output Directory:** `apps/admin/dist`
2. Custom Domain: Set `admin.matjary.com`.

