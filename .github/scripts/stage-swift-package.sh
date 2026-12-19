#!/usr/bin/env bash
set -euo pipefail

tag="$1"
destination="$2"
[[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "$tag is not a stable release tag." >&2; exit 1; }

# Take the manifest and its package folders from the release, even on a later workflow rerun.
source_root="$(mktemp -d)"
trap 'rm -rf "$source_root"' EXIT
git show "refs/tags/$tag:Package.swift" > "$source_root/Package.swift"
roots=()
while IFS= read -r root; do roots+=("$root"); done < <(node scripts/stage-swift-package.mjs --roots "$source_root/Package.swift")
git archive "refs/tags/$tag" -- LICENSE THIRD_PARTY_NOTICES.md "${roots[@]}" | tar -x -C "$source_root"

node scripts/stage-swift-package.mjs "$source_root" "$destination" "$tag"
