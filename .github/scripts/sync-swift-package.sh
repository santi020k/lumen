#!/usr/bin/env bash
set -euo pipefail

package="$1"
mirror="$2"
tag="$3"
[[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "$tag is not a stable release tag." >&2; exit 1; }

cd "$mirror"
if git rev-parse -q --verify "refs/tags/$tag" > /dev/null; then
  echo "The Swift package mirror already publishes $tag."
  exit 0
fi

# The first publish starts from an empty repository.
if git rev-parse -q --verify HEAD > /dev/null; then
  git switch -C main
else
  git switch --orphan main
fi
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'

rsync --archive --delete --exclude=/.git/ "$package/" ./
git add --all
if git diff --cached --quiet; then
  echo "The Swift package is unchanged since the last release; tagging the current revision."
else
  git commit --quiet -m "Publish Lumen $tag"
fi

# SwiftPM resolves versions from tags, so every release gets one, even without a source change.
git tag -a "$tag" -m "Lumen $tag"
git push origin HEAD:refs/heads/main "refs/tags/$tag"
