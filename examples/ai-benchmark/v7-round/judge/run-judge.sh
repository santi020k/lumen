#!/bin/zsh
# Usage: run-judge.sh [judgeDir]   (default $BENCH_ROOT/${JUDGE_NAME:-judge}, prepared by prepare-judge.mjs)
# One clean headless Claude Code session scores the apps in <judgeDir>/blind. The session runs in a copy of blind/
# outside $BENCH_ROOT, with only the Read and Glob tools, no MCP servers, no settings, memory or CLAUDE.md, and
# Read and Glob denied on $BENCH_ROOT (where key.json, the apps and the transcripts live), $LUMEN_REPO, ~/.claude
# and any JUDGE_DENY paths. read-verdict.mjs then checks the answer and audits every path the judge opened.
# Writes, in <judgeDir>: judge-prompt.txt, judge-context.md, judge.jsonl (.err, .done) and scores.json.
# JUDGE_MODEL defaults to claude-opus-5-5, JUDGE_EFFORT to high, JUDGE_BUDGET to 10 (USD).
set -uo pipefail
HERE=${0:A:h}
BENCH_ROOT=${BENCH_ROOT:?Set BENCH_ROOT to the folder that holds the runs}
JD=${1:-$BENCH_ROOT/${JUDGE_NAME:-judge}}; JD=${JD:A}
[ -f $JD/blind/spec.md ] || { print -r -- "No $JD/blind/spec.md; run judge/prepare-judge.mjs first" >&2; exit 1 }
[ -e $JD/judge.jsonl ] && { print -r -- "exists: $JD/judge.jsonl" >&2; exit 1 }
MODEL=${JUDGE_MODEL:-claude-opus-5-5}; EFFORT=${JUDGE_EFFORT:-high}

# The review folder is a copy, so the judge's working folder has no path to the key or the runs.
REVIEW=$(mktemp -d "${JUDGE_TMP:-${TMPDIR:-/tmp}}/orbit-review.XXXXXX") || exit 1
REVIEW=${REVIEW:A}
[[ $REVIEW == ${BENCH_ROOT:A}/* ]] && { print -r -- "The review copy $REVIEW is inside BENCH_ROOT; set JUDGE_TMP elsewhere" >&2; exit 1 }
cp -Rp $JD/blind/. $REVIEW/

letters=(${(f)"$(cd $REVIEW && print -l [A-Z](/N))"})
(( ${#letters} >= 2 )) || { print -r -- "Need at least two app folders in $JD/blind" >&2; exit 1 }
LETTERS=${(j:, :)letters}
PROMPT=$(<$HERE/judge-prompt.md)
PROMPT=${PROMPT//\{\{LETTERS\}\}/$LETTERS}
print -r -- "$PROMPT" > $JD/judge-prompt.txt

print -r -- '{"mcpServers":{}}' > $JD/mcp-empty.json
deny=(${BENCH_ROOT:A} ${=JUDGE_DENY:-})
[ -n "${LUMEN_REPO:-}" ] && deny+=(${LUMEN_REPO:A})
DENY=()
for d in $deny; do DENY+=("Read(/$d/**)" "Glob(/$d/**)"); done
DENY+=("Read(~/.claude/**)" "Glob(~/.claude/**)")
ARGS=(--print --no-session-persistence --strict-mcp-config --mcp-config $JD/mcp-empty.json
  --setting-sources "" --disable-slash-commands
  --model $MODEL --effort $EFFORT --max-budget-usd ${JUDGE_BUDGET:-10}
  --tools "Read,Glob" --permission-mode default --add-dir $REVIEW
  --allowedTools Read Glob --disallowedTools "${DENY[@]}"
  --output-format stream-json --verbose)

{
  print -r -- "# Judge session: ${JD:t}"
  print
  print -r -- "- Claude Code: $(claude --version 2>/dev/null)"
  print -r -- "- Model: \`$MODEL\`, effort \`$EFFORT\`, budget ${JUDGE_BUDGET:-10} USD"
  print -r -- "- Working folder: \`$REVIEW\` (a copy of \`$JD/blind\`, deleted after the session)"
  print -r -- "- Tools: Read and Glob; no MCP servers, no settings (\`--setting-sources \"\"\`), no slash commands"
  print -r -- "- Denied: ${(j:, :)DENY}"
  print -r -- "- Apps: $LETTERS"
  print
  print -r -- '## Arguments (the prompt follows as the last argument)'
  print
  print -r -- '```json'
  node -e 'console.log(JSON.stringify(process.argv.slice(1), null, 1))' -- "${ARGS[@]}"
  print -r -- '```'
  print
  print -r -- '## Files in the review folder'
  print
  print -r -- '```text'
  (cd $REVIEW && find . -type f | LC_ALL=C sort | while read -r f; do print -r -- "$(shasum -a 256 $f | cut -c1-16)  ${f#./}"; done)
  print -r -- '```'
  print
  print -r -- '## Prompt'
  print
  print -r -- '```text'
  print -r -- "$PROMPT"
  print -r -- '```'
} > $JD/judge-context.md

cd $REVIEW || exit 1
START=$(date +%s)
GIT_CONFIG_GLOBAL=/dev/null claude "${ARGS[@]}" "$PROMPT" > $JD/judge.jsonl 2> $JD/judge.err
print -r -- "exit=$? seconds=$(( $(date +%s) - START ))" > $JD/judge.done
cd $JD
node $HERE/read-verdict.mjs $JD/judge.jsonl $JD/scores.json $REVIEW
usable=$?
rm -rf $REVIEW
(( usable == 0 )) && print -r -- "Next: node $HERE/unblind.mjs $JD"
exit $usable
