#!/usr/bin/env bash

# cspell:words UICT bootstatus simctl udid UDID pathlib shutil startswith copyfile xctestrun

set -euo pipefail

playground_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
output_dir="${1:-${playground_dir}/Screenshots}"
derived_data="${playground_dir}/.build/screenshots"
bundle_id="com.santi020k.lumen.playground.apple"
appearance="${LUMEN_CAPTURE_APPEARANCE:-light}"
theme="${LUMEN_CAPTURE_THEME:-lumen}"
appearance_arguments=(--theme "$theme")
case "${LUMEN_CAPTURE_TEXT:-}" in
  standard) appearance_arguments+=(-UIPreferredContentSizeCategoryName UICTContentSizeCategoryL) ;;
  large) appearance_arguments+=(-UIPreferredContentSizeCategoryName UICTContentSizeCategoryAccessibilityL) ;;
esac
case "$appearance" in
  light) ;;
  dark) appearance_arguments+=(--dark) ;;
  *) echo "LUMEN_CAPTURE_APPEARANCE must be light or dark." >&2; exit 1 ;;
esac

components=()
while IFS= read -r component; do
  components+=("$component")
done < "${playground_dir}/scripts/component-capture-catalog.generated.txt"

if (( $# > 1 )); then
  components=("${@:2}")
fi

device_id="${LUMEN_SIMULATOR_UDID:-}"
if [[ -z "${device_id}" ]]; then
  device_id="$({ xcrun simctl list devices available --json \
    | /usr/bin/python3 -c 'import json,sys; data=json.load(sys.stdin); print(next(device["udid"] for runtime in data["devices"].values() for device in runtime if "iPhone" in device["name"]))'; })"
fi

mkdir -p "${output_dir}" "${derived_data}"
xcrun simctl boot "${device_id}" 2>/dev/null || true
if [[ "${CI:-}" != "true" && "${CI:-}" != "TRUE" && -z "${CI_XCODE_CLOUD:-}" ]]; then
  open -a Simulator
fi
xcrun simctl bootstatus "${device_id}" -b
original_appearance="$(xcrun simctl ui "${device_id}" appearance)"
trap 'xcrun simctl ui "${device_id}" appearance "$original_appearance"' EXIT
xcrun simctl ui "${device_id}" appearance "$appearance"

if [[ -n "${LUMEN_CAPTURE_APP:-}" && -n "${LUMEN_CAPTURE_PRODUCTS:-}" ]]; then
  echo "Choose LUMEN_CAPTURE_APP or LUMEN_CAPTURE_PRODUCTS, not both." >&2
  exit 1
fi
if [[ -n "${LUMEN_CAPTURE_APP:-}" ]]; then
  app_path="$LUMEN_CAPTURE_APP"
  if [[ ! -d "$app_path" ]]; then
    echo "LUMEN_CAPTURE_APP must point to an existing simulator app bundle." >&2
    exit 1
  fi
elif [[ -n "${LUMEN_CAPTURE_PRODUCTS:-}" ]]; then
  node "${playground_dir}/../../.github/scripts/apple-capture-products.mjs" verify "$LUMEN_CAPTURE_PRODUCTS"
  app_path="$LUMEN_CAPTURE_PRODUCTS/Debug-iphonesimulator/LumenApplePlayground.app"
else
  xcodebuild \
    -project "${playground_dir}/LumenApplePlayground.xcodeproj" \
    -scheme LumenApplePlayground \
    -destination "platform=iOS Simulator,id=${device_id}" \
    -derivedDataPath "${derived_data}" \
    CODE_SIGNING_ALLOWED=NO \
    build

  app_path="${derived_data}/Build/Products/Debug-iphonesimulator/LumenApplePlayground.app"
fi
xcrun simctl install "${device_id}" "${app_path}"
data_container="$(xcrun simctl get_app_container "${device_id}" "${bundle_id}" data)"
ready_file="${data_container}/tmp/lumen-component-capture-ready"

# Must match screenshotStalledStatus in capture-stable-frame.mjs.
screenshot_stalled_status=75
# Hosted runners can stall the screenshot service again for a later component after a reboot.
# Each component gets at most one reboot, and the whole run at most this many.
max_stall_reboots=3
stall_reboots=0

# Called only as a plain command so that `set -e` still applies inside it.
launch_component() {
  # A single simctl invocation replaces the previous process. XCTest still needs its own stop.
  rm -f "$ready_file"
  xcrun simctl launch --terminate-running-process "${device_id}" "${bundle_id}" --component "$1" "${appearance_arguments[@]}" --capture-ready
  local ready=false attempt
  for (( attempt=0; attempt<240; attempt++ )); do
    if [[ -s "$ready_file" ]]; then ready=true; break; fi
    sleep 0.25
  done
  if [[ "$ready" != true ]]; then
    echo "The component view did not become ready for capture: $1" >&2
    exit 1
  fi
}

for component in "${components[@]}"; do
  # The interaction test below supplies the only approved viewport for these examples.
  if [[ "$theme" == lumen ]]; then
    case "$component" in
      Tour|"Kanban board"|"Kanban column") continue ;;
    esac
  fi
  slug="$(printf '%s' "${component}" | tr '[:upper:] ' '[:lower:]-')"
  launch_component "$component"
  if [[ -n "${LUMEN_CAPTURE_SETTLE_SECONDS:-}" ]]; then
    sleep "$LUMEN_CAPTURE_SETTLE_SECONDS"
    xcrun simctl io "${device_id}" screenshot "${output_dir}/${slug}.png"
    continue
  fi
  capture_status=0
  node "$playground_dir/../docs/scripts/capture-stable-frame.mjs" "$device_id" "$output_dir/$slug.png" \
    || capture_status=$?
  # A persistently stalled screenshot service recovers only after a reboot. Restrict that to
  # the disposable simulator a GitHub Actions capture job created. A component that stalls
  # again after its own reboot fails, as does a stall once the run's reboot budget is spent.
  if (( capture_status == screenshot_stalled_status && stall_reboots < max_stall_reboots )) \
    && [[ "${GITHUB_ACTIONS:-}" == true \
      && -n "${LUMEN_SIMULATOR_UDID:-}" && -n "${LUMEN_CAPTURE_PRODUCTS:-}" ]]; then
    stall_reboots=$(( stall_reboots + 1 ))
    echo "Rebooting simulator ${device_id} after a stalled screenshot of ${component}" \
      "(${stall_reboots} of ${max_stall_reboots})" >&2
    xcrun simctl shutdown "${device_id}"
    xcrun simctl boot "${device_id}"
    xcrun simctl bootstatus "${device_id}" -b
    xcrun simctl ui "${device_id}" appearance "$appearance"
    launch_component "$component"
    capture_status=0
    node "$playground_dir/../docs/scripts/capture-stable-frame.mjs" "$device_id" "$output_dir/$slug.png" \
      || capture_status=$?
  fi
  if (( capture_status != 0 )); then exit "$capture_status"; fi
done

interaction_restarted=false

# Runs one shared-products interaction test and keeps its output for the startup check.
# pipefail, set above, keeps the xcodebuild status through tee.
run_interaction_test() {
  xcodebuild -xctestrun "$1" \
    -destination "platform=iOS Simulator,id=${device_id}" \
    -resultBundlePath "${interaction_dir}/tour.xcresult" \
    -parallel-testing-enabled NO \
    "-only-testing:LumenApplePlaygroundUITests/CatalogParityInteractionTests/$2" \
    test-without-building 2>&1 | tee "$3"
}

for interaction in "Tour" "Kanban board" "Kanban column"; do
  # XCTest variants reproduce the same interactive viewport in each appearance.
  # Named themes retain their explicitly requested launch state.
  if [[ "$theme" != lumen ]]; then continue; fi
  if [[ " ${components[*]} " != *" ${interaction} "* ]]; then continue; fi
  # These documentation baselines include the native XCTest scroll/interaction state.
  # Reproduce it instead of comparing the default launch viewport.
  if [[ "$interaction" == "Tour" ]]; then
    test_component="Tour"
    interaction_slug="tour"
  elif [[ "$interaction" == "Kanban board" ]]; then
    test_component="KanbanBoard"
    interaction_slug="kanban-board"
  else
    test_component="KanbanColumn"
    interaction_slug="kanban-column"
  fi
  appearance_infix=""
  if [[ "$appearance" == dark ]]; then appearance_infix="Dark"; fi
  test_method="test${test_component}${appearance_infix}CaptureMatchesDocumentation"
  attachment_prefix="${interaction_slug}-${appearance}-ready_"
  interaction_dir="$(mktemp -d "${derived_data}/${interaction_slug}-capture.XXXXXX")"
  # XCTest fails when it cannot end an app instance that simctl launched earlier,
  # so stop it here before the runner takes over.
  xcrun simctl terminate "${device_id}" "${bundle_id}" 2>/dev/null || true
  if [[ -n "${LUMEN_CAPTURE_PRODUCTS:-}" ]]; then
    test_run=("$LUMEN_CAPTURE_PRODUCTS"/*.xctestrun)
    interaction_log="${interaction_dir}/test.log"
    interaction_status=0
    run_interaction_test "${test_run[0]}" "$test_method" "$interaction_log" || interaction_status=$?
    # A runner that never started a test gets one simulator restart, like a stalled screenshot.
    # Any started test, assertion or crash keeps its failure.
    if (( interaction_status != 0 )) \
      && [[ "$interaction_restarted" != true && "${GITHUB_ACTIONS:-}" == true && -n "${LUMEN_SIMULATOR_UDID:-}" ]] \
      && ! grep -Fq "Test Case '" "$interaction_log" \
      && grep -Eq "Timed out while launching application via Xcode\.|before establishing connection" "$interaction_log"; then
      interaction_restarted=true
      echo "The ${interaction} capture test never started; restarting simulator ${device_id} once" >&2
      rm -rf "${interaction_dir}/tour.xcresult"
      xcrun simctl shutdown "${device_id}" 2>/dev/null || true
      xcrun simctl boot "${device_id}"
      xcrun simctl bootstatus "${device_id}" -b
      xcrun simctl ui "${device_id}" appearance "$appearance"
      interaction_status=0
      run_interaction_test "${test_run[0]}" "$test_method" "$interaction_log" || interaction_status=$?
    fi
    if (( interaction_status != 0 )); then exit "$interaction_status"; fi
  else
    xcodebuild \
      -project "${playground_dir}/LumenApplePlayground.xcodeproj" \
      -scheme LumenApplePlaygroundPerformance \
      -configuration Debug \
      -destination "platform=iOS Simulator,id=${device_id}" \
      -derivedDataPath "${derived_data}" \
      -resultBundlePath "${interaction_dir}/tour.xcresult" \
      -parallel-testing-enabled NO \
      "-only-testing:LumenApplePlaygroundUITests/CatalogParityInteractionTests/${test_method}" \
      CODE_SIGNING_ALLOWED=NO \
      test
  fi
  xcrun xcresulttool export attachments \
    --path "${interaction_dir}/tour.xcresult" \
    --output-path "${interaction_dir}/attachments"
  /usr/bin/python3 - "${interaction_dir}/attachments" "${output_dir}/${interaction_slug}.png" "$attachment_prefix" <<'PY'
import json
import shutil
import sys
from pathlib import Path

root = Path(sys.argv[1]).resolve()
manifest = json.loads((root / "manifest.json").read_text())
matches = [
    attachment
    for test in manifest
    for attachment in test["attachments"]
    if attachment["suggestedHumanReadableName"].startswith(sys.argv[3])
]
if len(matches) != 1:
    raise SystemExit("Expected exactly one verified native interaction screenshot")
source = (root / matches[0]["exportedFileName"]).resolve()
if source.parent != root or source.suffix != ".png" or not source.is_file():
    raise SystemExit("Invalid exported native interaction screenshot")
shutil.copyfile(source, sys.argv[2])
PY
  rm -rf "$interaction_dir"
done

printf 'Captured %s component screenshots in %s\n' "${#components[@]}" "${output_dir}"
