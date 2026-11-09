# ==============================================================================
# Matjary Core REST API — Production Multi-Stage Dockerfile (Node.js 22 Alpine)
# ==============================================================================

FROM node:22-alpine AS builder
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.18.0 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json turbo.json ./
COPY packages/ ./packages/
COPY integrations/ ./integrations/
COPY apps/api/ ./apps/api/

RUN pnpm install --no-frozen-lockfile
RUN node ./node_modules/typescript/bin/tsc -b packages/money/tsconfig.json packages/eg-geo/tsconfig.json packages/i18n/tsconfig.json packages/schemas/tsconfig.json packages/themes/tsconfig.json packages/ui/tsconfig.json packages/database/tsconfig.json integrations/contracts/tsconfig.json
RUN node ./node_modules/typescript/bin/tsc -p apps/api/tsconfig.json

# ------------------------------------------------------------------------------
# Production Runner Image
# ------------------------------------------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

RUN addgroup -S matjary && adduser -S matjary -G matjary && mkdir -p /app/data && chown -R matjary:matjary /app/data

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/integrations ./integrations
COPY --from=builder /app/apps/api/package.json ./apps/api/package.json
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/node_modules ./apps/api/node_modules

USER matjary
EXPOSE 4000

CMD ["node", "apps/api/dist/main.js"]

