#!/usr/bin/env bash

# cspell:words bootstatus simctl udid watchos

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

xcodebuild \
  -project "$apple_root/LumenApplePlayground.xcodeproj" \
  -scheme LumenWatchPlayground \
  -configuration Debug \
  -destination "platform=watchOS Simulator,id=$watch_device" \
  -derivedDataPath "${LUMEN_WATCH_TEST_DERIVED_DATA:-$apple_root/.build/watch-tests}" \
  CODE_SIGNING_ALLOWED=NO \
  test
