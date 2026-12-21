#!/usr/bin/env bash
# cspell:words avdmanager bootanim cmdline getprop keyevent keyguard libexec mktemp nodaemon stayon swiftshader
set -euo pipefail
if [[ $(uname -s) == Darwin ]]; then
  if [[ -z ${JAVA_HOME:-} ]]; then
    JAVA_HOME=$(/usr/libexec/java_home -v 21)
    export JAVA_HOME
  fi
  export ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
fi
export ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
if [[ ! -x "$ANDROID_HOME/platform-tools/adb" ]]; then
  echo "Set ANDROID_HOME to the Android SDK with platform-tools installed." >&2
  exit 1
fi

gradle="$PWD/packages/compose/gradlew"
if [[ ${1:-} == packages ]]; then
  "$gradle" -p packages/compose test lint apiCheck assembleDebugAndroidTest verifyMavenPublication
  "$gradle" -p apps/playground-android -PlumenComposeRepository=../../packages/compose/build/central-staging \
    assembleDebug :app:verifyLumenArtifactIsolation
  pnpm --filter @santi020k/lumen-figma-plugin run verify:native compose
  pnpm --filter @santi020k/lumen-figma-plugin run verify:native react-native
  pnpm run check:react-native-native-package:android
  exit 0
fi
[[ ${1:-} == device ]] || exit 2

# Keep Gradle and adb off any personal devices or unrelated emulators. The
# emulator and its clients use a dedicated adb server and a private AVD folder.
sdk="$ANDROID_HOME"
adb="$sdk/platform-tools/adb"
abi=x86_64
case "$(uname -m)" in arm64|aarch64) abi=arm64-v8a ;; esac
image="system-images;android-35;google_apis;$abi"
export ANDROID_ADB_SERVER_PORT=5047
export ADB_SERVER_SOCKET="tcp:localhost:$ANDROID_ADB_SERVER_PORT"
export ANDROID_SERIAL=emulator-5678
node -e '
  for (const port of [5047, 5678, 5679]) {
    const server = require("node:net").createServer()
    server.listen(port, "127.0.0.1", () => server.close())
  }
'
work=$(mktemp -d)
export ANDROID_AVD_HOME="$work"
cleanup() {
  if [[ -n ${emulator_pid:-} ]]; then
    kill "$emulator_pid" 2>/dev/null || true
    wait "$emulator_pid" 2>/dev/null || true
  fi
  if [[ -n ${adb_pid:-} ]]; then
    kill "$adb_pid" 2>/dev/null || true
    wait "$adb_pid" 2>/dev/null || true
  fi
  rm -rf "$work"
}
trap cleanup EXIT
echo no | "$sdk/cmdline-tools/latest/bin/avdmanager" create avd \
  --name lumen-ci --path "$work/lumen-ci.avd" --package "$image"
config="$work/lumen-ci.avd/config.ini"
sed -E '/^hw\.lcd\.(width|height|density) *=/d' "$config" > "$work/display.ini"
printf '\nhw.lcd.width=448\nhw.lcd.height=997\nhw.lcd.density=160\n' >> "$work/display.ini"
mv "$work/display.ini" "$config"

"$adb" --one-device "$ANDROID_SERIAL" nodaemon server > "$work/adb.log" 2>&1 &
adb_pid=$!
for _ in {1..30}; do
  if ! kill -0 "$adb_pid" 2>/dev/null; then cat "$work/adb.log" >&2; exit 1; fi
  if nc -z 127.0.0.1 "$ANDROID_ADB_SERVER_PORT"; then break; fi
  sleep 1
done
nc -z 127.0.0.1 "$ANDROID_ADB_SERVER_PORT"
"$sdk/emulator/emulator" -avd lumen-ci -port 5678 -no-window -no-audio -no-snapshot \
  -no-boot-anim -gpu swiftshader_indirect > "$work/emulator.log" 2>&1 &
emulator_pid=$!
for _ in {1..120}; do
  if ! kill -0 "$emulator_pid" 2>/dev/null; then break; fi
  if [[ $("$adb" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r') == 1 ]]; then break; fi
  sleep 2
done
if ! kill -0 "$emulator_pid" 2>/dev/null || [[ $("$adb" shell getprop sys.boot_completed | tr -d '\r') != 1 ]]; then
  tail -100 "$work/emulator.log" >&2
  exit 1
fi
"$adb" shell svc power stayon true
"$adb" shell settings put system screen_off_timeout 2147483647
"$adb" shell input keyevent 224
"$adb" shell wm dismiss-keyguard
"$gradle" --no-daemon -p packages/compose connectedDebugAndroidTest
"$gradle" --no-daemon -p apps/playground-android :app:assembleDebug :app:installDebug
apps/playground-android/scripts/capture-component-screenshots.sh apps/playground-android/build/screenshots
pnpm --filter @santi020k/lumen-docs exec node --experimental-strip-types \
  scripts/sync-native-component-captures.mjs --compare --platform=android --source=default --tolerance=0.12
