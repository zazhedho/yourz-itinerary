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
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/40-env-config.sh /docker-entrypoint.d/40-env-config.sh
RUN chmod +x /docker-entrypoint.d/40-env-config.sh
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
