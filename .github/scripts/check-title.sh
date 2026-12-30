#!/usr/bin/env bash
# The pull request title becomes the commit title, which decides the next version (see release.sh).
set -euo pipefail

title=${PR_TITLE:?PR_TITLE is not set}

if [[ ! $title =~ ^(feature|feat|fix|chore|docs)(\([^\)]+\))?!?:\ .+ ]]; then
  echo "Title must look like 'feature: ...', 'fix: ...', 'chore: ...' or 'docs: ...'"
  exit 1
fi

# A docs title with this word would raise the middle version number by accident.
if [[ ${BASH_REMATCH[1]} == docs ]] && grep -qiwE 'feature|feat' <<<"$title"; then
  echo "A docs title must not contain the word 'feature', because it would create a new middle version."
  exit 1
fi

echo "Title is valid."
