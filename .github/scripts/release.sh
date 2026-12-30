#!/usr/bin/env bash
# Gives every new commit on main a version tag and a GitHub release: vMAJOR.MIDDLE.PATCH
#   starts with "fix" or "chore"  -> patch   0.4.1 -> 0.4.2
#   contains the word "feature"   -> middle  0.4.1 -> 0.5.0
#   anything else                 -> patch
# The major number never changes automatically. To start 1.x, push v1.0.0 by hand.
set -euo pipefail

version_tags() {
  git tag --merged HEAD --list 'v*' --sort="$1" | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' || true
}

# 1. Tags. All untagged commits are handled, so a skipped run is recovered by the next one.
#    --first-parent counts a merged pull request once.
latest=$(version_tags -v:refname | sed -n 1p)
range=HEAD
[[ -n $latest ]] && range="$latest..HEAD"
IFS=. read -r major middle patch <<<"${latest:-v0.0.0}"
major=${major#v}

new=()
for commit in $(git rev-list --first-parent --reverse "$range"); do
  subject=$(git show -s --format=%s "$commit" | tr '[:upper:]' '[:lower:]')
  if [[ ! $subject =~ ^(fix|chore)([^a-z]|$) ]] && grep -qwE 'feature|feat' <<<"$subject"; then
    middle=$((middle + 1))
    patch=0
  else
    patch=$((patch + 1))
  fi
  tag="v$major.$middle.$patch"
  git tag "$tag" "$commit"
  new+=("refs/tags/$tag")
  echo "tag      $tag  ${commit:0:7}"
done
((${#new[@]} == 0)) || git push --quiet --atomic origin "${new[@]}"

# 2. Releases, for every tag without one. This also repairs earlier failures.
released=$(gh release list --limit 1000 --json tagName --jq '.[].tagName')
previous=
for tag in $(version_tags v:refname); do
  if ! grep -qxF "$tag" <<<"$released"; then
    args=(--verify-tag --title "$tag" --notes "$(git show -s --format=%s "$tag^{commit}")" --generate-notes)
    [[ -n $previous ]] && args+=(--notes-start-tag "$previous")
    gh release create "$tag" "${args[@]}"
    echo "release  $tag"
  fi
  previous=$tag
done
