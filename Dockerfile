# =============================================================================
# Noctra — Multi-stage Dockerfile
# =============================================================================
# Stages: deps → builder → runner
# The final image is small, runs as non-root, and includes only runtime
# dependencies (no devDependencies, no source code, no secrets).
# =============================================================================

# ---- Stage 1: Dependencies ----
FROM node:20-slim AS deps
WORKDIR /app

# Install bun for faster installs.
RUN npm install -g bun

# Copy lockfile + package.json only (for layer caching).
COPY package.json bun.lock* ./
COPY prisma ./prisma

# Install ALL dependencies (including devDeps needed for building).
RUN bun install --frozen-lockfile

# ---- Stage 2: Builder ----
FROM node:20-slim AS builder
WORKDIR /app

RUN npm install -g bun

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Set build-time env (no secrets — these are build-time only).
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# Generate Prisma client.
RUN bun run db:generate

# Build the Next.js standalone output.
RUN bun run build

# ---- Stage 3: Runner (production) ----
FROM node:20-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Install sharp native deps + openssl (for Prisma) + curl (for healthcheck).
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

# Create a non-root user.
RUN groupadd --system --gid 1001 noctra && \
    useradd --system --uid 1001 --gid noctra --create-home noctra

# Copy the standalone build output.
COPY --from=builder --chown=noctra:noctra /app/.next/standalone ./
COPY --from=builder --chown=noctra:noctra /app/.next/static ./.next/static
COPY --from=builder --chown=noctra:noctra /app/public ./public

# Copy Prisma client + schema (needed at runtime for migrations).
COPY --from=builder --chown=noctra:noctra /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder --chown=noctra:noctra /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder --chown=noctra:noctra /app/prisma ./prisma
COPY --from=builder --chown=noctra:noctra /app/node_modules/prisma ./node_modules/prisma
COPY --from=builder --chown=noctra:noctra /app/node_modules/.bin ./node_modules/.bin

# Copy scripts.
COPY --chown=noctra:noctra scripts ./scripts

# Switch to non-root user.
USER noctra

# Expose the app port.
EXPOSE 3000

# Health check.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD curl -f http://localhost:3000/api/health || exit 1

# Start the app.
CMD ["node", "server.js"]
