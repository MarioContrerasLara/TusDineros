#!/usr/bin/env bash
# The smoke test after a deployment. Usage: check-deployment.sh https://ADDRESS
# Every address must refuse a request without login, and /api/smoke must report what was deployed.
# With LOGIN=true, for versions that check logins, the app must also be ready to check them, and in
# DEV and UAT it must take the test token as a user.
# Reads ENVIRONMENT (dev, uat, prod), VERSION, COMMIT, LOGIN, ACCESS_CLIENT_ID and
# ACCESS_CLIENT_SECRET.
set -euo pipefail

base=${1:?usage: check-deployment.sh https://ADDRESS}
: "${ENVIRONMENT:?}" "${VERSION:?}" "${ACCESS_CLIENT_ID:?}" "${ACCESS_CLIENT_SECRET:?}"
COMMIT=${COMMIT:-}
LOGIN=${LOGIN:-false}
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

with_test_token() { # with_test_token PATH
  curl -sS --max-time 20 --fail \
    -H @<(printf 'CF-Access-Client-Id: %s\nCF-Access-Client-Secret: %s\n' \
      "$ACCESS_CLIENT_ID" "$ACCESS_CLIENT_SECRET") "$base$1"
}

reports() {
  local body
  body=$(with_test_token /api/smoke) || return 1
  jq -e --arg e "$ENVIRONMENT" --arg v "$VERSION" --arg c "$COMMIT" --arg l "$LOGIN" \
    '.status == "ok" and .database == "ok" and .environment == $e
     and .version == $v and .commit == $c and ($l != "true" or .login == "ok")' \
    <<<"$body" >/dev/null 2>&1
}

recognises() {
  local body
  body=$(with_test_token /api/me) || return 1
  jq -e --arg id "$ACCESS_CLIENT_ID" '.login == ($id | ascii_downcase)' <<<"$body" >/dev/null 2>&1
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

for path in / /api/health /api/me /api/smoke; do
  wait_for "$path is refused without login" refused "$path"
done
wait_for "/api/smoke reports $VERSION on $ENVIRONMENT" reports
if [[ $LOGIN == true && $ENVIRONMENT != prod ]]; then
  wait_for "the app recognises the test token as a user" recognises
fi