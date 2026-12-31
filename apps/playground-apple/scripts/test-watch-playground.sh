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

# Start the boot now so it overlaps the build; build-for-testing does not need a booted device.
# The tests wait for the boot to finish below.
xcrun simctl boot "$watch_device" 2>/dev/null || true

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

# Wait for the boot to finish, as the capture scripts do. A watch simulator that is still booting
# refuses to launch the UI test runner: "Busy (Application has termination assertions)".
xcrun simctl bootstatus "$watch_device" -b

# All test runs share one time budget, 40 minutes by default. A hung run must not reach the CI
# job's own limit: GitHub then cancels the job and keeps no log of what the tests did.
test_budget="${LUMEN_WATCH_TEST_SECONDS:-2400}"
if [[ ! "$test_budget" =~ ^[1-9][0-9]{0,8}$ ]]; then
  echo "LUMEN_WATCH_TEST_SECONDS must be a positive whole number of seconds." >&2
  exit 1
fi
test_deadline=$((SECONDS + test_budget))

# A runner restart uses only the time remaining after the first attempt.
run_watch_tests() {
  local limit=$((test_deadline - SECONDS))
  if ((limit <= 0)); then
    echo "The watch UI tests have no time left in their budget."
    return 1
  fi

  (xcodebuild "${xcodebuild_arguments[@]}" CODE_SIGNING_ALLOWED=NO test-without-building 2>&1 |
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

# The first app launch in each test session can time out while the simulator settles after the
# install. WatchAppLaunchTests runs first in the session and absorbs that launch, so a separate
# warm-up session would not help.
status=0
run_watch_tests || status=$?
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
run_watch_tests
