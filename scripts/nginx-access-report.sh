#!/usr/bin/env bash
# Export allowlisted nginx log files and build an access/probe report.
# Docs: docs/nginx-ssl-workflow-and-ops.md
#
# Security:
#   - Analysis runs in the **python** compose service only (never source-extractor).
#   - PYTHONPATH is cleared so vendor/source-extract is not importable.
#   - --no-deps: no DB/network sidecars required for this report.
#   - Only `docker compose exec nginx cat` of fixed log basenames.
#   - Analyzer is stdlib-only scripts/nginx_access_report.py with path allowlists.
#
# Usage:
#   ./scripts/nginx-access-report.sh
#   ./scripts/nginx-access-report.sh -f compose.yml -f compose.production.yml
#   make nginx-access-report
#   make nginx-access-report COMPOSE_FILES="-f compose.yml -f compose.production.yml"

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"

REPORT_DIR="$PROJECT_ROOT/tmp/reports/nginx"
RAW_DIR="$REPORT_DIR/raw"
ANALYZER="$PROJECT_ROOT/scripts/nginx_access_report.py"
BLOCK_RULES="$PROJECT_ROOT/docker/nginx/conf.d/block-scanners.inc"

# Allowlisted basenames only — never interpolate user paths into docker exec.
ALLOWED_LOGS=(access.log blocked.log)

COMPOSE_ARGS=()
if [[ $# -gt 0 ]]; then
  COMPOSE_ARGS=("$@")
elif [[ -n "${COMPOSE_FILES:-}" ]]; then
  # shellcheck disable=SC2206
  COMPOSE_ARGS=(${COMPOSE_FILES})
else
  COMPOSE_ARGS=(-f compose.yml)
fi

compose() {
  docker compose "${COMPOSE_ARGS[@]}" "$@"
}

die() {
  echo "❌ $*" >&2
  exit 1
}

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || die "Required command not found: $1"
}

need_cmd docker

[[ -f "$ANALYZER" ]] || die "Missing analyzer: $ANALYZER"
[[ -f "$BLOCK_RULES" ]] || die "Missing block rules: $BLOCK_RULES"

if ! compose ps --status running --services 2>/dev/null | grep -qx nginx; then
  die "nginx service is not running (compose args: ${COMPOSE_ARGS[*]})"
fi

mkdir -p "$RAW_DIR"
find "$RAW_DIR" -type f -name '*.log' -delete

exported=0
for name in "${ALLOWED_LOGS[@]}"; do
  case "$name" in
    access.log|blocked.log) ;;
    *) die "Internal error: disallowed log name $name" ;;
  esac
  dest="$RAW_DIR/$name"
  if compose exec -T nginx test -f "/var/log/nginx/$name" 2>/dev/null; then
    compose exec -T nginx cat "/var/log/nginx/$name" >"$dest"
    if [[ ! -s "$dest" ]]; then
      rm -f "$dest"
      echo "ℹ️  /var/log/nginx/$name is empty — skipped"
    else
      echo "✅ Exported /var/log/nginx/$name → $dest"
      exported=$((exported + 1))
    fi
  else
    echo "ℹ️  /var/log/nginx/$name not present — skipped"
  fi
done

if [[ "$exported" -eq 0 ]]; then
  die "No nginx log files exported from the container"
fi

echo "🐍 Running analyzer in python container (PYTHONPATH cleared, not source-extractor)..."

# Mount repo read-only; writable overlay for the report directory only.
# Clear PYTHONPATH so /app/vendor/source-extract is not importable.
compose run --rm --no-deps \
  -e PYTHONPATH= \
  -e PYTHONNOUSERSITE=1 \
  -v "$PROJECT_ROOT:/repo:ro" \
  -v "$REPORT_DIR:/repo/tmp/reports/nginx" \
  -w /repo \
  --entrypoint python \
  python \
  /repo/scripts/nginx_access_report.py \
  --repo-root /repo \
  --logs-dir /repo/tmp/reports/nginx/raw \
  --out-dir /repo/tmp/reports/nginx \
  --block-rules /repo/docker/nginx/conf.d/block-scanners.inc

echo ""
echo "✅ Report ready: $REPORT_DIR/summary.txt"
