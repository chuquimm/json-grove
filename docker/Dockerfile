FROM node:26-slim AS builder

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
# Node 26 dropped bundled corepack; install it in the builder stage so pnpm matches packageManager.
RUN npm install -g corepack && corepack enable && corepack prepare --activate
RUN pnpm install --frozen-lockfile

COPY index.html vite.config.ts playwright.config.ts tsconfig*.json ./
COPY public ./public
COPY contracts ./contracts
COPY server ./server
COPY cli ./cli
COPY src ./src

RUN pnpm build && pnpm prune --prod

FROM node:26-slim

WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder --chown=node:node /app/package.json ./package.json
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --from=builder --chown=node:node /app/node_modules ./node_modules

USER node

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.JGROVE_PORT ?? 47615}/api/health`).then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

CMD ["node", "dist/server/main.js"]
