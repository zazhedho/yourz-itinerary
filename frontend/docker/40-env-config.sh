#!/bin/sh
# Writes the runtime config the SPA reads from window.ENV_CONFIG.
# Values are JSON-escaped so a quote or backslash in an env var cannot break out of the string.
set -eu

esc() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' | tr -d '\n\r'; }

cat > /usr/share/nginx/html/env-config.js <<JS
window.ENV_CONFIG = {
  API_URL: "$(esc "${API_URL:-}")",
  GOOGLE_CLIENT_ID: "$(esc "${GOOGLE_CLIENT_ID:-}")",
  GOOGLE_MAPS_API_KEY: "$(esc "${GOOGLE_MAPS_API_KEY:-}")",
  GOOGLE_MAPS_MAP_ID: "$(esc "${GOOGLE_MAPS_MAP_ID:-}")",
}
JS
