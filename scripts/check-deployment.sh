#!/usr/bin/env bash
# The smoke test after a deployment. Usage: check-deployment.sh https://ADDRESS
# Every address must refuse a request without login, and /api/smoke must report what was deployed.
# Reads ENVIRONMENT (dev, uat, prod), VERSION, COMMIT, ACCESS_CLIENT_ID and ACCESS_CLIENT_SECRET.
set -euo pipefail

base=${1:?usage: check-deployment.sh https://ADDRESS}
: "${ENVIRONMENT:?}" "${VERSION:?}" "${ACCESS_CLIENT_ID:?}" "${ACCESS_CLIENT_SECRET:?}"
COMMIT=${COMMIT:-}
# A new address needs a few minutes for its DNS record and certificate.
ATTEMPTS=${ATTEMPTS:-30}
DELAY=${DELAY:-10}

stop() { echo "STOP: $*" >&2; exit 1; }

refused() { # refused PATH ; 0 refused, 1 no answer yet, stops if the app answers
  local answer code redirect
  answer=$(curl -sS -o /dev/null --max-time 20 -w '%{http_code} %{redirect_url}' "$base$1") || return 1
  read -r code redirect <<<"$answer"
  case $code in
    401 | 403) return 0 ;;
    30[1237]) [[ $redirect =~ ^https://[a-z0-9-]+\.cloudflareaccess\.com/ ]] && return 0 ;;
    200) stop "$1 answers without login. Check the Access application now." ;;
  esac
  return 1
}

reports() {
  local body
  body=$(curl -sS --max-time 20 --fail \
    -H @<(printf 'CF-Access-Client-Id: %s\nCF-Access-Client-Secret: %s\n' \
      "$ACCESS_CLIENT_ID" "$ACCESS_CLIENT_SECRET") "$base/api/smoke") || return 1
  jq -e --arg e "$ENVIRONMENT" --arg v "$VERSION" --arg c "$COMMIT" \
    '.status == "ok" and .database == "ok" and .environment == $e
     and .version == $v and .commit == $c' <<<"$body" >/dev/null 2>&1
}

wait_for() { # wait_for DESCRIPTION COMMAND...
  local what=$1 attempt
  shift
  for ((attempt = 1; attempt <= ATTEMPTS; attempt++)); do
    "$@" && { echo "OK: $what"; return 0; }
    sleep "$DELAY"
  done
  stop "gave up waiting for: $what"
}

for path in / /api/health /api/smoke; do
  wait_for "$path is refused without login" refused "$path"
done
wait_for "/api/smoke reports $VERSION on $ENVIRONMENT" reports