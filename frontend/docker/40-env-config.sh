#!/bin/sh
# Writes the runtime config the SPA reads from window.ENV_CONFIG.
# Values are JSON-escaped so a quote or backslash in an env var cannot break out of the string.
set -eu

esc() { local value="$1"; printf '%s' "$value" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' | tr -d '\n\r'; }

cat > /usr/share/nginx/html/env-config.js <<JS
window.ENV_CONFIG = {
  API_URL: "$(esc "${API_URL:-}")",
  GOOGLE_CLIENT_ID: "$(esc "${GOOGLE_CLIENT_ID:-}")",
  GOOGLE_MAPS_API_KEY: "$(esc "${GOOGLE_MAPS_API_KEY:-}")",
  GOOGLE_MAPS_MAP_ID: "$(esc "${GOOGLE_MAPS_MAP_ID:-}")",
  UNSPLASH_ACCESS_KEY: "$(esc "${UNSPLASH_ACCESS_KEY:-}")",
}
JS
