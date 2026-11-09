# ==============================================================================
# Matjary Background Worker — Production Multi-Stage Dockerfile (Node.js 22 Alpine)
# ==============================================================================

FROM node:22-alpine AS builder
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.18.0 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json turbo.json ./
COPY packages/ ./packages/
COPY integrations/ ./integrations/
COPY apps/worker/ ./apps/worker/

RUN pnpm install --no-frozen-lockfile
RUN node ./node_modules/typescript/bin/tsc -b packages/money/tsconfig.json packages/eg-geo/tsconfig.json packages/i18n/tsconfig.json packages/schemas/tsconfig.json packages/themes/tsconfig.json packages/ui/tsconfig.json packages/database/tsconfig.json integrations/contracts/tsconfig.json
RUN node ./node_modules/typescript/bin/tsc -p apps/worker/tsconfig.json

# ------------------------------------------------------------------------------
# Production Runner Image
# ------------------------------------------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN addgroup -S matjary && adduser -S matjary -G matjary

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/integrations ./integrations
COPY --from=builder /app/apps/worker/package.json ./apps/worker/package.json
COPY --from=builder /app/apps/worker/dist ./apps/worker/dist
COPY --from=builder /app/apps/worker/node_modules ./apps/worker/node_modules

USER matjary

CMD ["node", "apps/worker/dist/index.js"]

