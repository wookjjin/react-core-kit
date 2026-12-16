# syntax=docker/dockerfile:1

ARG NODE_VERSION=26.14.0
ARG PNPM_VERSION=10.32.1

# 1. Base: Node.js + pnpm (aligned with .nvmrc & package.json packageManager)
FROM node:${NODE_VERSION}-alpine AS base
ARG PNPM_VERSION
ENV pnpm_config_store_dir="/pnpm/store"
RUN apk add --no-cache libc6-compat \
  && npm install -g "pnpm@${PNPM_VERSION}"
WORKDIR /app

# 2. Deps: copy workspace manifests first for Docker layer caching
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/config-typescript/package.json ./packages/config-typescript/
COPY packages/config-eslint/package.json ./packages/config-eslint/
COPY packages/headless/package.json ./packages/headless/
COPY packages/core/package.json ./packages/core/
COPY apps/project/package.json ./apps/project/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
  pnpm install --frozen-lockfile

# 3. Builder: build @repo/project with Next.js standalone output
FROM deps AS builder
COPY turbo.json ./
COPY packages ./packages
COPY apps/project ./apps/project
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
RUN pnpm --filter @repo/project... build

# 4. Runner: minimal non-root production runtime
FROM node:${NODE_VERSION}-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs \
  && mkdir -p /app/data \
  && chown -R nextjs:nodejs /app/data

COPY --from=builder --chown=nextjs:nodejs /app/apps/project/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/project/.next/static ./apps/project/.next/static
# If apps/project/public is added later, copy it here too.

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "apps/project/server.js"]
