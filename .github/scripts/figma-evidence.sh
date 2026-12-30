#!/usr/bin/env bash
# Only an actual adapter pass from this PR's merge commit counts. Never wait for another
# workflow. A missing job, API error, or reused/skipped step leaves the local test enabled.
set -euo pipefail
api="repos/$GITHUB_REPOSITORY/actions"
if ! runs=$(gh api "$api/workflows/figma-plugin.yml/runs?event=pull_request&head_sha=$PR_HEAD&per_page=10"); then
  exit 0
fi
title="Build and verify the Figma plugin · PR #$PR_NUMBER · base "
run=$(jq -r --arg title "$title" --arg head "$PR_HEAD" '
  [.workflow_runs[] | select(.head_sha == $head and .event == "pull_request" and
    (.display_title | startswith($title)))] | first | .id // empty' <<< "$runs") || exit 0
[[ "$run" =~ ^[0-9]+$ ]] || exit 0
if gh api "$api/runs/$run/jobs?filter=latest" |
  jq -e --arg step "Verify exports against all supported web adapters ($GITHUB_SHA)" '
    any(.jobs[]; .name == "Figma web adapters" and .conclusion == "success" and
      any(.steps[]; .name == $step and .conclusion == "success"))' >/dev/null; then
  echo 'verified=true' >> "$GITHUB_OUTPUT"
fi
