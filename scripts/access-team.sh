#!/usr/bin/env bash
# Prints the address of the Zero Trust team, which the app needs to check a login. Access sends a
# visitor without login there, so it is read from that redirect. Prints nothing for an address that
# has not been published yet: asking for it then would leave "no such name" cached for a while.
# Usage: access-team.sh HOSTNAME ; needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.
set -euo pipefail
API=${CF_API:-https://api.cloudflare.com/client/v4}
host=${1:?usage: access-team.sh HOSTNAME}
site=${SITE:-https://$host}
# A new address needs a few minutes for its DNS record and certificate.
ATTEMPTS=${ATTEMPTS:-30}
DELAY=${DELAY:-10}

domains=$(curl -sS -H @<(printf 'Authorization: Bearer %s\n' "${CLOUDFLARE_API_TOKEN:?}") \
  "$API/accounts/${CLOUDFLARE_ACCOUNT_ID:?}/workers/domains?hostname=$host")
[[ $(jq -r .success <<<"$domains") == true ]] ||
  { echo "STOP: cannot read the published addresses: $(jq -c .errors <<<"$domains")" >&2; exit 1; }
jq -e --arg host "$host" 'any(.result[]; .hostname == $host)' <<<"$domains" >/dev/null || exit 0

for ((attempt = 1; attempt <= ATTEMPTS; attempt++)); do
  redirect=$(curl -sS -o /dev/null --max-time 20 -w '%{redirect_url}' "$site/") || redirect=
  if [[ $redirect =~ ^(https://[a-z0-9-]+\.cloudflareaccess\.com)/ ]]; then
    echo "${BASH_REMATCH[1]}"
    exit 0
  fi
  sleep "$DELAY"
done
echo "STOP: $host does not send visitors to a Cloudflare Access login" >&2
exit 1