#!/usr/bin/env bash
# Starts a throwaway copy of the app, put together the way a deployment is, with a new local database
# and the test data. Used by the end-to-end tests of every pull request. Nothing in Cloudflare is
# contacted.
set -euo pipefail
cd "$(dirname "$0")/.."
port=${1:-8787}
run=.wrangler/temporary-copy
rm -rf "$run"
mkdir -p "$run"

npm run build
scripts/bundle.sh . "$run/bundle"
node test-data/generate.ts "$run/bundle/test-data.sql"
echo '{"name": "temporary-copy"}' > "$run/config.json"
node scripts/deploy-config.mjs --config "$run/config.json" --environment local \
  --version 'temporary copy' --commit '' --database-id temporary \
  --bundle "$run/bundle" --output "$run/run/wrangler.json"

CI=1 npx wrangler d1 migrations apply DB --local --config "$run/run/wrangler.json" \
  --persist-to "$run/state"
node scripts/test-data.mjs load --config "$run/run/wrangler.json" \
  --file "$run/bundle/test-data.sql" --local --persist-to "$run/state"
# Wrangler also opens a port for debugging. Left to choose, two copies that start together can take the
# same one.
exec npx wrangler dev --config "$run/run/wrangler.json" --persist-to "$run/state" \
  --ip 127.0.0.1 --port "$port" --inspector-port "$((port + 1000))"