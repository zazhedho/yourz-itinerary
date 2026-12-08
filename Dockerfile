# syntax=docker/dockerfile:1

# Stage 1: build on the runner's native platform and cross-compile for the target (no QEMU).
FROM --platform=$BUILDPLATFORM golang:1.27-alpine AS builder

ARG TARGETOS
ARG TARGETARCH

WORKDIR /app

# Copy go.mod and go.sum to download dependencies first
COPY go.mod go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod go mod download

COPY . .

RUN --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -trimpath -ldflags="-s -w" -o main .

# Stage 2: final image
FROM alpine:3.24

WORKDIR /app

# Runtime packages and an unprivileged application user.
RUN apk add --no-cache tzdata \
    && addgroup -S app \
    && adduser -S -G app app

COPY --from=builder /app/main ./main
COPY entrypoint.sh ./entrypoint.sh
COPY migrations ./migrations
RUN chmod +x ./entrypoint.sh

USER app

EXPOSE 8080

# Liveness only. PORT must be set in the container environment (the service requires it);
# busybox provides wget.
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
    CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/healthcheck" || exit 1

# The entrypoint migrates at startup when RUN_MIGRATION=true.
ENTRYPOINT ["./entrypoint.sh"]
