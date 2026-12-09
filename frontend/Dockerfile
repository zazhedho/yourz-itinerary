# syntax=docker/dockerfile:1

# 1) Build the Vite bundle. The output is platform-independent JavaScript, so it
#    builds natively without QEMU.
FROM --platform=$BUILDPLATFORM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --ignore-scripts
COPY . .
RUN npm run build

# 2) Serve it with nginx. API URL and Google keys are not baked in: the container
#    writes env-config.js from its environment at start (see docker/40-env-config.sh).
FROM nginxinc/nginx-unprivileged:alpine
USER root
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/40-env-config.sh /docker-entrypoint.d/40-env-config.sh
COPY --from=build /app/dist /usr/share/nginx/html
# Code and config stay root-owned; only the runtime config file is writable by nginx.
RUN chmod 755 /docker-entrypoint.d/40-env-config.sh && chown nginx:nginx /usr/share/nginx/html/env-config.js
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
