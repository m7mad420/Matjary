# ADR-001: Technical Stack Selection (TypeScript Monorepo)

## Status
Accepted

## Context
Matjary is an all-in-one multi-tenant e-commerce SaaS for small businesses in Egypt. Key needs include rapid iteration, high reliability, shared data contracts (Zod) between frontend and backend, strong Arabic RTL support, fast storefront SEO performance (Core Web Vitals), and clean modular architecture.

## Decision
We select an end-to-end TypeScript monorepo managed with **pnpm workspaces** and **Turborepo**:
1. **Backend API:** NestJS (Node.js 22 LTS) as a modular monolith.
2. **Database:** PostgreSQL 16 with Row-Level Security (RLS) and Prisma / Drizzle ORM.
3. **Queue & Caching:** Redis 7 with BullMQ.
4. **Search Engine:** Meilisearch with custom Arabic normalizer.
5. **Storefront:** Next.js (App Router) for SSR, ISR, and multi-tenant edge hostname routing.
6. **Merchant Dashboard & Admin:** React + Vite SPA built as an installable Progressive Web App (PWA).
7. **Design System:** Tailwind CSS with logical properties for RTL/LTR and Radix UI / shadcn/ui primitives.

## Consequences
- **Positive:** Single language across entire engineering team; shared types (`packages/schemas`), shared localization (`packages/i18n`), and shared domain utilities (`packages/money`, `packages/eg-geo`).
- **Negative:** Node.js memory footprint requires container tuning on ECS Fargate.

