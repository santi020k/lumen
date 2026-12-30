#!/usr/bin/env bash
# cspell:words mktemp
set -euo pipefail
cd "$(dirname "$0")/.."
platform="$1"
cached_only=false
if [[ $# == 2 && $2 == --cached && $platform != react-native && ${QUALITY_HOOK:-} == pre-push &&
      ${LUMEN_SCHEDULED_CAPTURES:-} == 1 && -z ${GITHUB_ACTIONS:-} && -z ${CI_XCODE_CLOUD:-} ]]; then
  cached_only=true
  set -- "$platform"
fi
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
# CI plans the entire PR. A verified local push can also select reviewed component sources.
selected_components="${LUMEN_CAPTURE_COMPONENTS:-}"
if [[ -n $selected_components && $platform == apple ]]; then
  echo "A hosted Apple group must use its own assignment." >&2
  exit 2
fi
if [[ ${QUALITY_HOOK:-} == pre-push && $# == 1 ]]; then
  selected_components="$(node scripts/local-capture-scope.mjs "$platform")"
  if [[ $selected_components == unaffected ]]; then
    echo "No $platform screenshots affected by this branch."
    exit 0
  fi
fi
if [[ $cached_only == true && ( -n $selected_components || -n ${LUMEN_CAPTURE_COMPONENTS:-} ) ]]; then exit 79; fi
if [[ -n $selected_components && ! $selected_components =~ ^[a-z0-9-]+(,[a-z0-9-]+)*$ ]]; then
  echo "LUMEN_CAPTURE_COMPONENTS must list catalog slugs separated by commas." >&2
  exit 2
fi
# Standalone and GitHub runs keep evidence in test-results/, where CI uploads it. The local push
# schedule runs browser suites beside the captures, and Playwright clears test-results/ when it
# starts, so its members set LUMEN_SCHEDULED_CAPTURES=1 to use a fixed ignored root instead.
parent=test-results
case ${LUMEN_SCHEDULED_CAPTURES:-} in
  '') ;;
  1) parent=.cache/native-captures ;;
  *)
    echo "LUMEN_SCHEDULED_CAPTURES must be 1 or unset." >&2
    exit 2
    ;;
esac
mkdir -p "$parent"
root=$(mktemp -d "$PWD/$parent/$platform-captures.XXXXXXXX")
echo "Failure evidence stays in $root"
# shellcheck source=scripts/native-capture-retry.sh
source scripts/native-capture-retry.sh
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
  native_capture_names "$platform" "$selected_components" > "$root/components.txt" || exit 2
  while IFS= read -r component; do components+=("$component"); done < "$root/components.txt"
  slugs="$selected_components"
fi
tolerance=0.12
cache=false
if [[ ${QUALITY_HOOK:-} == pre-push && ${LUMEN_SCHEDULED_CAPTURES:-} == 1 &&
      -z ${GITHUB_ACTIONS:-} && -z ${CI_XCODE_CLOUD:-} && $# == 1 &&
      $platform != react-native && -z $slugs && -z ${LUMEN_CAPTURE_COMPONENTS:-} ]]; then
  cache=true
fi
# A prior device-test pass covers navigation or instrumentation only. Compare both
# complete appearances against today's references before skipping the device.
# Exit 79 requests the normal boot and live retake path, never a passing result.
if [[ $cached_only == true ]]; then
  if [[ $cache != true ]]; then exit 79; fi
  for appearance in "${appearances[@]}"; do
    output="$root"
    if [[ $appearance == dark ]]; then output="$root/dark"; fi
    if ! pending=$(node scripts/lib/native-capture-cache.mjs probe "$platform" "$appearance" "$output") ||
       [[ $pending != none ]]; then
      rm -rf "$root"
      exit 79
    fi
  done
  for appearance in "${appearances[@]}"; do
    failures="$root/$appearance-mismatches"
    if ! native_capture_compare "$platform" "$root" "$appearance" "$tolerance" '' "$failures"; then
      # The live path validates the list and retakes only mismatched screenshots.
      if [[ ! -s $failures ]]; then exit 1; fi
      rm -rf "$root"
      exit 79
    fi
  done
  echo "Verified both cached $platform appearances without starting a device."
  rm -rf "$root"
  exit 0
fi
for appearance in "${appearances[@]}"; do
  output="$root"
  if [[ "$appearance" == dark ]]; then output="$root/dark"; fi
  # Reuse only the raw images. Keep the comparison scope and its pixel retry unchanged.
  pending=all
  if [[ $cache == true ]]; then
    components=()
    pending=$(node scripts/lib/native-capture-cache.mjs restore "$platform" "$appearance" "$output") || pending=all
    groups=''
    if [[ $pending != none ]]; then
      groups=$(node scripts/lib/native-capture-cache.mjs groups "$platform" "$appearance" "$output") || groups=''
    fi
    if [[ -n $groups ]]; then
      # A long run saves each group that passes its own comparison, so an interruption keeps
      # finished groups. The last group and any pixel mismatches wait for the full check.
      count=$(printf '%s\n' "$groups" | wc -l | tr -d ' ')
      work=$(mktemp -d "${TMPDIR:-/tmp}/lumen-capture-groups.XXXXXXXX")
      index=0
      while IFS= read -r group <&3; do
        index=$((index + 1))
        if ! native_capture_retake "$platform" "$output" "$appearance" "$group"; then
          echo "The $platform $appearance capture of group $index of $count failed." >&2
          rm -rf "$work"
          exit 1
        fi
        if ((index == count)); then break; fi
        status=0
        native_capture_compare "$platform" "$root" "$appearance" "$tolerance" "$group" "$work/$index" || status=$?
        if ((status == 0)); then
          node scripts/lib/native-capture-cache.mjs checkpoint "$platform" "$appearance" "$output" "$group" ||
            echo "Could not save group $index of the $platform $appearance images." >&2
        elif mismatches=$(native_capture_read_failures "$work/$index" "$group"); then
          echo "Group $index of $platform $appearance differs and stays unsaved: $mismatches" >&2
        else
          echo "Group $index of $platform $appearance could not be compared." >&2
          rm -rf "$work"
          exit "$status"
        fi
      done 3<<< "$groups"
      rm -rf "$work"
      pending=none
    elif [[ $pending != all && $pending != none ]]; then
      native_capture_names "$platform" "$pending" > "$root/components.txt" || exit 2
      while IFS= read -r component; do components+=("$component"); done < "$root/components.txt"
    fi
  fi
  case "$platform:$pending" in
    apple:none|android:none) ;;
    apple:*)
      if [[ -n $slugs || $pending != all ]]; then
        CI_XCODE_CLOUD=1 LUMEN_CAPTURE_APPEARANCE="$appearance" apps/playground-apple/scripts/capture-component-screenshots.sh "$output" "${components[@]}"
      else
        CI_XCODE_CLOUD=1 LUMEN_CAPTURE_APPEARANCE="$appearance" apps/playground-apple/scripts/capture-component-screenshots.sh "$output"
      fi
      ;;
    android:*)
      dark=false
      if [[ "$appearance" == dark ]]; then dark=true; fi
      LUMEN_CAPTURE_DARK="$dark" apps/playground-android/scripts/capture-component-screenshots.sh "$output" ${components[@]+"${components[@]}"}
      mv "$output/phone"/*.png "$output/"
      ;;
    react-native:*)
      tolerance=0.06
      pnpm run playground:react-native:capture "$output" "--scheme=$appearance" ${slugs:+"--components=$slugs"}
      ;;
  esac
  # Pixel mismatches retake only those components once in this appearance; other failures stop here.
  retry_native_capture "$platform" "$root" "$appearance" "$tolerance" "$slugs"
  if [[ $cache == true ]]; then
    node scripts/lib/native-capture-cache.mjs save "$platform" "$appearance" "$output" ||
      echo "Could not cache the verified $platform $appearance images." >&2
  fi
  echo "$platform $appearance complete after $SECONDS seconds"
done
du -sk "$root"
rm -rf "$root"
