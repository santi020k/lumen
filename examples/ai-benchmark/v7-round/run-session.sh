#!/bin/zsh
# Usage: run-session.sh <run> <arm>
# One clean headless Claude Code session that builds Orbit in $BENCH_ROOT/<run>/<arm>/orbit (prepared by prep.sh),
# with the isolation of harness/run-compare.sh: no session persistence, only the arm's MCP config, no user or local
# settings, no global Git configuration. Writes, in $BENCH_ROOT/<run>:
#   prompt-<arm>.txt   the exact prompt
#   context-<arm>.md   what the agent could see: prompt, model, tools, skills with hashes, MCP server, session init
#   agent-<arm>.jsonl  the stream-json transcript (.err: stderr; .done: exit code and seconds)
# Model and effort come from BENCH_MODEL (default claude-sonnet-5-5) and BENCH_EFFORT (default medium).
HERE=${0:A:h}
BENCH_ROOT=${BENCH_ROOT:?Set BENCH_ROOT to the folder that holds the base install, tarballs and runs}
RUN=${1:?Name the run, such as r1}; ARM=${2:?Name the arm: vanilla, lumen6 or lumen7}
R=$BENCH_ROOT/$RUN; DIR=$R/$ARM/orbit
[ -d $DIR/.git ] || { print -r -- "Run prep.sh $RUN $ARM first: no $DIR" >&2; exit 1 }
[ -e $R/agent-$ARM.jsonl ] && { print -r -- "exists: $R/agent-$ARM.jsonl" >&2; exit 1 }
MODEL=${BENCH_MODEL:-claude-sonnet-5-5}; EFFORT=${BENCH_EFFORT:-medium}

# Defaults are the vanilla session's; the Lumen arm files override them.
print -r -- '{"mcpServers":{}}' > $BENCH_ROOT/mcp-empty.json
MCP=$BENCH_ROOT/mcp-empty.json; SOURCES=""; EXTRA_TOOLS=""; EXTRA_ALLOWED=(); SKILL_FLAG=(--disable-slash-commands)
arm_prep() { :; }
source $HERE/arms/$ARM.sh
source $HERE/prompt.sh
print -r -- "$PROMPT" > $R/prompt-$ARM.txt

ARGS=(--print --no-session-persistence --strict-mcp-config --mcp-config $MCP
  --setting-sources "$SOURCES" "${SKILL_FLAG[@]}"
  --model $MODEL --effort $EFFORT --max-budget-usd 15
  --tools "Read,Write,Edit,Glob,Grep,Bash$EXTRA_TOOLS" --permission-mode acceptEdits
  --allowedTools "${EXTRA_ALLOWED[@]}" Read Write Edit Glob Grep "Bash(pnpm run build)" "Bash(pnpm run typecheck)"
  "Bash(pnpm run build:*)" "Bash(pnpm run typecheck:*)" "Bash(ls:*)"
  --output-format stream-json --verbose)

# Keep the machine's Git identity and hooks out of the session; commits still get a neutral author.
export GIT_CONFIG_GLOBAL=/dev/null GIT_AUTHOR_NAME=bench GIT_AUTHOR_EMAIL=bench@example.invalid
export GIT_COMMITTER_NAME=bench GIT_COMMITTER_EMAIL=bench@example.invalid
# The record of what the agent can see is written before the session starts; it stops here if a CLAUDE.md or
# AGENTS.md above the app folder could leak into the session.
CLAUDE_CODE_VERSION=$(claude --version 2>/dev/null) node $HERE/context.mjs $R $ARM -- "${ARGS[@]}" || exit 1

cd $DIR || exit 1
START=$(date +%s)
MCP_TIMEOUT=60000 claude "${ARGS[@]}" "$PROMPT" > $R/agent-$ARM.jsonl 2> $R/agent-$ARM.err
print -r -- "exit=$? seconds=$(( $(date +%s) - START ))" > $R/agent-$ARM.done
# Adds the tools, skills and MCP server status from the transcript's first system init event.
node $HERE/context.mjs $R $ARM
grep -q '^exit=0 ' $R/agent-$ARM.done
