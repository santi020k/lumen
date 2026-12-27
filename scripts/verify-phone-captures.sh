#!/usr/bin/env bash
# cspell:words mktemp
set -euo pipefail
cd "$(dirname "$0")/.."
platform="$1"
case "$platform" in
  apple|android|react-native) ;;
  *) exit 2 ;;
esac
mkdir -p test-results
root=$(mktemp -d "$PWD/test-results/$platform-captures.XXXXXXXX")
echo "Failure evidence stays in $root"
tolerance=0.12
for appearance in light dark; do
  output="$root"
  compare=(--compare "--platform=$platform" --source=default)
  if [[ "$appearance" == dark ]]; then
    output="$root/dark"
    compare+=(--compare-dark)
  fi
  case "$platform" in
    apple)
      CI_XCODE_CLOUD=1 LUMEN_CAPTURE_APPEARANCE="$appearance" apps/playground-apple/scripts/capture-component-screenshots.sh "$output"
      ;;
    android)
      dark=false
      if [[ "$appearance" == dark ]]; then dark=true; fi
      LUMEN_CAPTURE_DARK="$dark" apps/playground-android/scripts/capture-component-screenshots.sh "$output"
      mv "$output/phone"/*.png "$output/"
      ;;
    react-native)
      tolerance=0.06
      pnpm run playground:react-native:capture "$output" "--scheme=$appearance"
      ;;
  esac
  LUMEN_COMPARE_DIRECTORY="$root" pnpm --filter @santi020k/lumen-docs exec node --experimental-strip-types \
    scripts/sync-native-component-captures.mjs "${compare[@]}" "--tolerance=$tolerance"
  echo "$platform $appearance complete after $SECONDS seconds"
done
du -sk "$root"
rm -rf "$root"
