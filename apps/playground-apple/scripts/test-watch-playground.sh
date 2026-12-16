#!/usr/bin/env bash

# cspell:words bootstatus mktemp simctl udid watchos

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

run_watch_tests() {
  xcodebuild \
    -project "$apple_root/LumenApplePlayground.xcodeproj" \
    -scheme LumenWatchPlayground \
    -configuration Debug \
    -destination "platform=watchOS Simulator,id=$watch_device" \
    -derivedDataPath "${LUMEN_WATCH_TEST_DERIVED_DATA:-$apple_root/.build/watch-tests}" \
    "$@" \
    CODE_SIGNING_ALLOWED=NO \
    test 2>&1 | tee "$test_log"
}

# The first app launch on a freshly booted watch simulator can wait about five minutes for the
# system app to settle, longer than XCTest allows. Run one short gallery test first to absorb that
# wait. Its result is not used: the full run below repeats the same test.
echo "Warming up the watch simulator with one gallery test; the full run below decides the result."
run_watch_tests \
  -only-testing:LumenWatchPlaygroundUITests/WatchGalleryUITests/testThemeArgumentSelectsTheNamedAppearance ||
  true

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
