#!/usr/bin/env bash
# cspell:words mktemp
set -euo pipefail
cd "$(dirname "$0")/.."
platform="$1"
case "$platform" in
  apple|android|react-native) ;;
  *) exit 2 ;;
esac
if (( $# > 1 )) && [[ $platform != apple || $# != 2 || ! $2 =~ ^[0-3]$ ]]; then
  echo "Only Apple accepts an optional capture group from 0 to 3." >&2
  exit 2
fi
mkdir -p test-results
root=$(mktemp -d "$PWD/test-results/$platform-captures.XXXXXXXX")
echo "Failure evidence stays in $root"
if (( $# == 2 )); then
  # Use the same full-catalog assignments and slug filter as apple-native.yml.
  COMPONENTS='' node .github/scripts/apple-capture-shard.mjs "$2" 4 > "$root/components.txt"
  components=()
  while IFS= read -r component; do components+=("$component"); done < "$root/components.txt"
  slugs=$(tr '[:upper:] ' '[:lower:]-' < "$root/components.txt" | paste -sd , -)
  test -n "$slugs"
fi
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
      if (( $# == 2 )); then
        compare+=("--components=$slugs")
        CI_XCODE_CLOUD=1 LUMEN_CAPTURE_APPEARANCE="$appearance" apps/playground-apple/scripts/capture-component-screenshots.sh "$output" "${components[@]}"
      else
        CI_XCODE_CLOUD=1 LUMEN_CAPTURE_APPEARANCE="$appearance" apps/playground-apple/scripts/capture-component-screenshots.sh "$output"
      fi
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
