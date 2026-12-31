#!/usr/bin/env bash

# cspell:words keyevent keyguard screencap

set -euo pipefail

sdk_root="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-$HOME/Library/Android/sdk}}"
adb="$sdk_root/platform-tools/adb"
output_directory="${1:-build/screenshots}"
capture_dark="${LUMEN_CAPTURE_DARK:-false}"
capture_theme="${LUMEN_CAPTURE_THEME:-Lumen}"
capture_settle="${LUMEN_CAPTURE_SETTLE_SECONDS:-1}"
if [[ "$capture_dark" != true && "$capture_dark" != false ]]; then
    echo "LUMEN_CAPTURE_DARK must be true or false." >&2
    exit 1
fi

phone_activity="com.santi020k.lumen.playground.compose/.MainActivity"
wear_activity="com.santi020k.lumen.playground.wear/.WearMainActivity"

if [[ ! -x "$adb" ]]; then
    echo "Android Debug Bridge was not found at $adb." >&2
    exit 1
fi

if [[ -z "$($adb devices | sed -n '2p')" ]]; then
    echo "No booted Android emulator or connected device was found." >&2
    exit 1
fi

mkdir -p "$output_directory/phone" "$output_directory/wear"

# Capture settled component states rather than a device-dependent transition frame.
# Preserve the developer's animation settings when this also runs outside CI.
animation_keys=(window_animation_scale transition_animation_scale animator_duration_scale)
animation_values=()
for key in "${animation_keys[@]}"; do
    animation_values+=("$($adb shell settings get global "$key" | tr -d '\r')")
done
restore_capture_animation_settings() {
    local status=$?
    local restore_failed=false
    trap - EXIT
    for index in "${!animation_keys[@]}"; do
        if [[ "${animation_values[$index]}" == null ]]; then
            if ! $adb shell settings delete global "${animation_keys[$index]}" >/dev/null; then
                restore_failed=true
            fi
        elif ! $adb shell settings put global "${animation_keys[$index]}" "${animation_values[$index]}"; then
            restore_failed=true
        fi
    done
    if [[ "$restore_failed" == true ]]; then
        echo 'Could not restore Android capture animation settings.' >&2
        if [[ "$status" == 0 ]]; then status=1; fi
    fi
    exit "$status"
}
trap restore_capture_animation_settings EXIT
for key in "${animation_keys[@]}"; do
    $adb shell settings put global "$key" 0
done

if $adb shell pm list features | grep -q 'android.hardware.type.watch'; then
    wear_components=("Theme" "Action button" "Progress ring" "Status" "Metric" "List row" "Action row" "Toggle" "Value stepper")
    $adb shell input keyevent 224
    $adb shell wm dismiss-keyguard

    for component in "${wear_components[@]}"; do
        filename="$(printf '%s' "$component" | tr '[:upper:] ' '[:lower:]-')"
        $adb shell am force-stop com.santi020k.lumen.playground.wear
        $adb shell am start -W -n "$wear_activity" --es component "\"$component\"" --ez darkTheme "$capture_dark" --es theme "$capture_theme" >/dev/null
        $adb shell input keyevent 224
        sleep "$capture_settle"
        $adb exec-out screencap -p > "$output_directory/wear/$filename.png"
    done

    echo "Captured Lumen Wear component screenshots in $output_directory/wear."
    exit 0
fi

phone_package="${phone_activity%%/*}"

# An overloaded emulator can leave a not-responding dialog over the phone catalog,
# or briefly show the launcher instead of the relaunched playground.
# Read the complete visible-window dump once; only Window headers count, because
# auxiliary text can refer to old dialogs. Headers are listed top to bottom, so the
# first package/activity title is the foreground app.
# Returns 1 for a failure that must not be retried and 2 when the playground is not
# in front, with the foreground title in capture_foreground.
capture_foreground=''
inspect_capture_window() {
    local window_dump line title
    local window_header='^[[:space:]]*Window #[0-9]+ Window\{([^}]*)\}:[[:space:]]*$'
    local activity_title='^[A-Za-z0-9_.]+/[A-Za-z0-9_.$]+$'
    capture_foreground=''
    if ! window_dump="$("$adb" shell dumpsys window visible)"; then
        echo "Could not inspect Android windows before capturing $1; check the device connection and retry." >&2
        return 1
    fi
    while IFS= read -r line; do
        [[ "$line" =~ $window_header ]] || continue
        if [[ "${BASH_REMATCH[1]}" == *"Application Not Responding"* ]]; then
            echo "A visible not-responding dialog covers $1. Choose Wait on the emulator, let it recover, then retry the capture." >&2
            return 1
        fi
        # Window{<hash> u<user> <title>}
        title="${BASH_REMATCH[1]#* }"
        title="${title#* }"
        if [[ -z "$capture_foreground" && "$title" =~ $activity_title ]]; then
            capture_foreground="$title"
        fi
    done <<< "$window_dump"
    if [[ "$capture_foreground" != "$phone_package/"* ]]; then
        return 2
    fi
    return 0
}

launch_phone_component() {
    # Long catalog runs can outlive the emulator's display timeout. Keep each
    # capture deterministic even when an earlier accessibility suite left the
    # device locked or the screen turned off.
    $adb shell input keyevent 224
    $adb shell wm dismiss-keyguard
    sleep 0.5
    $adb shell am force-stop "$phone_package"
    # CLEAR_TASK | NEW_TASK prevents a previous capture's saved scroll position
    # from being restored when the component activity restarts.
    $adb shell am start -W -f 0x10008000 -n "$phone_activity" --es component "\"$1\"" --ez darkTheme "$capture_dark" --es theme "$capture_theme" --es captureText "${LUMEN_CAPTURE_TEXT:-system}" >/dev/null
    sleep "$capture_settle"
    # A second settling delay is needed only when the viewport moves.
    if (( $2 > 0 )); then
        for ((index = 0; index < $2; index += 1)); do
            $adb shell input swipe 100 1500 100 650 250
            sleep 0.3
        done
        sleep "$capture_settle"
    fi
}

script_directory="$(cd "$(dirname "$0")" && pwd)"
components=()
while IFS= read -r component; do
    components+=("$component")
done < "$script_directory/component-capture-catalog.generated.txt"

if (( $# > 1 )); then
    components=("${@:2}")
fi

for component in "${components[@]}"; do
    filename="$(printf '%s' "$component" | tr '[:upper:] ' '[:lower:]-')"
    scroll_count=0
    # A capture launch shows only the named component, so most demos start near the top.
    # Scroll only past the catalog header for demos taller than one screen.
    case "$component" in
        "Data table") scroll_count=1 ;;
        "Schedule"|"Kanban board"|"Kanban column") scroll_count=1 ;;
        "Adaptive navigation scaffold") scroll_count=2 ;;
    esac

    launch_phone_component "$component" "$scroll_count"
    window_status=0
    inspect_capture_window "$component" || window_status=$?
    if (( window_status == 2 )); then
        # Relaunch once when a loaded emulator briefly shows the launcher instead.
        echo "The Lumen playground was not in front for $component (found: ${capture_foreground:-no app window}); relaunching once." >&2
        launch_phone_component "$component" "$scroll_count"
        window_status=0
        inspect_capture_window "$component" || window_status=$?
    fi
    if (( window_status == 2 )); then
        echo "No visible Lumen playground window was in front for $component (found: ${capture_foreground:-no app window}). Let the emulator settle, then retry the capture." >&2
        exit 1
    elif (( window_status != 0 )); then
        exit "$window_status"
    fi
    $adb exec-out screencap -p > "$output_directory/phone/$filename.png"
done

echo "Captured Lumen component screenshots in $output_directory."
