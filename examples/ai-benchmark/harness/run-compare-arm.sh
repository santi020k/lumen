#!/bin/zsh
# Usage: run-compare-arm.sh <arm> [phases]
# Runs an arm's sessions in order and verifies each app: build, then grow and ledger side by side,
# because both start from the finished build. Pass "grow ledger" to resume after a build.
B=${BENCH_DIR:?Set BENCH_DIR to the benchmark working directory}
ARM=$1; PHASES=${2:-build grow ledger}; HERE=${0:A:h}
export LUMEN_REPO=${LUMEN_REPO:?Set LUMEN_REPO to the repository checkout that has Playwright installed}
# Keep the machine's Git identity out of the sessions; commits still get a neutral author.
export GIT_CONFIG_GLOBAL=/dev/null GIT_AUTHOR_NAME=bench GIT_AUTHOR_EMAIL=bench@example.invalid
export GIT_COMMITTER_NAME=bench GIT_COMMITTER_EMAIL=bench@example.invalid
log() { print -r -- "$(date +%H:%M:%S) $ARM $*" >> $B/progress.log }
# A session that exits non-zero, a crashed verify or a failed prep fails the arm; failed checks don't.
session() {
  $HERE/run-compare.sh $ARM $1 || return 1
  log "$1 $(cat $B/agent-$ARM-$1.done)"
  grep -q '^exit=0 ' $B/agent-$ARM-$1.done
}
verify() {
  local phase=$1 dir=$2 code
  if [ $phase = ledger ]; then node $HERE/verify-ledger.mjs $dir $B/verify-$ARM-$phase > $B/verify-$ARM-$phase.log 2>&1
  elif [ $phase = grow ]; then VERIFY_VIEWS=Dashboard,Projects,Settings,Team node $HERE/verify.mjs $dir $B/verify-$ARM-$phase > $B/verify-$ARM-$phase.log 2>&1
  else node $HERE/verify.mjs $dir $B/verify-$ARM-$phase > $B/verify-$ARM-$phase.log 2>&1; fi
  code=$?
  log "verified $phase: $(node -e 'const r=require(process.argv[1]);console.log(r.build, r.summary.checksPassed+"/"+r.summary.checksTotal, "axe", r.summary.axeViolationNodes)' $B/verify-$ARM-$phase/verify.json 2>/dev/null)"
  return $code
}
rc=0
if [[ " $PHASES " == *" build "* ]]; then
  log 'build started'; session build || rc=1
  verify build $B/$ARM/fieldnote || rc=1
  $HERE/prep-compare.sh $ARM grow || rc=1
fi
pids=()
for phase in grow ledger; do
  [[ " $PHASES " == *" $phase "* ]] || continue
  ( log "$phase started"; ok=0; session $phase || ok=1; verify $phase $B/$ARM/$phase || ok=1; exit $ok ) &
  pids+=($!)
done
for pid in $pids; do wait $pid || rc=1; done
log "done exit=$rc"
exit $rc
