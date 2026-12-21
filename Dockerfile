# ============================================================================
#  Image Docker Emberguard
# ============================================================================
#  Tiga tahap: memasang dependensi, membangun dengan keluaran "standalone"
#  (lihat next.config.ts), lalu image akhir yang hanya berisi server Node
#  minimal, berkas statis, dan folder public. Dijalankan sebagai pengguna
#  non-root pada port 3000.
#
#    docker build -t emberguard .
#    docker run --rm -p 3000:3000 emberguard
# ============================================================================

FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:24-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_OUTPUT=standalone
RUN npm run build

FROM node:24-alpine AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs
COPY --from=build --chown=nextjs:nodejs /app/public ./public
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
