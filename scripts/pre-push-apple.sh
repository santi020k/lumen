#!/usr/bin/env bash
# cspell:words ARCHS simctl bootstatus xctestrun udid watchos
set -euo pipefail

if [[ ${1:-} == capture-group ]]; then
  if [[ $# != 2 || ! ${2:-} =~ ^[0-3]$ ]]; then
    echo "Expected a full-catalog Apple capture group from 0 to 3." >&2
    exit 2
  fi
  if [[ $(uname -s) != Darwin ]]; then
    echo "Reproducing an Apple capture group requires macOS." >&2
    exit 1
  fi
fi

if [[ $(uname -s) != Darwin ]]; then
  echo "Apple and Darwin screenshot checks require macOS and remain required in CI."
  exit 0
fi

# Use the newest installed stable Xcode, as CI does, or a developer's explicit stable
# DEVELOPER_DIR. Betas are rejected. Never switch Xcode globally or change the
# toolchain accepted for signed releases.
DEVELOPER_DIR=$(node scripts/apple-toolchain.mjs developer-dir)
export DEVELOPER_DIR

export LUMEN_NATIVE_SETUP_READY=1 LUMEN_PLAYWRIGHT_READY=1 CI=true
gate=apps/playground-apple/ci_scripts/run-native-checks.sh

# Create disposable devices. Do not reinstall the playground on a developer's
# existing device or leave the watch automation running on it.
device=
delete_device() {
  if [[ -n "$device" ]]; then
    xcrun simctl delete "$device"
    device=
  fi
}
trap delete_device EXIT

create_device() {
  delete_device
  # The simulator runtime may trail the installed SDK.
  local runtime
  runtime=$(node scripts/apple-toolchain.mjs runtime "$2")
  device=$(xcrun simctl create "Lumen pre-push $$" "com.apple.CoreSimulator.SimDeviceType.$1" "$runtime")
  test -n "$device"
}

# Only the local push schedule may rely on a recorded device-test pass.
scheduled_hook() { [[ ${QUALITY_HOOK:-} == pre-push && ${LUMEN_SCHEDULED_CAPTURES:-} == 1 && -z ${GITHUB_ACTIONS:-} && -z ${CI_XCODE_CLOUD:-} ]]; }

open_components() {
  xcrun simctl bootstatus "$device" -b
  xcodebuild -xctestrun "$LUMEN_CAPTURE_PRODUCTS"/*.xctestrun \
    -destination "platform=iOS Simulator,id=$device" -parallel-testing-enabled NO \
    -only-testing:LumenApplePlaygroundUITests/AdvancedInputTests/testOpenComponentsFromHome \
    test-without-building
}

case "${1:-}" in
  swift-package)
    apps/playground-apple/scripts/check-app-store-toolchain.sh
    "$gate" swift-package
    ;;
  visual)
    # The pinned checkout must match CI even after a local snapshot update.
    node scripts/visual-baselines.mjs fetch visual framework-visual
    if [[ -n "$(git -C .visual-baselines status --porcelain)" ]]; then
      echo "Review and publish local baseline changes before pushing Lumen." >&2
      exit 1
    fi
    unset LUMEN_SHARED_DOCS_OUT_DIR
    if directory=$(node scripts/shared-docs-build.mjs dir); then
      export LUMEN_SHARED_DOCS_OUT_DIR="$directory"
    fi
    examples="$(node scripts/local-capture-scope.mjs visual)"
    LUMEN_VISUAL_EXAMPLES="$examples" "$gate" visual
    "$gate" framework-visual
    ;;
  consumers)
    pnpm --filter @santi020k/lumen-figma-plugin run verify:native apple
    "$gate" react-native
    ;;
  watch)
    create_device Apple-Watch-Series-12-46mm watchOS
    LUMEN_WATCH_SIMULATOR_UDID="$device" "$gate" watch
    ;;
  captures|capture-group)
    proven=false
    if [[ $1 == captures && ${2:-} == --cached ]]; then
      status=0
      bash scripts/verify-phone-captures.sh apple --cached || status=$?
      if [[ $status != 79 ]]; then exit "$status"; fi
      # A scheduled local push reached here on a device-test hit: retake the screenshots
      # live, but keep the navigation and iPad passes recorded for these inputs.
      if scheduled_hook; then proven=true; fi
    fi
    derived="$PWD/apps/playground-apple/.build/pre-push"
    xcodebuild -project apps/playground-apple/LumenApplePlayground.xcodeproj \
      -scheme LumenApplePlaygroundPerformance -configuration Debug \
      -destination 'generic/platform=iOS Simulator' -derivedDataPath "$derived" \
      ARCHS="$(uname -m)" ONLY_ACTIVE_ARCH=YES CODE_SIGNING_ALLOWED=NO build-for-testing
    export LUMEN_CAPTURE_PRODUCTS="$derived/Build/Products"
    node .github/scripts/apple-capture-products.mjs record "$LUMEN_CAPTURE_PRODUCTS"
    create_device iPhone-18-Pro-Max iOS
    if [[ $1 == captures ]]; then
      LUMEN_SIMULATOR_UDID="$device" "$gate" captures
    else
      # Local diagnosis only. The push hook always runs the complete catalog.
      LUMEN_SIMULATOR_UDID="$device" bash scripts/verify-phone-captures.sh apple "$2"
    fi
    if [[ $proven == true ]]; then
      echo "Navigation and iPad checks already passed for these inputs."
    else
      if [[ $1 == captures || $2 == 0 ]]; then open_components; fi
      if [[ $1 == captures || $2 == 1 ]]; then
        create_device iPad-Air-11-inch-M4 iOS
        open_components
      fi
    fi
    ;;
  *) echo "Unknown Apple pre-push check: ${1:-}" >&2; exit 2 ;;
esac
