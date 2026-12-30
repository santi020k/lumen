#!/usr/bin/env bash
# cspell:words mktemp
set -euo pipefail
cd "$(dirname "$0")/.."
platform="$1"
case "$platform" in
  apple|android|react-native) ;;
  *) exit 2 ;;
esac
appearances=(light dark)
if [[ $platform == android ]]; then
  # CI runs each Android appearance on its own emulator; a local run without one checks both.
  if (( $# > 2 )) || [[ $# == 2 && $2 != light && $2 != dark ]]; then
    echo "Android accepts an optional appearance: light or dark." >&2
    exit 2
  fi
  if (( $# == 2 )); then appearances=("$2"); fi
elif (( $# > 1 )) && [[ $platform != apple || $# != 2 || ! $2 =~ ^[0-3]$ ]]; then
  echo "Only Apple accepts an optional capture group from 0 to 3." >&2
  exit 2
fi
# LUMEN_CAPTURE_COMPONENTS narrows Android or React Native to comma-separated catalog slugs. CI sets it only when
# the pull request changes nothing but those components' references (scripts/android-capture-scope.mjs).
selected_components="${LUMEN_CAPTURE_COMPONENTS:-}"
if [[ -n $selected_components && $platform == apple ]]; then
  echo "LUMEN_CAPTURE_COMPONENTS applies only to Android and React Native." >&2
  exit 2
fi
if [[ -n $selected_components && ! $selected_components =~ ^[a-z0-9-]+(,[a-z0-9-]+)*$ ]]; then
  echo "LUMEN_CAPTURE_COMPONENTS must list catalog slugs separated by commas." >&2
  exit 2
fi
mkdir -p test-results
root=$(mktemp -d "$PWD/test-results/$platform-captures.XXXXXXXX")
echo "Failure evidence stays in $root"
components=()
slugs=''
if [[ $platform == apple ]] && (( $# == 2 )); then
  # Use the same full-catalog assignments and slug filter as apple-native.yml.
  COMPONENTS='' node .github/scripts/apple-capture-shard.mjs "$2" 4 > "$root/components.txt"
  while IFS= read -r component; do components+=("$component"); done < "$root/components.txt"
  slugs=$(tr '[:upper:] ' '[:lower:]-' < "$root/components.txt" | paste -sd , -)
  test -n "$slugs"
elif [[ $platform == react-native ]]; then
  slugs="$selected_components"
elif [[ -n $selected_components ]]; then
  # Map each slug back to its catalog name, the argument the Android capture script expects.
  catalog=apps/playground-android/scripts/component-capture-catalog.generated.txt
  IFS=, read -r -a requested <<< "$selected_components"
  for slug in "${requested[@]}"; do
    match=''
    while IFS= read -r component; do
      if [[ $(printf '%s' "$component" | tr '[:upper:] ' '[:lower:]-') == "$slug" ]]; then
        match="$component"
        break
      fi
    done < "$catalog"
    if [[ -z $match ]]; then
      echo "Unknown Android catalog slug: $slug" >&2
      exit 2
    fi
    components+=("$match")
  done
  slugs="$selected_components"
fi
tolerance=0.12
for appearance in "${appearances[@]}"; do
  output="$root"
  compare=(--compare "--platform=$platform" --source=default)
  if [[ "$appearance" == dark ]]; then
    output="$root/dark"
    compare+=(--compare-dark)
  fi
  if [[ -n $slugs ]]; then compare+=("--components=$slugs"); fi
  case "$platform" in
    apple)
      if (( $# == 2 )); then
        CI_XCODE_CLOUD=1 LUMEN_CAPTURE_APPEARANCE="$appearance" apps/playground-apple/scripts/capture-component-screenshots.sh "$output" "${components[@]}"
      else
        CI_XCODE_CLOUD=1 LUMEN_CAPTURE_APPEARANCE="$appearance" apps/playground-apple/scripts/capture-component-screenshots.sh "$output"
      fi
      ;;
    android)
      dark=false
      if [[ "$appearance" == dark ]]; then dark=true; fi
      LUMEN_CAPTURE_DARK="$dark" apps/playground-android/scripts/capture-component-screenshots.sh "$output" ${components[@]+"${components[@]}"}
      mv "$output/phone"/*.png "$output/"
      ;;
    react-native)
      tolerance=0.06
      pnpm run playground:react-native:capture "$output" "--scheme=$appearance" ${slugs:+"--components=$slugs"}
      ;;
  esac
  LUMEN_COMPARE_DIRECTORY="$root" pnpm --filter @santi020k/lumen-docs exec node --experimental-strip-types \
    scripts/sync-native-component-captures.mjs "${compare[@]}" "--tolerance=$tolerance"
  echo "$platform $appearance complete after $SECONDS seconds"
done
du -sk "$root"
rm -rf "$root"
