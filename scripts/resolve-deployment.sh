#!/usr/bin/env bash
# Turns what the owner typed into one commit, and refuses what may not be deployed.
# Reads ENVIRONMENT, WHAT, SOURCE (owner/repository of the app), PRIVATE (the deployer's) and
# START_AGAIN (true to empty the database first).
# Prints sha, short, version, name (the environment in lower case) as NAME=value lines.
set -euo pipefail
shopt -s inherit_errexit

stop() { echo "STOP: $*" >&2; exit 1; }

: "${ENVIRONMENT:?}" "${WHAT:?}" "${SOURCE:?}" "${PRIVATE:?}"
[[ $ENVIRONMENT =~ ^(DEV|UAT|PROD)$ ]] || stop "the environment must be DEV, UAT or PROD"
[[ $ENVIRONMENT != PROD || ${START_AGAIN:-false} == false ]] ||
  stop "PROD is never emptied. Run this again without \"start again\"."

if [[ $WHAT =~ ^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]]; then
  (( BASH_REMATCH[1] > 0 || BASH_REMATCH[2] >= 4 )) || stop "versions before v0.4.0 cannot be deployed"
  sha=$(gh api "repos/$SOURCE/commits/tags/$WHAT" --jq .sha) || stop "$SOURCE has no version $WHAT"
  version=$WHAT
elif [[ $WHAT =~ ^[1-9][0-9]*$ ]]; then
  [[ $ENVIRONMENT == DEV ]] || stop "only DEV takes a pull request. Give a version such as v1.0.0."
  pull=$(gh api "repos/$SOURCE/pulls/$WHAT") || stop "$SOURCE has no pull request $WHAT"
  [[ $(jq -r .state <<<"$pull") == open ]] || stop "pull request $WHAT is not open"
  [[ $(jq -r .base.ref <<<"$pull") == main ]] || stop "pull request $WHAT is not for main"
  [[ $(jq -r '.head.repo.full_name // empty' <<<"$pull") == "$SOURCE" ]] ||
    stop "pull request $WHAT comes from a fork. Read it, then push it to a branch of $SOURCE."
  sha=$(jq -r .head.sha <<<"$pull")
  checks=$(gh api "repos/$SOURCE/commits/$sha/check-runs?per_page=100")
  jq -e '[.check_runs[] | select(.conclusion == "success") | .name]
         | contains(["checks", "e2e"])' <<<"$checks" >/dev/null ||
    stop "the checks of pull request $WHAT have not passed"
  jq -e 'all(.check_runs[]; .conclusion | IN("success", "skipped", "neutral"))' \
    <<<"$checks" >/dev/null || stop "a check of pull request $WHAT is failing or still running"
  version="PR $WHAT"
else
  stop "give a version such as v1.0.0, or for DEV a pull request number"
fi

[[ $sha =~ ^[0-9a-f]{40}([0-9a-f]{24})?$ ]] || stop "no commit found for $WHAT"

# The UAT run leaves this mark after its smoke test passes.
if [[ $ENVIRONMENT == PROD ]]; then
  gh api "repos/$PRIVATE/git/ref/tags/uat-passed/$sha" >/dev/null 2>&1 ||
    stop "$version has not passed the smoke test on UAT. Deploy it there first."
fi

echo "sha=$sha"
echo "short=${sha:0:7}"
echo "version=$version"
echo "name=${ENVIRONMENT,,}"