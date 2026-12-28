#!/usr/bin/env bash
# Capture local, disposable playground examples. Keep matrix output separate from docs posters.
set -euo pipefail

cd "$(dirname "$0")/.."
platform="${1:-}"
output="${2:-test-results/playground-matrix}/$platform"
themes=(lumen classic glass paper luminous voltage signal studio aura dots santi020k)
components=("Stat group" "Line chart" "Data table" "Form section" "Error state" "Button")

case "$platform" in
  apple)
    : "${LUMEN_SIMULATOR_UDID:?Choose a dedicated simulator}"
    : "${LUMEN_CAPTURE_APP:?Point to an existing simulator build}"
    ;;
  android)
    : "${ANDROID_SERIAL:?Choose a dedicated emulator with the playground installed}"
    ;;
  react-native) themes+=(mono) ;;
  *) echo "Usage: $0 apple|android|react-native [output-root]" >&2; exit 1 ;;
esac

for theme in "${themes[@]}"; do
  for scheme in light dark; do
    for scale in standard large; do
      directory="$output/$theme/$scheme/$scale"
      export LUMEN_CAPTURE_THEME="$theme" LUMEN_CAPTURE_TEXT="$scale"
      export LUMEN_CAPTURE_APPEARANCE="$scheme"
      case "$platform" in
        apple)
          bash apps/playground-apple/scripts/capture-component-screenshots.sh "$directory" "${components[@]}"
          ;;
        android)
          export LUMEN_CAPTURE_DARK=false
          if [[ "$scheme" == dark ]]; then export LUMEN_CAPTURE_DARK=true; fi
          bash apps/playground-android/scripts/capture-component-screenshots.sh "$directory" "${components[@]}"
          ;;
        react-native)
          node --experimental-strip-types apps/playground-react-native/scripts/capture-component-screenshots.mjs \
            "$directory" --scheme="$scheme" --components=stat-group,line-chart,data-table,form-section,error-state,button
          ;;
      esac
    done
  done
done
