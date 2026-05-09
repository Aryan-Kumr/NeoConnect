# ─── Stage 1: deps ────────────────────────────────────────────────────────────
# Cache npm install separately from source code to speed up rebuilds.
# Use `npm ci` when a lockfile exists (deterministic, fast) and fall back to
# `npm install` when it doesn't — covers the first-run case where the project
# was just unzipped without a package-lock.json.
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN if [ -f package-lock.json ]; then \
      npm ci --omit=dev --no-audit --no-fund; \
    else \
      npm install --omit=dev --no-audit --no-fund; \
    fi

# Dev deps (for local "dev" target with nodemon)
FROM node:20-alpine AS deps-dev
WORKDIR /app
COPY package*.json ./
RUN if [ -f package-lock.json ]; then \
      npm ci --no-audit --no-fund; \
    else \
      npm install --no-audit --no-fund; \
    fi

# ─── Stage 2: dev ─────────────────────────────────────────────────────────────
# `docker compose` for local development uses this stage with bind-mounts.
FROM node:20-alpine AS dev
WORKDIR /app
ENV NODE_ENV=development
COPY --from=deps-dev /app/node_modules ./node_modules
COPY . .
EXPOSE 5000
CMD ["npm", "run", "dev"]

# ─── Stage 3: prod ────────────────────────────────────────────────────────────
FROM node:20-alpine AS prod
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5000

# Run as a non-root user (Node image ships one).
USER node

COPY --chown=node:node --from=deps /app/node_modules ./node_modules
COPY --chown=node:node . .

EXPOSE 5000
CMD ["node", "server.js"]
