# shellcheck shell=bash
# cspell:words gsub mktemp tolower
# Compare native component captures and retake, once, only the components whose pixels moved.
#
# Source this file, then call:
#   retry_native_capture <platform> <root> <appearance> <tolerance> <slugs>
#
# platform is apple, android or react-native. root holds the light PNGs and root/dark the dark ones;
# Apple's hosted workflow passes apps/playground-apple/Screenshots. appearance is light or dark.
# slugs is a comma-separated scope, or empty for the complete catalog.
#
# The first comparison reads the PNGs already in root. When it reports only pixel differences beyond
# the tolerance, those slugs are captured again in the same appearance and the whole scope is
# compared again. The first attempt's PNGs and difference images move to <dir>/retry-initial, so the
# second comparison cannot pass on a stale file. Coverage, baseline and other failures never retry,
# and a mismatch after the retry fails.

native_capture_repository="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
native_capture_slug_pattern='^[a-z0-9]+(-[a-z0-9]+)*$'
native_capture_scope_pattern='^[a-z0-9]+(-[a-z0-9]+)*(,[a-z0-9]+(-[a-z0-9]+)*)*$'
native_capture_tolerance_pattern='^(0(\.[0-9]+)?|1(\.0+)?)$'

# Runs the comparator for one platform and appearance. A non-empty failures path must not exist yet.
native_capture_compare() {
  local platform=$1 root=$2 appearance=$3 tolerance=$4 slugs=$5 failures=$6
  local -a compare=(--compare "--platform=$platform" --source=default)
  if [[ $appearance == dark ]]; then compare+=(--compare-dark); fi
  if [[ -n $slugs ]]; then compare+=("--components=$slugs"); fi
  (
    cd "$native_capture_repository" &&
      LUMEN_COMPARE_DIRECTORY="$root" LUMEN_CAPTURE_FAILURES="$failures" \
        pnpm --filter @santi020k/lumen-docs exec node --experimental-strip-types \
        scripts/sync-native-component-captures.mjs "${compare[@]}" "--tolerance=$tolerance"
  )
}

# Prints the catalog name for each comma-separated slug, one per line.
native_capture_names() {
  local platform=$1 slugs=$2
  local catalog="$native_capture_repository/apps/playground-$platform/scripts/component-capture-catalog.generated.txt"
  # Resolve even a near-full list in one pass, preserving the requested order.
  LC_ALL=C awk -v platform="$platform" -v slugs="$slugs" '
    { slug = tolower($0); gsub(/ /, "-", slug); names[slug] = $0 }
    END {
      count = split(slugs, requested, ",")
      for (i = 1; i <= count; i++) {
        slug = requested[i]
        if (!(slug in names)) {
          print "Unknown " platform " catalog slug: " slug > "/dev/stderr"
          exit 1
        }
        print names[slug]
      }
    }
  ' "$catalog"
}

# Validates the comparator's mismatch list against the scope and prints it comma-separated.
native_capture_read_failures() {
  local file=$1 scope=$2 line list='' count=0
  if [[ ! -f $file || -L $file ]]; then
    echo "The capture mismatch list is not a regular file." >&2
    return 1
  fi
  while IFS= read -r line || [[ -n $line ]]; do
    count=$((count + 1))
    if ((count > 1000)) || [[ ! $line =~ $native_capture_slug_pattern ]]; then
      printf 'Invalid capture mismatch entry: %q\n' "$line" >&2
      return 1
    fi
    if [[ ,$list, == *,"$line",* ]] || [[ -n $scope && ,$scope, != *,"$line",* ]]; then
      echo "Capture mismatch $line is repeated or outside the compared scope." >&2
      return 1
    fi
    list+="${list:+,}$line"
  done < "$file"
  if [[ -z $list ]]; then
    echo "The capture mismatch list is empty." >&2
    return 1
  fi
  printf '%s\n' "$list"
}

# Captures the listed slugs again into output with the platform's own capture script.
native_capture_retake() {
  local platform=$1 output=$2 appearance=$3 slugs=$4 listed name dark=false
  local -a names=()
  if [[ $platform != react-native ]]; then
    listed=$(native_capture_names "$platform" "$slugs") || return 1
    while IFS= read -r name; do names+=("$name"); done <<< "$listed"
  fi
  (
    cd "$native_capture_repository" || exit 1
    case $platform in
      apple)
        CI_XCODE_CLOUD=1 LUMEN_CAPTURE_APPEARANCE="$appearance" \
          apps/playground-apple/scripts/capture-component-screenshots.sh "$output" ${names[@]+"${names[@]}"}
        ;;
      android)
        if [[ $appearance == dark ]]; then dark=true; fi
        LUMEN_CAPTURE_DARK="$dark" \
          apps/playground-android/scripts/capture-component-screenshots.sh "$output" ${names[@]+"${names[@]}"} &&
          mv "$output/phone"/*.png "$output/"
        ;;
      react-native)
        pnpm run playground:react-native:capture "$output" "--scheme=$appearance" "--components=$slugs"
        ;;
    esac
  )
}

retry_native_capture() {
  if (($# != 5)); then
    echo "Usage: retry_native_capture <platform> <root> <appearance> <tolerance> <slugs>" >&2
    return 2
  fi
  local platform=$1 root=$2 appearance=$3 tolerance=$4 slugs=$5
  local output work failed status=0 slug file
  local -a retried=()
  case $platform in
    apple | android | react-native) ;;
    *) echo "Unsupported native capture platform: $platform" >&2; return 2 ;;
  esac
  case $appearance in
    light | dark) ;;
    *) echo "The capture appearance must be light or dark." >&2; return 2 ;;
  esac
  if [[ ! $tolerance =~ $native_capture_tolerance_pattern ]]; then
    echo "The capture tolerance must be a number from 0 through 1." >&2
    return 2
  fi
  if [[ -n $slugs && ! $slugs =~ $native_capture_scope_pattern ]]; then
    echo "The capture scope must list catalog slugs separated by commas." >&2
    return 2
  fi
  if [[ ! -d $root ]]; then
    echo "The capture directory does not exist: $root" >&2
    return 2
  fi
  # The comparator runs from the docs package, so it needs an absolute directory.
  root=$(cd "$root" && pwd -P) || return 2
  output=$root
  if [[ $appearance == dark ]]; then output=$root/dark; fi
  work=$(mktemp -d "${TMPDIR:-/tmp}/lumen-capture-retry.XXXXXXXX") || return 1

  native_capture_compare "$platform" "$root" "$appearance" "$tolerance" "$slugs" "$work/initial" || status=$?
  if ((status == 0)); then
    rm -rf "$work"
    return 0
  fi
  if [[ ! -e $work/initial ]]; then
    echo "The $platform $appearance comparison failed without a pixel mismatch list; it is not retried." >&2
    rm -rf "$work"
    return "$status"
  fi
  if ! failed=$(native_capture_read_failures "$work/initial" "$slugs"); then
    rm -rf "$work"
    return 1
  fi

  # Resolve every catalog name before the first attempt's files move.
  if [[ $platform != react-native ]] && ! native_capture_names "$platform" "$failed" > /dev/null; then
    rm -rf "$work"
    return 1
  fi

  echo "Retrying $platform $appearance captures once: $failed"
  mkdir -p "$output/retry-initial/differences" || { rm -rf "$work"; return 1; }
  IFS=, read -r -a retried <<< "$failed"
  for slug in "${retried[@]}"; do
    mv -f "$output/$slug.png" "$output/retry-initial/" || { rm -rf "$work"; return 1; }
    for file in "$slug-expected.webp" "$slug-diff.png"; do
      if [[ -e $output/differences/$file ]]; then
        mv -f "$output/differences/$file" "$output/retry-initial/differences/" || { rm -rf "$work"; return 1; }
      fi
    done
  done

  status=0
  native_capture_retake "$platform" "$output" "$appearance" "$failed" || status=$?
  if ((status != 0)); then
    echo "The $platform $appearance retry capture failed." >&2
    rm -rf "$work"
    return "$status"
  fi

  native_capture_compare "$platform" "$root" "$appearance" "$tolerance" "$slugs" "$work/final" || status=$?
  if ((status != 0)) && [[ -e $work/final ]]; then
    echo "Native captures still differ after one retry: $(paste -sd , - < "$work/final")" >&2
  fi
  rm -rf "$work"
  return "$status"
}
