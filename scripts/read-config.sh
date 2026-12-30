#!/usr/bin/env bash
# Reads the deployment's config.json and prints what is needed before OpenTofu can start, as
# NAME=value lines. Usage: read-config.sh config.json [cloudflare-account-id]
set -euo pipefail

stop() { echo "STOP: $*" >&2; exit 1; }

config=${1:?usage: read-config.sh config.json [account-id]}
account=${2:-}
[[ -f $config ]] || stop "$config does not exist"
jq -e 'type == "object"' "$config" >/dev/null 2>&1 || stop "$config is not a JSON object"

setting() { # setting NAME PATTERN DESCRIPTION
  local value
  value=$(jq -r --arg key "$1" '.[$key] // empty | strings' "$config")
  [[ -n $value ]] || stop "$config has no \"$1\""
  [[ $value =~ $2 ]] || stop "\"$1\" in $config must be $3"
  printf '%s' "$value"
}

name=$(setting name '^[a-z][a-z0-9-]{1,30}[a-z0-9]$' \
  '3 to 32 lowercase letters, digits or hyphens, starting with a letter')
jurisdiction=$(setting jurisdiction '^(eu|fedramp|default)$' 'eu, fedramp or default')

echo "NAME=$name"
echo "JURISDICTION=$jurisdiction"
echo "STATE_BUCKET=$name-state"
echo "STATE_KEY=$name/infra.tfstate"
if [[ -n $account ]]; then
  host=$account
  [[ $jurisdiction == default ]] || host=$account.$jurisdiction
  echo "AWS_ENDPOINT_URL_S3=https://$host.r2.cloudflarestorage.com"
fi