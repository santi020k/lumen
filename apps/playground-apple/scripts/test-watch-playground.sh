#!/usr/bin/env bash

# cspell:words bootstatus mktemp pkill simctl udid watchos

set -euo pipefail

apple_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
watch_device="${LUMEN_WATCH_SIMULATOR_UDID:-}"

if [[ -z "$watch_device" ]]; then
  watch_device="$(xcrun simctl list devices available --json | node -e '
    const fs = require("node:fs");
    const devices = JSON.parse(fs.readFileSync(0, "utf8")).devices;
    const watch = Object.entries(devices)
      .filter(([runtime]) => runtime.includes("watchOS"))
      .flatMap(([, entries]) => entries)
      .find(device => device.isAvailable !== false);
    if (!watch) {
      console.error("Install a watchOS simulator runtime with xcodebuild -downloadPlatform watchOS, then retry.");
      process.exit(1);
    }
    process.stdout.write(watch.udid);
  ')"
fi

# Boot the simulator and wait for it to finish, as the capture scripts do. A watch simulator that is
# still booting refuses to launch the UI test runner: "Busy (Application has termination assertions)".
xcrun simctl boot "$watch_device" 2>/dev/null || true
xcrun simctl bootstatus "$watch_device" -b

test_log="$(mktemp -t lumen-watch-tests)"
trap 'rm -f "$test_log"' EXIT

xcodebuild_arguments=(
  -project "$apple_root/LumenApplePlayground.xcodeproj"
  -scheme LumenWatchPlayground
  -configuration Debug
  -destination "platform=watchOS Simulator,id=$watch_device"
  -derivedDataPath "${LUMEN_WATCH_TEST_DERIVED_DATA:-$apple_root/.build/watch-tests}"
)

xcodebuild "${xcodebuild_arguments[@]}" CODE_SIGNING_ALLOWED=NO build-for-testing

# All test runs share one time budget, 40 minutes by default. A hung run must not reach the CI
# job's own limit: GitHub then cancels the job and keeps no log of what the tests did.
test_deadline=$((SECONDS + ${LUMEN_WATCH_TEST_SECONDS:-2400}))

# Runs the built tests for at most the given seconds, or what is left of the budget. When time
# runs out, xcodebuild is stopped. The log keeps the result of every test that finished before.
run_watch_tests() {
  local limit=$1
  shift
  if ((test_deadline - SECONDS < limit)); then
    limit=$((test_deadline - SECONDS))
  fi
  if ((limit <= 0)); then
    echo "The watch UI tests have no time left in their budget."
    return 1
  fi

  (xcodebuild "${xcodebuild_arguments[@]}" "$@" CODE_SIGNING_ALLOWED=NO test-without-building 2>&1 |
    tee "$test_log") &
  local run=$! started=$SECONDS interrupted=0 status=0
  while kill -0 "$run" 2>/dev/null; do
    if ((interrupted == 0 && SECONDS - started >= limit)); then
      echo "The watch UI tests ran for $limit seconds; stopping xcodebuild."
      # Background jobs ignore SIGINT in a script, so stop xcodebuild with SIGTERM.
      pkill -TERM -P "$run" -x xcodebuild || true
      interrupted=1
    elif ((interrupted == 1 && SECONDS - started >= limit + 60)); then
      echo "xcodebuild is still running; killing it."
      pkill -KILL -P "$run" || true
      interrupted=2
    fi
    sleep 5
  done
  wait "$run" || status=$?
  if ((interrupted > 0 && status == 0)); then
    status=1
  fi
  return "$status"
}

# The first app launch on a freshly booted watch simulator can wait about five minutes for the
# system app to settle, longer than XCTest allows. Run one short gallery test first to absorb that
# wait. Its result is not used: the full run below repeats the same test.
echo "Warming up the watch simulator with one gallery test; the full run below decides the result."
run_watch_tests 600 \
  -only-testing:LumenWatchPlaygroundUITests/WatchGalleryUITests/testThemeArgumentSelectsTheNamedAppearance ||
  true

status=0
run_watch_tests 2400 || status=$?
if ((status == 0)); then
  exit 0
fi

# On hosted runners the UI test runner sometimes never connects to a booted watch simulator.
# xcodebuild then reports that it "crashed with signal term before establishing connection", and
# no test runs. Restart the simulator and run once more. A run in which any test started is never
# repeated, so a failing test still fails the check.
if ! grep -q "before establishing connection" "$test_log" || grep -q "Test Case '" "$test_log"; then
  exit "$status"
fi
echo "The watch UI test runner never connected; restarting the simulator and running the tests again."
xcrun simctl shutdown "$watch_device" 2>/dev/null || true
xcrun simctl boot "$watch_device"
xcrun simctl bootstatus "$watch_device" -b
run_watch_tests 2400
