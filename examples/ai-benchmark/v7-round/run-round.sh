#!/bin/zsh
# Usage: run-round.sh <run>
# One run of the round: prepares the vanilla, lumen6 and lumen7 arms in $BENCH_ROOT/<run>, runs their three sessions
# side by side (starts staggered by 20 s), then verifies each app and writes each session's metrics.
# ARMS="lumen7" limits the run to some arms, for example to repeat one that failed.
set -uo pipefail
HERE=${0:A:h}
BENCH_ROOT=${BENCH_ROOT:?Set BENCH_ROOT to the folder that holds the base install, tarballs and runs}
RUN=${1:?Name the run, such as r1}
export LUMEN_REPO=${LUMEN_REPO:?Set LUMEN_REPO to the Lumen checkout: Playwright, axe-core, skills and the MCP server}
ARMS=(${=ARMS:-vanilla lumen6 lumen7})
R=$BENCH_ROOT/$RUN
mkdir -p $R
log() { print -r -- "$(date +%H:%M:%S) $*" | tee -a $R/progress.log }

# Preflight: everything a session or the verifier needs, before any session spends tokens.
command -v claude >/dev/null || { log 'claude is not on PATH'; exit 1 }
[ -e $LUMEN_REPO/node_modules/@playwright/test ] || { log "No Playwright in $LUMEN_REPO; run pnpm install there"; exit 1 }
if (( ${ARMS[(Ie)lumen7]} )); then
  MCP_PACKAGE=${LUMEN7_SNAPSHOT:+$LUMEN7_SNAPSHOT/mcp/node_modules/@santi020k/lumen-mcp}
  MCP_PACKAGE=${MCP_PACKAGE:-$LUMEN_REPO/packages/mcp}
  [ -f $MCP_PACKAGE/dist/index.js ] || { log "Build $MCP_PACKAGE first"; exit 1 }
  for name in lumen-core lumen-react lumen; do
    matches=($BENCH_ROOT/tarballs/santi020k-$name-[0-9]*.tgz(N))
    (( ${#matches} == 1 )) || { log "Expected one $BENCH_ROOT/tarballs/santi020k-$name-<version>.tgz, found ${#matches}"; exit 1 }
  done
  # A stale MCP build would give the lumen7 agent the previous major's catalog.
  react=($BENCH_ROOT/tarballs/santi020k-lumen-react-[0-9]*.tgz)
  react_major=${${react:t}#santi020k-lumen-react-}; react_major=${react_major%%.*}
  mcp_version=$(node -p 'require(process.argv[1]).version' $MCP_PACKAGE/package.json)
  [ ${mcp_version%%.*} = $react_major ] || { log "MCP server $mcp_version does not match the lumen-react $react_major.x tarball; rebuild $MCP_PACKAGE"; exit 1 }
fi

for arm in $ARMS; do
  log "prep $arm"
  $HERE/prep.sh $RUN $arm > $R/prep-$arm.log 2>&1 || { log "prep $arm failed: see $R/prep-$arm.log"; exit 1 }
done

pids=()
for arm in $ARMS; do
  log "session $arm started"
  ( $HERE/run-session.sh $RUN $arm > $R/run-$arm.log 2>&1; log "session $arm $(cat $R/agent-$arm.done 2>/dev/null)" ) &
  pids+=($!)
  # Staggered starts give each MCP server time to come up before the next session loads.
  [ $arm = $ARMS[-1] ] || sleep 20
done
for pid in $pids; do wait $pid; done

# Verification runs one app at a time, after every session has ended, so builds and browsers don't compete.
failed=0
for arm in $ARMS; do
  log "verify $arm"
  node $HERE/verify.mjs $R/$arm/orbit $R/verify-$arm > $R/verify-$arm.log 2>&1 || failed=1
  node -e 'const r = require(process.argv[1]); console.log(`build ${r.build}, checks ${r.summary.checksPassed}/${r.summary.checksTotal}, axe nodes ${r.summary.axeViolationNodes}, overflow ${r.summary.maxOverflowPx}px, mid-word breaks ${r.summary.midWordBreaks}`)' \
    $R/verify-$arm/verify.json 2>/dev/null | while read -r line; do log "verified $arm: $line"; done
  node $HERE/metrics.mjs $R $arm > $R/metrics-$arm.json 2> /dev/null || { log "no metrics for $arm"; failed=1 }
  grep -q '^exit=0 ' $R/agent-$arm.done 2>/dev/null || failed=1
done
for arm in $ARMS; do
  node -e 'const s = require(process.argv[1]).init; console.log((s?.mcpServers ?? []).join(", ") || "no MCP servers")' $R/metrics-$arm.json 2>/dev/null |
    while read -r line; do log "$arm MCP at start: $line"; done
done
log "done exit=$failed"
exit $failed
