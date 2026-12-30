#!/usr/bin/env bash
# Scans the history of the current branch for secrets. The download is verified before it runs.
set -euo pipefail

version=8.30.1
checksum=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb
archive="gitleaks_${version}_linux_x64.tar.gz"
dir=$(mktemp -d)

curl -sSfL -o "$dir/$archive" \
  "https://github.com/gitleaks/gitleaks/releases/download/v$version/$archive"
echo "$checksum  $dir/$archive" | sha256sum --check --quiet
tar -xzf "$dir/$archive" -C "$dir" gitleaks

# --log-opts=HEAD: only this branch, so a secret on someone else's branch cannot block this one.
"$dir/gitleaks" git --no-banner --redact --log-opts=HEAD .
