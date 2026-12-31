#!/usr/bin/env bash
# Stops unless Cloudflare Access already protects each address, so nothing is published unprotected.
# Prints the identifier (audience) of the application at the first address, which the app needs.
# Usage: check-access.sh ADDRESS... ; needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.
set -euo pipefail
API=${CF_API:-https://api.cloudflare.com/client/v4}

apps=$(curl -sS -H @<(printf 'Authorization: Bearer %s\n' "${CLOUDFLARE_API_TOKEN:?}") \
  "$API/accounts/${CLOUDFLARE_ACCOUNT_ID:?}/access/apps?per_page=100")
[[ $(jq -r .success <<<"$apps") == true ]] ||
  { echo "STOP: cannot read the Access applications: $(jq -c .errors <<<"$apps")" >&2; exit 1; }

for address in "$@"; do
  jq -e --arg address "$address" 'any(.result[]; .domain == $address)' <<<"$apps" >/dev/null ||
    { echo "STOP: no Access application protects $address. Run Plan and Apply first." >&2; exit 1; }
done

jq -r --arg address "$1" 'first(.result[] | select(.domain == $address) | .aud // empty)' <<<"$apps"