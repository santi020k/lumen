#!/usr/bin/env bash
# Install the Linux packages the Playwright browsers need.
#
# A cache hit holds the .deb files apt fetched on a runner with the same installed packages and the same
# Playwright version, so it installs them without touching the package mirrors. A miss installs through
# Playwright and records the files apt fetched for the next run.
set -euo pipefail

if (( $# < 3 )); then
  echo "Usage: install-system-packages.sh <cache-directory> <cache-hit> <browser>..." >&2
  exit 2
fi

cache_dir="$1"
cache_hit="$2"
shift 2
browsers=("$@")
manifest="$cache_dir/packages.txt"
archives="${LUMEN_APT_ARCHIVES:-/var/cache/lumen-playwright-apt}"
apt_config="${LUMEN_APT_CONFIG:-/etc/apt/apt.conf.d/99-lumen-playwright-archives}"

install_cached() {
  [[ -f "$manifest" ]] || return 1

  local name
  local debs=()

  while IFS= read -r name; do
    [[ -n "$name" ]] || continue
    [[ -f "$cache_dir/$name" ]] || return 1
    debs+=("$cache_dir/$name")
  done < "$manifest"

  if (( ${#debs[@]} == 0 )); then
    echo "The runner already has every system package these browsers need."
    return 0
  fi

  echo "Installing ${#debs[@]} cached system packages."
  sudo env DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends "${debs[@]}"
}

if [[ "$cache_hit" == true ]]; then
  if install_cached; then
    exit 0
  fi

  echo "::warning::The cached browser system packages did not install; installing them from the package mirrors."
  pnpm exec playwright install-deps "${browsers[@]}"
  exit 0
fi

# Keep the files apt fetches in a directory of their own, so the cache holds exactly this install.
sudo rm -rf "$archives"
sudo mkdir -p "$archives/partial"
printf 'Dir::Cache::Archives "%s/";\nAPT::Keep-Downloaded-Packages "true";\n' "$archives" \
  | sudo tee "$apt_config" > /dev/null
trap 'sudo rm -f "$apt_config"' EXIT

pnpm exec playwright install-deps "${browsers[@]}"

rm -rf "$cache_dir"
mkdir -p "$cache_dir"
: > "$manifest"
shopt -s nullglob

for deb in "$archives"/*.deb; do
  cp "$deb" "$cache_dir/"
  basename "$deb" >> "$manifest"
done

echo "Recorded $(wc -l < "$manifest" | tr -d ' ') system packages for the next run."
