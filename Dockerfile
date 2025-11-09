FROM node:20-alpine AS base
WORKDIR /app

# Install dependencies (development)
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# Build application & worker
FROM base AS builder
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build
RUN npm prune --omit=dev

# Web runtime image
FROM node:20-alpine AS web
ENV NODE_ENV=production
WORKDIR /app
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/package-lock.json ./package-lock.json
RUN npm ci --omit=dev
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/src ./src
CMD ["npm", "run", "start:web"]

# Worker runtime image
FROM node:20-alpine AS worker
ENV NODE_ENV=production
WORKDIR /app
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/package-lock.json ./package-lock.json
RUN npm ci --omit=dev
COPY --from=builder /app/dist/worker ./dist/worker
COPY --from=builder /app/dist/shared ./dist/shared
CMD ["npm", "run", "start:worker"]

