#!/usr/bin/env bash
# Restore only fingerprints. The renderer still validates the tracked bytes and inputs of every card.
set -euo pipefail
index=apps/docs/.og-cache.json
# Record where the fingerprints came from, so a run that redraws every card shows why.
report() {
  echo "$1"
  if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then echo "Social card index: $1" >> "$GITHUB_STEP_SUMMARY"; fi
}
if [[ -s "$index" ]]; then
  report "Reused the index restored from the Actions cache."
  exit 0
fi
digest="${1:-$(node apps/docs/scripts/social-card-renderer-versions.mjs | sha256sum | cut -d ' ' -f1)}"
[[ "$digest" =~ ^[a-f0-9]{64}$ ]]
name="docs-card-index-$digest"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# The repository-wide artifact search can also return pull request uploads. Accept only a
# successful push from this repository's main branch in the production docs workflow.
gh api "repos/$GITHUB_REPOSITORY/actions/artifacts?name=$name&per_page=20" \
  --jq '.artifacts[] | select(.expired == false and .workflow_run.head_branch == "main") | .workflow_run.id' > "$work/runs"
while read -r run; do
  [[ "$run" =~ ^[0-9]+$ ]] || continue
  gh api "repos/$GITHUB_REPOSITORY/actions/runs/$run" | jq -e --arg repo "$GITHUB_REPOSITORY" '
    .path == ".github/workflows/deploy-docs.yml" and .event == "push" and
    .head_repository.full_name == $repo and .head_branch == "main" and .conclusion == "success"
  ' > /dev/null || continue
  gh run download "$run" --name "$name" --dir "$work/$run" || continue
  file="$work/$run/.og-cache.json"
  if [[ -f "$file" && ! -L "$file" ]] && jq -e 'type == "object"' "$file" > /dev/null; then
    cp "$file" "$index"
    report "Restored the card index from docs deployment $run."
    exit 0
  fi
done < "$work/runs"
report "No matching deployment index. Generating all cards."
