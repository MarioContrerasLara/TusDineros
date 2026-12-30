#!/usr/bin/env bash
# One-time setup of a deployment. Run it yourself, in your own terminal:
#
#   ./scripts/bootstrap-cloudflare.sh PATH_TO_YOUR_PRIVATE_REPOSITORY
#
# It creates the state bucket, the Cloudflare tokens and the service tokens, and saves them as
# secrets of your private repository. No secret is printed. It needs a temporary "bootstrap"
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
cf() { # cf METHOD PATH [JSON] ; prints the "result" of the answer
  local method=$1 path=$2 body=${3:-} response
  local args=(-sS -X "$method" -H "Content-Type: application/json" -H "cf-r2-jurisdiction: $JURISDICTION")
  [[ -n $body ]] && args+=(--data-binary @-)
  response=$(printf '%s' "$body" |
    curl "${args[@]}" -H @<(printf 'Authorization: Bearer %s\n' "$BOOTSTRAP_TOKEN") \
      "$API/accounts/$ACCOUNT$path") || stop "no answer from Cloudflare"
  if [[ $(jq -r '.success' <<<"$response") != true ]]; then
    echo "Cloudflare refused $method $path: $(jq -c '.errors' <<<"$response")" >&2
    return 1
  fi
  jq -c '.result' <<<"$response"
}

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
state_policy=$(jq -nc --arg r "com.cloudflare.edge.r2.bucket.${ACCOUNT}_${JURISDICTION}_$BUCKET" \
  --arg g "$bucket_group" \
  '[{effect: "allow", resources: {($r): "*"}, permission_groups: [{id: $g}]}]')

saved=$(gh secret list --repo "$REPO" --json name --jq '.[].name') ||
  stop "cannot read the secrets of $REPO"
has() { grep -qxF "$1" <<<"$saved"; }
save() { printf '%s' "$2" | gh secret set "$1" --repo "$REPO" >/dev/null; echo "  saved $1"; }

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
    # It exists but its value was never saved. A value cannot be read back, so make a new one.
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