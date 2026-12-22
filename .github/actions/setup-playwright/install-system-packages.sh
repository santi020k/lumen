#!/usr/bin/env bash
# Install the Linux packages the Playwright browsers need, reusing the package files earlier runs fetched.
#
# The restored files go into the directory apt downloads to. apt checks each one against the package index
# and downloads only what is missing or newer, so a cache from an older runner image or Playwright version
# still saves most of the download, and a stale file is never installed.
# cspell:words autoclean
set -euo pipefail

if (( $# < 2 )); then
  echo "Usage: install-system-packages.sh <cache-directory> <browser>..." >&2
  exit 2
fi

cache_dir="$1"
shift
archives="${LUMEN_APT_ARCHIVES:-/var/cache/lumen-playwright-apt}"
apt_config="${LUMEN_APT_CONFIG:-/etc/apt/apt.conf.d/99-lumen-playwright-archives}"

trap 'sudo rm -f "$apt_config"' EXIT

shopt -s nullglob
sudo rm -rf "$archives"
sudo mkdir -p "$archives"
cached=("$cache_dir"/*.deb)
echo "Restored ${#cached[@]} cached package files."
if (( ${#cached[@]} > 0 )); then
  sudo cp "${cached[@]}" "$archives/"
fi

printf 'Dir::Cache::Archives "%s/";\nAPT::Keep-Downloaded-Packages "true";\n' "$archives" \
  | sudo tee "$apt_config" > /dev/null

pnpm exec playwright install-deps "$@"

# Drop files the refreshed package index no longer lists, so the cache does not grow with each update.
sudo apt-get autoclean -y

rm -rf "$cache_dir"
mkdir -p "$cache_dir"
kept=("$archives"/*.deb)
if (( ${#kept[@]} > 0 )); then
  cp "${kept[@]}" "$cache_dir/"
fi
echo "Kept ${#kept[@]} package files for the next run."
