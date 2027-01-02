#!/usr/bin/env bash
# Creates the key that encrypts what users type, one for each environment. Run it yourself:
#
#   ./scripts/create-data-keys.sh PATH_TO_YOUR_PRIVATE_REPOSITORY
#
# Each key is saved as the secret DATA_KEY of its GitHub environment, and in the private file on
# this computer. No key is printed. Safe to run again: a key that exists is never replaced, because
# what was encrypted with it could never be read again.
set -euo pipefail
shopt -s inherit_errexit
set +x
umask 077

stop() { echo "STOP: $*" >&2; exit 1; }

for tool in jq gh openssl; do
  command -v "$tool" >/dev/null || stop "$tool is not installed"
done

deploy_dir=${1:-}
[[ -n $deploy_dir && -d $deploy_dir ]] || stop "give the folder of your private repository"
settings=$("$(dirname "$0")/read-config.sh" "$deploy_dir/config.json")
NAME=$(sed -n 's/^NAME=//p' <<<"$settings")
PRIVATE_FILE=${PRIVATE_FILE:-$HOME/.config/$NAME/keep-in-password-manager.txt}

repo=$(cd "$deploy_dir" && gh repo view --json nameWithOwner,visibility \
  --jq '.nameWithOwner + " " + .visibility') || stop "$deploy_dir is not a GitHub repository"
read -r REPO visibility <<<"$repo"
[[ $visibility == PRIVATE ]] || stop "$REPO is not private. Secrets and settings need a private one."

# Everything is checked before the first key is created.
declare -A saved
for env in DEV UAT PROD; do
  gh api "repos/$REPO/environments/$env" >/dev/null 2>&1 ||
    stop "$REPO has no $env environment. Run scripts/bootstrap-cloudflare.sh first."
  saved[$env]=$(gh secret list --repo "$REPO" --env "$env" --json name --jq '.[].name') ||
    stop "cannot read the secrets of the $env environment"
done

mkdir -p "$(dirname "$PRIVATE_FILE")"
touch "$PRIVATE_FILE"
chmod 600 "$PRIVATE_FILE"
for env in DEV UAT PROD; do
  key=$(sed -n "s/^DATA_KEY_$env=//p" "$PRIVATE_FILE" | tail -1)
  if grep -qxF DATA_KEY <<<"${saved[$env]}"; then
    echo "$env already has a key, left as it is"
    [[ -n $key ]] || echo "  It is not in $PRIVATE_FILE. Make sure that your password manager has it."
    continue
  fi
  if [[ -n $key ]]; then
    echo "$env gets the key that is in $PRIVATE_FILE"
  else
    key=$(openssl rand -base64 32)
    # First the copy. If the next step fails, running this again uses the same key.
    printf 'DATA_KEY_%s=%s\n' "$env" "$key" >>"$PRIVATE_FILE"
    echo "Created a key for $env"
  fi
  printf '%s' "$key" | gh secret set DATA_KEY --repo "$REPO" --env "$env" >/dev/null
done

[[ -s $PRIVATE_FILE ]] || rm "$PRIVATE_FILE"
echo "Without these keys, the names and numbers in the database cannot be read. Keep a copy of"
echo "$PRIVATE_FILE in your password manager."