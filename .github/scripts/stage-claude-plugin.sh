#!/usr/bin/env bash
set -euo pipefail

tag="$1"
destination="$2"
[[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]

# Take all listing and skill content from the release, even on a later workflow rerun.
source_root="$(mktemp -d)"
trap 'rm -rf "$source_root"' EXIT
git archive "refs/tags/$tag" -- LICENSE plugins/claude-directory plugins/lumen-ui/plugin.json \
  plugins/lumen-ui/assets/icon.png plugins/lumen-ui/skills | tar -x -C "$source_root"

node scripts/stage-claude-plugin.mjs "$source_root" "$destination"
