# ===== 1) Build-Stage =====
FROM oven/bun:1-alpine AS builder
 
WORKDIR /app
COPY package.json bun.lock ./
RUN bunx update-browserslist-db@latest
RUN bun install --frozen-lockfile
RUN bun add @supabase/supabase-js
 
COPY . .
RUN bun run build
 
# ===== 2) Runtime-Stage =====
FROM nginx:alpine
 
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
 
CMD ["nginx", "-g", "daemon off;"]
