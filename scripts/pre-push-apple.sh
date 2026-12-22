#!/usr/bin/env bash
# cspell:words ARCHS simctl bootstatus xctestrun udid watchos
set -euo pipefail

if [[ $(uname -s) != Darwin ]]; then
  echo "Apple and Darwin screenshot checks require macOS and remain required in CI."
  exit 0
fi

# Prefer the CI version, respecting a developer's explicit selection. Never
# switch Xcode globally or change the toolchain accepted for signed releases.
if [[ -z ${DEVELOPER_DIR:-} ]]; then
  if [[ -d /Applications/Xcode_27.2.app ]]; then
    export DEVELOPER_DIR=/Applications/Xcode_27.2.app/Contents/Developer
  elif [[ $(xcode-select -p) == /Library/Developer/CommandLineTools ]]; then
    export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
  fi
fi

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
  device=$(xcrun simctl create "Lumen pre-push $$" "com.apple.CoreSimulator.SimDeviceType.$1" \
    "com.apple.CoreSimulator.SimRuntime.$2-27-2")
  test -n "$device"
}

open_components() {
  xcrun simctl bootstatus "$device" -b
  xcodebuild -xctestrun "$LUMEN_CAPTURE_PRODUCTS"/*.xctestrun \
    -destination "platform=iOS Simulator,id=$device" -parallel-testing-enabled NO \
    -only-testing:LumenApplePlaygroundUITests/AdvancedInputTests/testOpenComponentsFromHome \
    test-without-building
}

case "${1:-}" in
  swift-package)
    selected=$(xcodebuild -version)
    echo "$selected"
    if [[ $selected == "Xcode 27.2"$'\n'* ]]; then
      apps/playground-apple/scripts/check-app-store-toolchain.sh
    else
      echo "Apple CI uses Xcode 27.2. Local simulator checks cannot certify this release toolchain." >&2
    fi
    "$gate" swift-package
    ;;
  visual)
    # The pinned checkout must match CI even after a local snapshot update.
    node scripts/visual-baselines.mjs fetch visual framework-visual
    if [[ -n "$(git -C .visual-baselines status --porcelain)" ]]; then
      echo "Review and publish local baseline changes before pushing Lumen." >&2
      exit 1
    fi
    "$gate" visual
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
  captures)
    derived="$PWD/apps/playground-apple/.build/pre-push"
    xcodebuild -project apps/playground-apple/LumenApplePlayground.xcodeproj \
      -scheme LumenApplePlaygroundPerformance -configuration Debug \
      -destination 'generic/platform=iOS Simulator' -derivedDataPath "$derived" \
      ARCHS="$(uname -m)" ONLY_ACTIVE_ARCH=YES CODE_SIGNING_ALLOWED=NO build-for-testing
    export LUMEN_CAPTURE_PRODUCTS="$derived/Build/Products"
    node .github/scripts/apple-capture-products.mjs record "$LUMEN_CAPTURE_PRODUCTS"
    create_device iPad-Air-11-inch-M4 iOS
    open_components
    create_device iPhone-18-Pro-Max iOS
    open_components
    LUMEN_SIMULATOR_UDID="$device" "$gate" captures
    ;;
  *) echo "Unknown Apple pre-push check: ${1:-}" >&2; exit 2 ;;
esac
