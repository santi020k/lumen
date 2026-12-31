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
case ${1:-} in
  # captures-light and captures-dark reproduce one CI capture lane; captures checks both appearances.
  device|instrumentation|captures|captures-light|captures-dark) ;;
  *) exit 2 ;;
esac

# Only the local push schedule may rely on a recorded device-test pass.
scheduled_hook() { [[ ${QUALITY_HOOK:-} == pre-push && ${LUMEN_SCHEDULED_CAPTURES:-} == 1 && -z ${GITHUB_ACTIONS:-} && -z ${CI_XCODE_CLOUD:-} ]]; }
proven=false
if [[ $1 == device && ${2:-} == --cached ]]; then
  status=0
  bash scripts/verify-phone-captures.sh android --cached || status=$?
  if [[ $status != 79 ]]; then exit "$status"; fi
  # A device-test hit: retake the screenshots live but keep the recorded instrumentation pass.
  if scheduled_hook; then proven=true; fi
fi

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
device_running() {
  kill -0 "$emulator_pid" 2>/dev/null && kill -0 "$adb_pid" 2>/dev/null
}
for _ in {1..120}; do
  if ! device_running; then break; fi
  if [[ $("$adb" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r') == 1 ]]; then break; fi
  sleep 2
done
if ! device_running || [[ $("$adb" shell getprop sys.boot_completed | tr -d '\r') != 1 ]]; then
  tail -n 100 "$work/adb.log" "$work/emulator.log" >&2
  exit 1
fi
"$adb" shell svc power stayon true
"$adb" shell settings put system screen_off_timeout 2147483647
"$adb" shell input keyevent 224
"$adb" shell wm dismiss-keyguard

if [[ $proven == true ]]; then
  echo "Instrumentation tests already passed for these inputs."
elif [[ $1 != captures* ]]; then
  # Gradle's test worker can contact the default adb server and report success with
  # zero tests. Run each test APK on the private emulator and require a JUnit result.
  "$gradle" --no-daemon -p packages/compose assembleDebugAndroidTest
  for sources in packages/compose/src/androidTest packages/compose/*/src/androidTest; do
    output="${sources%/src/androidTest}/build/outputs/apk/androidTest/debug"
    package_id=$(node -p "require('./' + process.argv[1]).applicationId" "$output/output-metadata.json")
    echo "Running $package_id on $ANDROID_SERIAL"
    "$adb" install -r -t "$output"/*.apk
    "$adb" shell am instrument -w "$package_id/androidx.test.runner.AndroidJUnitRunner" \
      | node scripts/check-android-instrumentation.mjs
  done
fi

if [[ $1 != instrumentation ]]; then
  "$gradle" --no-daemon -p apps/playground-android :app:assembleDebug :app:installDebug
  case $1 in
    captures-light) bash scripts/verify-phone-captures.sh android light ;;
    captures-dark) bash scripts/verify-phone-captures.sh android dark ;;
    *) bash scripts/verify-phone-captures.sh android ;;
  esac
fi
