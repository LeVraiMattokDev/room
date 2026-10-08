# syntax=docker/dockerfile:1
# Room — production image (Next.js standalone output)

FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-bookworm-slim AS run
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    UPLOAD_DIR=/data/uploads
RUN groupadd --system room && useradd --system --gid room room \
 && mkdir -p /data/uploads && chown -R room:room /data
COPY --from=build --chown=room:room /app/.next/standalone ./
COPY --from=build --chown=room:room /app/.next/static ./.next/static
COPY --from=build --chown=room:room /app/public ./public
COPY --from=build --chown=room:room /app/drizzle ./drizzle
USER room
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# Migrations run automatically on boot (src/instrumentation.ts).
CMD ["node", "server.js"]
