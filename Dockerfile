# ===== 1) Build-Stage =====
FROM oven/bun:1-alpine AS builder
 
WORKDIR /app
 
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
 
COPY . .
RUN bun run build
 
# ===== 2) Runtime-Stage =====
FROM nginx:alpine
 
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
 
EXPOSE 80
 
CMD ["nginx", "-g", "daemon off;"]
