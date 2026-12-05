#!/bin/zsh
# Usage: run-replicate.sh <run>
# Prepares and runs the five tools-required approaches of one replicate side by side in $BENCH_ROOT/<run>,
# with Claude Sonnet 5.5 at medium effort unless BENCH_MODEL and BENCH_EFFORT say otherwise.
# $BENCH_ROOT/<run> needs base-fieldnote, base-ledger and tarballs, as in the comparison round's steps 1 and 2.
set -euo pipefail
HERE=${0:A:h}
export BENCH_DIR=${BENCH_ROOT:?Set BENCH_ROOT to the folder that holds the replicate folders}/${1:?Name the run, such as r1}
export BENCH_MODEL=${BENCH_MODEL:-claude-sonnet-5-5} BENCH_EFFORT=${BENCH_EFFORT:-medium}
: ${LUMEN_REPO:?Set LUMEN_REPO to the repository checkout that has Playwright installed}
: ${BENCH_VENDOR:?Set BENCH_VENDOR to the folder with the vendored skill repositories}
ARMS=(lumen-tools shadcn-tools mui-tools antd-tools mantine-tools)
for arm in $ARMS; do $HERE/prep-compare.sh $arm > $BENCH_DIR/prep-$arm.log 2>&1; done
pids=()
for arm in $ARMS; do
  $HERE/run-compare-arm.sh $arm > $BENCH_DIR/run-$arm.log 2>&1 &
  pids+=($!)
  # Staggered starts give each npx MCP server time to come up before the next session loads.
  sleep 20
done
failed=0
for pid in $pids; do wait $pid || failed=1; done
cat $BENCH_DIR/progress.log
exit $failed
