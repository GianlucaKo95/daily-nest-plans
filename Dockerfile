# ===== 1) Bauen, das Ergebnis ist für alle Architekturen gleich =====
FROM --platform=$BUILDPLATFORM oven/bun:1-alpine AS builder
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_GOOGLE_CLIENT_ID
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
COPY . .
RUN bun run build && bun run build:server

# ===== 2) Ausführen =====
FROM node:22-alpine
WORKDIR /app
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ENV NODE_ENV=production WEB_ROOT=/app/web DATA_DIR=/data PORT=8099
ENV SUPABASE_URL=$VITE_SUPABASE_URL
ENV SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
COPY --from=builder /app/dist ./web
COPY --from=builder /app/dist-server/index.mjs ./index.mjs
EXPOSE 8099
CMD ["node", "index.mjs"]
