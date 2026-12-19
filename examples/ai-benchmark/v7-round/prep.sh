#!/bin/zsh
# Usage: prep.sh <run> <arm>
# Copies the installed Orbit base ($BENCH_ROOT/base-orbit, made from fixture/ on first use) into
# $BENCH_ROOT/<run>/<arm>/orbit, applies the arm's setup (arms/<arm>.sh), and commits the result, so any later
# change to the files the agent may not edit shows in git and in $BENCH_ROOT/<run>/<arm>/protected.sha256.
set -euo pipefail
HERE=${0:A:h}
BENCH_ROOT=${BENCH_ROOT:?Set BENCH_ROOT to the folder that holds the base install, tarballs and runs}
RUN=${1:?Name the run, such as r1}; ARM=${2:?Name the arm: vanilla, lumen6 or lumen7}
[ -f $HERE/arms/$ARM.sh ] || { print -r -- "Unknown arm $ARM: no $HERE/arms/$ARM.sh" >&2; exit 1 }
# Keep the machine's Git configuration (identity, hooks, signing) out of the prepared repositories.
export GIT_CONFIG_GLOBAL=/dev/null
commit() { git -c user.name=bench -c user.email=bench@example.invalid commit -qm "$1"; }

BASE=$BENCH_ROOT/base-orbit
if [ ! -d $BASE/node_modules ]; then
  rm -rf $BASE && mkdir -p $BASE && cp -R $HERE/fixture/. $BASE/
  (cd $BASE && pnpm install --prefer-offline >/dev/null)
fi

T=$BENCH_ROOT/$RUN/$ARM/orbit
[ -e $T ] && { print -r -- "exists: $T" >&2; exit 1 }
mkdir -p $T && cp -R $BASE/. $T/
arm_prep() { :; }
source $HERE/arms/$ARM.sh
# Standalone subshells, so set -e stops on the first failing setup command.
(cd $T; arm_prep)
(cd $T; git init -q; git add -A; commit "Orbit fixture with the $ARM setup")
# index.html is hashed too: summarize.mjs accepts changes to <html> attributes and the title only.
protected=(package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.json vite.config.ts index.html src/data.ts)
(cd $T; shasum -a 256 ${^protected}(N)) > $BENCH_ROOT/$RUN/$ARM/protected.sha256
print -r -- "prepared $T"
