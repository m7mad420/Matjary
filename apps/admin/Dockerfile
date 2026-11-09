# ==============================================================================
# Matjary Platform Admin Console — Production Multi-Stage Dockerfile (Nginx Alpine)
# ==============================================================================

FROM node:22-alpine AS builder
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.18.0 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json turbo.json ./
COPY packages/ ./packages/
COPY integrations/ ./integrations/
COPY apps/admin/ ./apps/admin/

RUN pnpm install --no-frozen-lockfile
RUN node ./node_modules/typescript/bin/tsc -b packages/money/tsconfig.json packages/eg-geo/tsconfig.json packages/i18n/tsconfig.json packages/schemas/tsconfig.json packages/themes/tsconfig.json packages/ui/tsconfig.json packages/database/tsconfig.json integrations/contracts/tsconfig.json
RUN node ./apps/admin/node_modules/vite/bin/vite.js build apps/admin

# ------------------------------------------------------------------------------
# Production Nginx Static Server Image
# ------------------------------------------------------------------------------
FROM nginx:1.27-alpine AS runner

COPY apps/admin/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/admin/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

