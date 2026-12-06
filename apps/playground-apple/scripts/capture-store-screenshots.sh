#!/usr/bin/env bash

# cspell:words bootstatus loglevel simctl udid UDID

set -euo pipefail

playground_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
output_dir="${1:-${playground_dir}/Store/Screenshots}"
derived_data="${playground_dir}/.build/store-screenshots"
bundle_id="com.santi020k.lumen.playground.apple"
capture_dir="$(mktemp -d "${TMPDIR:-/tmp}/lumen-apple-store-screenshots.XXXXXX")"
started_device_ids=()
status_bar_device_ids=()

destinations=(home examples components components settings examples)
appearances=(light light light dark light dark)

# Default simulators in order of preference. The newest iOS runtime that has the device wins;
# LUMEN_IPHONE_STORE_UDID and LUMEN_IPAD_STORE_UDID select a specific simulator instead.
iphone_device_names=("iPhone 18 Pro Max" "iPhone 17 Pro Max")
ipad_device_names=("iPad Pro 13-inch (M5)")

# The app declares an empty UILaunchScreen, so a frame taken before SwiftUI draws is a blank system
# background with only the status bar. After the alpha strip such frames measured 35 KB on the
# iPad Pro 13-inch (M5); the smallest rendered store frame measured 275 KB.
minimum_frame_bytes=100000
frame_attempts=30

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ffmpeg is required to export opaque store PNGs." >&2
  exit 1
fi

strip_alpha() {
  local path="$1"
  local opaque_path="${path%.png}.opaque.png"
  ffmpeg -loglevel error -y -i "${path}" -frames:v 1 -pix_fmt rgb24 "${opaque_path}"
  mv "${opaque_path}" "${path}"
}

cleanup() {
  local device_id
  for device_id in ${status_bar_device_ids[@]+"${status_bar_device_ids[@]}"}; do
    xcrun simctl status_bar "${device_id}" clear 2>/dev/null || true
  done
  for device_id in ${started_device_ids[@]+"${started_device_ids[@]}"}; do
    xcrun simctl shutdown "${device_id}" 2>/dev/null || true
  done
  rm -rf "${capture_dir}"
}
trap cleanup EXIT

device_is_booted() {
  local device_id="$1"
  xcrun simctl list devices --json | /usr/bin/python3 -c \
    'import json,sys; data=json.load(sys.stdin); target=sys.argv[1]; print("true" if any(device["udid"] == target and device["state"] == "Booted" for devices in data["devices"].values() for device in devices) else "false")' \
    "${device_id}"
}

# Looks up available simulators on every installed iOS runtime.
#   simulator_lookup id NAME...  prints the UDID of the first NAME found, on its newest runtime.
#   simulator_lookup label UDID  prints the device name and runtime, such as "iPad Pro (iOS 27.0)".
# Exits with status 1 when nothing matches.
simulator_lookup() {
  xcrun simctl list devices available --json | /usr/bin/python3 -c '
import json, re, sys

mode, targets = sys.argv[1], sys.argv[2:]
devices = []
for runtime, entries in json.load(sys.stdin)["devices"].items():
    match = re.search(r"\.iOS-([0-9]+)-([0-9]+)", runtime)
    if match:
        version = (int(match.group(1)), int(match.group(2)))
        devices += [(version, device["name"], device["udid"]) for device in entries]

if mode == "id":
    for name in targets:
        matches = [device for device in devices if device[1] == name]
        if matches:
            print(max(matches)[2])
            sys.exit(0)
else:
    for version, name, udid in devices:
        if udid == targets[0]:
            print("%s (iOS %d.%d)" % (name, version[0], version[1]))
            sys.exit(0)
sys.exit(1)
' "$@"
}

resolve_device_id() {
  local udid_variable="$1"
  shift
  local device_id="${!udid_variable:-}"
  if [[ -z "${device_id}" ]] && ! device_id="$(simulator_lookup id "$@")"; then
    printf 'No available iOS simulator is named %s. Set %s to a simulator UDID.\n' \
      "$(printf '"%s" or ' "$@" | sed 's/ or $//')" "${udid_variable}" >&2
    return 1
  fi
  if ! simulator_lookup label "${device_id}" >/dev/null; then
    printf '%s=%s is not an available iOS simulator.\n' "${udid_variable}" "${device_id}" >&2
    return 1
  fi
  printf '%s\n' "${device_id}"
}

# Accepts a frame only when two consecutive captures match, the opaque frame is large enough to
# rule out the blank launch screen, and the app process is still running, so a crash cannot leave
# the Home Screen in the store set. Mirrors the stable-frame wait in the Android capture script.
capture_rendered_frame() {
  local device_id="$1"
  local app_pid="$2"
  local screenshot_path="$3"
  local name="${screenshot_path##*/}"
  local raw_path="${screenshot_path%.png}.raw.png"
  local previous_path="${screenshot_path%.png}.previous.png"
  local frame_bytes=0
  local attempt
  for ((attempt = 1; attempt <= frame_attempts; attempt++)); do
    sleep 1
    if ! xcrun simctl io "${device_id}" screenshot "${raw_path}" >/dev/null; then
      continue
    fi
    if cmp -s "${previous_path}" "${raw_path}"; then
      cp "${raw_path}" "${screenshot_path}"
      strip_alpha "${screenshot_path}"
      frame_bytes="$(($(wc -c <"${screenshot_path}")))"
      if ((frame_bytes >= minimum_frame_bytes)); then
        rm -f "${raw_path}" "${previous_path}"
        # Simulator apps are host processes, so the PID from simctl launch identifies this launch.
        if ! kill -0 "${app_pid}" 2>/dev/null; then
          printf '%s stopped before %s was captured, so the frame may show the Home Screen. Check the app for a crash, then retry.\n' \
            "${bundle_id}" "${name}" >&2
          return 1
        fi
        return 0
      fi
    fi
    mv "${raw_path}" "${previous_path}"
  done
  rm -f "${raw_path}" "${previous_path}" "${screenshot_path}"
  if ((frame_bytes > 0)); then
    printf 'Rejected a blank launch frame for %s: the last stable frame was %d bytes, under the %d-byte minimum after %d attempts. Retry on a less loaded machine.\n' \
      "${name}" "${frame_bytes}" "${minimum_frame_bytes}" "${frame_attempts}" >&2
  else
    printf 'No stable frame for %s after %d attempts. Retry on a less loaded machine.\n' \
      "${name}" "${frame_attempts}" >&2
  fi
  return 1
}

capture_device() {
  local prefix="$1"
  local device_id="$2"
  local device_label
  device_label="$(simulator_lookup label "${device_id}")"
  printf 'Capturing %s store screenshots on %s, %s.\n' "${prefix}" "${device_label}" "${device_id}"

  if [[ "$(device_is_booted "${device_id}")" == "false" ]]; then
    xcrun simctl boot "${device_id}"
    started_device_ids+=("${device_id}")
  fi
  xcrun simctl bootstatus "${device_id}" -b

  xcodebuild \
    -project "${playground_dir}/LumenApplePlayground.xcodeproj" \
    -scheme LumenApplePlayground \
    -destination "platform=iOS Simulator,id=${device_id}" \
    -derivedDataPath "${derived_data}" \
    CODE_SIGNING_ALLOWED=NO \
    build

  local app_path="${derived_data}/Build/Products/Debug-iphonesimulator/LumenApplePlayground.app"
  xcrun simctl install "${device_id}" "${app_path}"
  status_bar_device_ids+=("${device_id}")

  for index in "${!destinations[@]}"; do
    local destination="${destinations[$index]}"
    local appearance="${appearances[$index]}"
    local sequence
    sequence="$(printf '%02d' "$((index + 1))")"
    local arguments=(--destination "${destination}")

    if [[ "${appearance}" == "dark" ]]; then
      arguments+=(--dark)
    fi

    xcrun simctl terminate "${device_id}" "${bundle_id}" 2>/dev/null || true
    xcrun simctl ui "${device_id}" appearance "${appearance}"
    xcrun simctl status_bar "${device_id}" override \
      --time 9:41 --batteryState charged --batteryLevel 100 \
      --wifiBars 3 --cellularBars 4
    local launch_output
    launch_output="$(xcrun simctl launch "${device_id}" "${bundle_id}" "${arguments[@]}")"
    local app_pid="${launch_output##*: }"
    if [[ ! "${app_pid}" =~ ^[0-9]+$ ]]; then
      printf 'simctl launch did not report a process ID for %s: %s\n' "${bundle_id}" "${launch_output}" >&2
      exit 1
    fi
    capture_rendered_frame "${device_id}" "${app_pid}" \
      "${capture_dir}/${prefix}-${sequence}-${destination}-${appearance}.png"
  done

  xcrun simctl status_bar "${device_id}" clear
  printf 'Captured six %s store screenshots from %s.\n' "${prefix}" "${device_label}"
}

iphone_id="$(resolve_device_id LUMEN_IPHONE_STORE_UDID "${iphone_device_names[@]}")"
ipad_id="$(resolve_device_id LUMEN_IPAD_STORE_UDID "${ipad_device_names[@]}")"

capture_device iphone "${iphone_id}"
capture_device ipad "${ipad_id}"

mkdir -p "${output_dir}"
rm -f "${output_dir}"/iphone-*.png "${output_dir}"/ipad-*.png
for screenshot_path in "${capture_dir}"/*.png; do
  mv "${screenshot_path}" "${output_dir}/"
done

printf 'Captured App Store screenshots in %s.\n' "${output_dir}"
