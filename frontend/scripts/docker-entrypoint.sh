#!/bin/sh
# Frontend container entry: vite-dev (HMR) or static (build → preview).
# SSR_ASSET_MODE=static|vite-dev; empty → derive from NODE_ENV (production → static).
# Docs: docs/nginx-services-routing-and-config.md
set -eu

MODE="${SSR_ASSET_MODE:-}"
if [ -z "$MODE" ]; then
  if [ "${NODE_ENV:-development}" = "production" ]; then
    MODE=static
  else
    MODE=vite-dev
  fi
fi

PORT="${VITE_PORT:-5173}"

if [ "$MODE" = "static" ]; then
  echo "frontend: SSR_ASSET_MODE=static — building into /app/dist (shared volume)…"
  npm run build
  if [ ! -f /app/dist/.vite/manifest.json ]; then
    echo "frontend: ERROR — dist/.vite/manifest.json missing after build (enable build.manifest in vite.config)" >&2
    exit 1
  fi
  echo "frontend: starting vite preview on :${PORT}"
  exec npx vite preview --host 0.0.0.0 --port "$PORT"
fi

echo "frontend: SSR_ASSET_MODE=${MODE} — vite dev on :${PORT}"
exec npm run dev
