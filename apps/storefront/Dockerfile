# ==============================================================================
# Matjary Multi-Tenant Storefront — Next.js 15 Standalone Production Dockerfile
# ==============================================================================

FROM node:22-alpine AS builder
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.18.0 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json turbo.json ./
COPY packages/ ./packages/
COPY integrations/ ./integrations/
COPY apps/storefront/ ./apps/storefront/

RUN pnpm install --frozen-lockfile
RUN node ./node_modules/typescript/bin/tsc -b packages/money/tsconfig.json packages/eg-geo/tsconfig.json packages/i18n/tsconfig.json packages/schemas/tsconfig.json packages/themes/tsconfig.json packages/ui/tsconfig.json packages/database/tsconfig.json integrations/contracts/tsconfig.json
RUN node ./apps/storefront/node_modules/next/dist/bin/next build apps/storefront

# ------------------------------------------------------------------------------
# Production Runner Image (< 150MB minimal standalone image)
# ------------------------------------------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup -S nextjs && adduser -S nextjs -G nextjs

COPY --from=builder /app/apps/storefront/public ./apps/storefront/public
COPY --from=builder --chown=nextjs:nextjs /app/apps/storefront/.next/standalone ./
COPY --from=builder --chown=nextjs:nextjs /app/apps/storefront/.next/static ./apps/storefront/.next/static

USER nextjs
EXPOSE 3000

CMD ["node", "apps/storefront/server.js"]

