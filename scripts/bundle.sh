#!/usr/bin/env bash
# Collects what a deployment needs from a built app. Usage: bundle.sh APP_FOLDER OUTPUT_FOLDER
set -euo pipefail
app=${1:?usage: bundle.sh APP_FOLDER OUTPUT_FOLDER}
out=${2:?usage: bundle.sh APP_FOLDER OUTPUT_FOLDER}

built=("$app"/dist/*/wrangler.json)
[[ ${#built[@]} == 1 && -f ${built[0]} ]] || { echo "STOP: build the app first" >&2; exit 1; }

mkdir -p "$out/worker" "$out/client" "$out/migrations"
cp -r "$(dirname "${built[0]}")/." "$out/worker/"
rm -f "$out/worker/wrangler.json" "$out/worker/.dev.vars"
cp -r "$app/dist/client/." "$out/client/"
cp "$app"/migrations/*.sql "$out/migrations/"
# Only read as data: scripts/deploy-config.mjs decides what is taken from it.
cp "$app/wrangler.jsonc" "$out/wrangler.jsonc"