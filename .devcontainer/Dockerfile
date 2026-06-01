# ===== 1) Build-Stage =====
FROM oven/bun:1-alpine AS builder

WORKDIR /app
COPY package.json bun.lock ./
RUN bunx update-browserslist-db@latest
RUN bun install --frozen-lockfile
RUN bun add @supabase/supabase-js

ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_GOOGLE_CLIENT_ID
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID

COPY . .
RUN bun run build
# Copy .well-known directory explicitly (Vite ignores dot-folders by default)
RUN mkdir -p dist/.well-known && cp -r public/.well-known/. dist/.well-known/

# ===== 2) Runtime-Stage =====
FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

CMD ["nginx", "-g", "daemon off;"]
