#!/usr/bin/env bash
# Installs a pinned version of OpenTofu. The download is verified before it is used.
set -euo pipefail

version=1.13.14
checksum=0d0db2d476be176904cb4f3052560ee9ca2c85cf6c8d707186988ffd4ef18bea
archive="tofu_${version}_linux_amd64.zip"
dir=$(mktemp -d)

curl -sSfL -o "$dir/$archive" \
  "https://github.com/opentofu/opentofu/releases/download/v$version/$archive"
echo "$checksum  $dir/$archive" | sha256sum --check --quiet
unzip -q "$dir/$archive" tofu -d "$dir"
echo "$dir" >> "${GITHUB_PATH:?}"
