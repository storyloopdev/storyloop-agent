# adno Agent Dockerfile

# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package.json package-lock.json* ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

# Production stage
FROM node:20-alpine

WORKDIR /app

# Install production dependencies only
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy built application from builder
COPY --from=builder /app/dist ./dist

# Create non-root user
RUN addgroup -g 1001 -S adno && \
    adduser -S -u 1001 -G adno adno

# Change ownership
RUN chown -R adno:adno /app

# Switch to non-root user
USER adno

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD wget --spider -q http://localhost:${HEALTH_PORT:-3001}/health || exit 1

# Expose health check port
EXPOSE 3001

# Start the agent
CMD ["node", "dist/index.js"]