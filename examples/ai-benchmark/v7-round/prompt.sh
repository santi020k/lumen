#!/bin/zsh
# Builds the Orbit prompt from $APPROACH and requirements.txt into $PROMPT.
# Sourced by run-session.sh after the arm file. Run directly to print an arm's prompt: zsh prompt.sh lumen7
# The rules, quality and done sentences are the comparison round's (harness/run-compare.sh), except that
# index.html may now be edited for <html> attributes and the title, and NOW in src/data.ts is the current time.
if [[ $ZSH_EVAL_CONTEXT != *:file* ]]; then
  HERE=${0:A:h}; ARM=${1:?Name the arm: vanilla, lumen6 or lumen7}
  BENCH_ROOT=${BENCH_ROOT:-<BENCH_ROOT>}
  arm_prep() { :; }
  source $HERE/arms/$ARM.sh
fi
ORBIT_RULES='Dependencies are already installed; do not add, remove or upgrade dependencies, and do not edit package.json, pnpm-workspace.yaml, tsconfig.json, vite.config.ts or src/data.ts. You may edit index.html only to set attributes on the <html> element and the document title. Seed data is in src/data.ts; treat its NOW as the current time, and keep all state in memory (no backend).'
ORBIT_DONE='Done means pnpm run build passes with zero errors. You may run pnpm run build and pnpm run typecheck. Do not start a dev server. Work only inside this folder.'
PROMPT=$(cat <<P
Build Orbit, a ground-station console for a small satellite fleet, in this Vite + React 19 + TypeScript project. $ORBIT_RULES

UI approach: ${APPROACH:?The arm file sets APPROACH}

Requirements:
$(<$HERE/requirements.txt)

$ORBIT_DONE When finished, reply with a short summary of the files you created.
P
)
[[ $ZSH_EVAL_CONTEXT != *:file* ]] && print -r -- "$PROMPT"
