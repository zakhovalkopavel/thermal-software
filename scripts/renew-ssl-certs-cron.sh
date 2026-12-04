#!/usr/bin/env bash
# Unattended Let's Encrypt renew for cron (or systemd timer).
# Docs: docs/nginx-ssl-workflow-and-ops.md
#
# Usage:
#   ./scripts/renew-ssl-certs-cron.sh              # renew now (logs under tmp/reports/ssl/)
#   ./scripts/renew-ssl-certs-cron.sh --install    # install twice-monthly user crontab entry
#   ./scripts/renew-ssl-certs-cron.sh --uninstall  # remove that crontab entry
#
# Crontab example (installed by --install):
#   17 3 1,15 * * /opt/thermal-software/scripts/renew-ssl-certs-cron.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
LOG_DIR="$PROJECT_ROOT/tmp/reports/ssl"
CRON_MARKER="# thermal-software renew-ssl-certs-cron"
CRON_SCHEDULE="${SSL_RENEW_CRON_SCHEDULE:-17 3 1,15 * *}"
CRON_LINE="${CRON_SCHEDULE} ${SCRIPT_DIR}/renew-ssl-certs-cron.sh ${CRON_MARKER}"

usage() {
  cat <<EOF
Unattended SSL renew for cron.
Docs: docs/nginx-ssl-workflow-and-ops.md

Usage:
  $0                Run renew (--cron → stop nginx, reload, relax letsencrypt dirs)
  $0 --install      Install user crontab entry (twice monthly by default)
  $0 --uninstall    Remove that crontab entry
  $0 --help

Env:
  SSL_RENEW_CRON_SCHEDULE   cron expression (default: "16 3 1,15 * *")
EOF
  exit "${1:-0}"
}

run_renew() {
  mkdir -p "$LOG_DIR"
  local log
  log="$LOG_DIR/renew-$(date +%Y%m).log"
  {
    echo "=== $(date -Iseconds) renew start (project=${PROJECT_ROOT}) ==="
    chmod +x "$SCRIPT_DIR/install-ssl-certs.sh"
    "$SCRIPT_DIR/install-ssl-certs.sh" renew --cron
    echo "=== $(date -Iseconds) renew ok ==="
  } >>"$log" 2>&1
}

install_crontab() {
  chmod +x "$SCRIPT_DIR/renew-ssl-certs-cron.sh" "$SCRIPT_DIR/install-ssl-certs.sh"
  local existing
  existing="$(crontab -l 2>/dev/null || true)"
  if printf '%s\n' "$existing" | grep -Fq "$CRON_MARKER"; then
    echo "Crontab entry already present (${CRON_MARKER})."
    printf '%s\n' "$existing" | grep -F "$CRON_MARKER" || true
    return 0
  fi
  {
    printf '%s\n' "$existing"
    printf '%s\n' "$CRON_LINE"
  } | grep -v '^$' | crontab -
  echo "Installed crontab entry:"
  echo "  $CRON_LINE"
  echo "Logs: ${LOG_DIR}/renew-YYYYMM.log"
}

uninstall_crontab() {
  local existing
  existing="$(crontab -l 2>/dev/null || true)"
  if ! printf '%s\n' "$existing" | grep -Fq "$CRON_MARKER"; then
    echo "No crontab entry found (${CRON_MARKER})."
    return 0
  fi
  printf '%s\n' "$existing" | grep -Fv "$CRON_MARKER" | crontab - || true
  echo "Removed crontab entry (${CRON_MARKER})."
}

case "${1:-}" in
  "" ) run_renew ;;
  --install) install_crontab ;;
  --uninstall) uninstall_crontab ;;
  -h|--help) usage 0 ;;
  *)
    echo "Unknown argument: $1" >&2
    usage 1
    ;;
esac
