#!/usr/bin/env bash
# One-time setup of a deployment. Run it yourself, in your own terminal:
#
#   ./scripts/bootstrap-cloudflare.sh PATH_TO_YOUR_PRIVATE_REPOSITORY
#
# It creates the state bucket, the Cloudflare tokens and the service tokens, and saves them as
# secrets of your private repository and of its DEV, UAT and PROD environments. No secret is
# printed. It needs a temporary "bootstrap"
# token (see docs/deploy.md), which it offers to revoke at the end. Safe to run again: it only
# creates what is missing.
set -euo pipefail
shopt -s inherit_errexit
set +x
umask 077

API=${CF_API:-https://api.cloudflare.com/client/v4}

stop() { echo "STOP: $*" >&2; exit 1; }

for tool in curl jq gh openssl sha256sum; do
  command -v "$tool" >/dev/null || stop "$tool is not installed"
done

# ---------- the deployment ----------
deploy_dir=${1:-}
[[ -n $deploy_dir && -d $deploy_dir ]] || stop "give the folder of your private repository"
settings=$("$(dirname "$0")/read-config.sh" "$deploy_dir/config.json")
setting() { sed -n "s/^$1=//p" <<<"$settings"; }
NAME=$(setting NAME)
JURISDICTION=$(setting JURISDICTION)
BUCKET=$(setting STATE_BUCKET)
domains=$(jq -r '.domains.dev, .domains.uat, .domains.prod' "$deploy_dir/config.json")
grep -qvE '^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$' <<<"$domains" &&
  stop "config.json needs a domain for dev, uat and prod, such as app.example.com"
PRIVATE_FILE=${PRIVATE_FILE:-$HOME/.config/$NAME/keep-in-password-manager.txt}

gh auth status >/dev/null 2>&1 || stop "run 'gh auth login' first"
repo=$(cd "$deploy_dir" && gh repo view --json nameWithOwner,visibility \
  --jq '.nameWithOwner + " " + .visibility') || stop "$deploy_dir is not a GitHub repository"
read -r REPO visibility <<<"$repo"
[[ $visibility == PRIVATE ]] || stop "$REPO is not private. Secrets and settings need a private one."
echo "Setting up '$NAME' for $REPO"

# ---------- what we need from you ----------
if [[ -z ${BOOTSTRAP_TOKEN:-} ]]; then
  read -rsp "Paste the bootstrap token (it stays hidden): " BOOTSTRAP_TOKEN
  echo
fi
if [[ -z ${CLOUDFLARE_ACCOUNT_ID:-} ]]; then
  read -rp "Cloudflare account ID: " CLOUDFLARE_ACCOUNT_ID
fi
ACCOUNT=$CLOUDFLARE_ACCOUNT_ID
[[ $ACCOUNT =~ ^[0-9a-f]{32}$ ]] || stop "the account ID should be 32 characters, 0-9 and a-f"

# The token is passed to curl through a pipe, so it never appears in the process list.
request() { # request METHOD PATH [JSON] ; prints the "result" of the answer
  local method=$1 path=$2 body=${3:-} response
  local args=(-sS -X "$method" -H "Content-Type: application/json" -H "cf-r2-jurisdiction: $JURISDICTION")
  [[ -n $body ]] && args+=(--data-binary @-)
  response=$(printf '%s' "$body" |
    curl "${args[@]}" -H @<(printf 'Authorization: Bearer %s\n' "$BOOTSTRAP_TOKEN") \
      "$API$path") || stop "no answer from Cloudflare"
  if [[ $(jq -r '.success' <<<"$response") != true ]]; then
    echo "Cloudflare refused $method $path: $(jq -c '.errors' <<<"$response")" >&2
    return 1
  fi
  jq -c '.result' <<<"$response"
}
cf() { request "$1" "/accounts/$ACCOUNT$2" "${@:3}"; } # the same, inside the account

# ---------- checks, before anything is created ----------
echo "Checking..."
me=$(cf GET /tokens/verify) || stop "the bootstrap token is not valid for this account"
bootstrap_id=$(jq -r .id <<<"$me")
cf GET /r2/buckets >/dev/null || stop "turn R2 on first: dashboard > Storage & databases > R2"
groups=$(cf GET /tokens/permission_groups) || stop "the token lacks 'Account API Tokens Edit'"
group_id() { # group_id NAME SCOPE
  local id
  id=$(jq -r --arg n "$1" --arg s "$2" \
    '[.[] | select(.name == $n and (.scopes | index($s)))][0].id // empty' <<<"$groups")
  [[ -n $id ]] || stop "Cloudflare has no permission called '$1'"
  printf '%s' "$id"
}

account_scope=com.cloudflare.api.account
account_policy() { # account_policy "Permission name"...
  local ids=() name
  for name in "$@"; do ids+=("$(group_id "$name" $account_scope)"); done
  printf '%s\n' "${ids[@]}" | jq -R '{id: .}' |
    jq -sc --arg r "$account_scope.$ACCOUNT" \
      '[{effect: "allow", resources: {($r): "*"}, permission_groups: .}]'
}

plan_policy=$(account_policy "D1 Read" "Access: Apps and Policies Read" \
  "Access: Organizations, Identity Providers, and Groups Read" "Access: Service Tokens Read")
apply_policy=$(account_policy "D1 Write" "Access: Apps and Policies Write" \
  "Access: Organizations, Identity Providers, and Groups Write" "Access: Service Tokens Read")
bucket_group=$(group_id "Workers R2 Storage Bucket Item Write" com.cloudflare.edge.r2.bucket)

zone_scope=com.cloudflare.api.account.zone
zone_of() { # zone_of DOMAIN ; the ID of the Cloudflare zone it belongs to
  local name=$1 id
  while [[ $name == *.* ]]; do
    id=$(request GET "/zones?name=$name&account.id=$ACCOUNT" | jq -r '.[0].id // empty') ||
      stop "the bootstrap token lacks 'Zone Read' for your domain"
    if [[ -n $id ]]; then printf '%s\n' "$id"; return; fi
    name=${name#*.}
  done
  stop "no zone in this Cloudflare account holds $1"
}
zones=()
while read -r domain; do zones+=("$(zone_of "$domain")"); done <<<"$domains"
zone_resources=$(printf '%s\n' "${zones[@]}" | sort -u |
  jq -R --arg scope "$zone_scope" '{($scope + "." + .): "*"}' | jq -sc add)
routes_group=$(group_id "Workers Routes Write" $zone_scope)
zone_read_group=$(group_id "Zone Read" $zone_scope)
zone_policy=$(jq -nc --argjson r "$zone_resources" --arg a "$routes_group" --arg b "$zone_read_group" \
  '{effect: "allow", resources: $r, permission_groups: [{id: $a}, {id: $b}]}')
# Publishes the Worker on its own addresses and migrates the database. It can read, but not change,
# the Access applications, to check that they are there before publishing.
deploy_account_policy=$(account_policy "Workers Scripts Write" "D1 Write" "Access: Apps and Policies Read")
deploy_policy=$(jq -c --argjson zone "$zone_policy" '. + [$zone]' <<<"$deploy_account_policy")

state_policy=$(jq -nc --arg r "com.cloudflare.edge.r2.bucket.${ACCOUNT}_${JURISDICTION}_$BUCKET" \
  --arg g "$bucket_group" \
  '[{effect: "allow", resources: {($r): "*"}, permission_groups: [{id: $g}]}]')

saved=$(gh secret list --repo "$REPO" --json name --jq '.[].name') ||
  stop "cannot read the secrets of $REPO"
has() { grep -qxF "$1" <<<"$saved"; }
save() { printf '%s' "$2" | gh secret set "$1" --repo "$REPO" >/dev/null; echo "  saved $1"; }

# The environments of the private repository, and which service token each one uses.
environments=(DEV UAT PROD)
declare -A service=([DEV]="$NAME-test-a" [UAT]="$NAME-test-b" [PROD]="$NAME-prod-health")
declare -A env_saved
for env in "${environments[@]}"; do
  gh api "repos/$REPO/environments/$env" >/dev/null 2>&1 ||
    gh api -X PUT "repos/$REPO/environments/$env" >/dev/null ||
    stop "cannot create the $env environment in $REPO"
  env_saved[$env]=$(gh secret list --repo "$REPO" --env "$env" --json name --jq '.[].name') ||
    stop "cannot read the secrets of the $env environment"
done
env_has() { grep -qxF "$2" <<<"${env_saved[$1]}"; }
env_save() { # env_save ENVIRONMENT NAME VALUE
  printf '%s' "$3" | gh secret set "$2" --repo "$REPO" --env "$1" >/dev/null
  echo "  saved $2 for $1"
}

mkdir -p "$(dirname "$PRIVATE_FILE")"
touch "$PRIVATE_FILE"
chmod 600 "$PRIVATE_FILE"
keep() { printf '%s=%s\n' "$1" "$2" >>"$PRIVATE_FILE"; }
kept() { sed -n "s/^$1=//p" "$PRIVATE_FILE" | tail -1; }

has CLOUDFLARE_ACCOUNT_ID || save CLOUDFLARE_ACCOUNT_ID "$ACCOUNT"

# ---------- state passphrase ----------
buckets=$(cf GET /r2/buckets)
bucket_exists() { jq -e --arg n "$BUCKET" '.buckets[]? | select(.name == $n)' <<<"$buckets" >/dev/null; }

if ! has STATE_PASSPHRASE; then
  passphrase=$(kept STATE_PASSPHRASE)
  if [[ -z $passphrase ]] && bucket_exists; then
    # A new passphrase could never open the state that is already there.
    passphrase=${STATE_PASSPHRASE:-}
    if [[ -z $passphrase ]]; then
      read -rsp "A state bucket already exists. Paste its state passphrase (hidden): " passphrase || true
      echo
    fi
    (( ${#passphrase} >= 32 )) || stop "the existing state passphrase is needed, from your password manager"
  elif [[ -z $passphrase ]]; then
    passphrase=$(openssl rand -base64 48 | tr -d '\n')
    keep STATE_PASSPHRASE "$passphrase"
  fi
  save STATE_PASSPHRASE "$passphrase"
fi

# ---------- state bucket ----------
if bucket_exists; then
  echo "Bucket $BUCKET already exists"
else
  cf POST /r2/buckets "$(jq -nc --arg n "$BUCKET" '{name: $n}')" >/dev/null
  echo "Created bucket $BUCKET (jurisdiction: $JURISDICTION)"
fi

# ---------- API tokens ----------
tokens=$(cf GET "/tokens?per_page=50")
new_token() { # new_token NAME POLICIES ; sets token_id and token_value
  local result
  token_id=$(jq -r --arg n "$1" '[.[] | select(.name == $n)][0].id // empty' <<<"$tokens")
  if [[ -n $token_id ]]; then
    # It exists but its value was never saved. A value cannot be read back, so make a new one,
    # after bringing its permissions up to date.
    cf PUT "/tokens/$token_id" \
      "$(jq -nc --arg n "$1" --argjson p "$2" '{name: $n, policies: $p, status: "active"}')" >/dev/null
    token_value=$(cf PUT "/tokens/$token_id/value" '{}' | jq -r .)
    echo "New value for the existing token $1"
  else
    result=$(cf POST /tokens "$(jq -nc --arg n "$1" --argjson p "$2" '{name: $n, policies: $p}')")
    token_id=$(jq -r .id <<<"$result")
    token_value=$(jq -r .value <<<"$result")
    echo "Created token $1"
  fi
  [[ -n $token_value && $token_value != null ]] || stop "Cloudflare returned no value for $1"
}

if ! has CLOUDFLARE_PLAN_TOKEN; then
  new_token "$NAME-plan" "$plan_policy"
  save CLOUDFLARE_PLAN_TOKEN "$token_value"
fi
if ! has CLOUDFLARE_APPLY_TOKEN; then
  new_token "$NAME-apply" "$apply_policy"
  save CLOUDFLARE_APPLY_TOKEN "$token_value"
fi
if ! { has R2_ACCESS_KEY_ID && has R2_SECRET_ACCESS_KEY; }; then
  new_token "$NAME-state" "$state_policy"
  save R2_ACCESS_KEY_ID "$token_id"
  # For R2, the secret key is the SHA-256 of the token value.
  save R2_SECRET_ACCESS_KEY "$(printf '%s' "$token_value" | sha256sum | cut -d' ' -f1)"
fi

# ---------- service tokens for automated tests ----------
services=$(cf GET "/access/service_tokens?per_page=50")
for name in "$NAME-test-a" "$NAME-test-b" "$NAME-prod-health"; do
  id=$(jq -r --arg n "$name" '[.[] | select(.name == $n)][0].id // empty' <<<"$services")
  # An existing one is never changed, so running this again cannot break what already uses it.
  if [[ -n $id ]]; then
    echo "Service token $name already exists, left as it is"
    continue
  fi
  result=$(cf POST /access/service_tokens "$(jq -nc --arg n "$name" '{name: $n, duration: "8760h"}')")
  echo "Created service token $name"
  keep "${name}_id" "$(jq -r .client_id <<<"$result")"
  keep "${name}_secret" "$(jq -r .client_secret <<<"$result")"
done

# ---------- what deploying needs ----------
missing=false
for env in "${environments[@]}"; do env_has "$env" CLOUDFLARE_DEPLOY_TOKEN || missing=true; done
if $missing; then
  new_token "$NAME-deploy" "$deploy_policy"
  # A new value replaces the old one, so every environment gets it.
  for env in "${environments[@]}"; do env_save "$env" CLOUDFLARE_DEPLOY_TOKEN "$token_value"; done
fi

services=$(cf GET "/access/service_tokens?per_page=50")
for env in "${environments[@]}"; do
  env_has "$env" ACCESS_CLIENT_ID && env_has "$env" ACCESS_CLIENT_SECRET && continue
  name=${service[$env]}
  client_id=$(kept "${name}_id")
  client_secret=$(kept "${name}_secret")
  if [[ -z $client_id || -z $client_secret ]]; then
    # Its secret cannot be read back. Renewing it replaces the old secret.
    id=$(jq -r --arg n "$name" '[.[] | select(.name == $n)][0].id // empty' <<<"$services")
    result=$(cf POST "/access/service_tokens/$id/rotate" '{}')
    client_id=$(jq -r .client_id <<<"$result")
    client_secret=$(jq -r .client_secret <<<"$result")
    echo "Renewed the secret of service token $name"
    keep "${name}_id" "$client_id"
    keep "${name}_secret" "$client_secret"
  fi
  env_save "$env" ACCESS_CLIENT_ID "$client_id"
  env_save "$env" ACCESS_CLIENT_SECRET "$client_secret"
done

# ---------- encryption keys ----------
PRIVATE_FILE=$PRIVATE_FILE "$(dirname "$0")/create-data-keys.sh" "$deploy_dir"

echo
echo "Done."
if [[ -s $PRIVATE_FILE ]]; then
  echo "Now copy everything in $PRIVATE_FILE into your password manager, then delete the file."
else
  rm "$PRIVATE_FILE"
fi

# ---------- remove the powerful token ----------
answer=${REVOKE:-}
[[ -n $answer ]] || read -rp "Revoke the bootstrap token now? [Y/n] " answer
if [[ ${answer,,} != n* ]]; then
  cf DELETE "/tokens/$bootstrap_id" >/dev/null && echo "Bootstrap token revoked."
else
  echo "Remember to delete the bootstrap token in the dashboard."
fi