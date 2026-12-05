#!/usr/bin/env bash

# cspell:words hdpi mdpi qlmanage xhdpi xxhdpi xxxhdpi

set -euo pipefail

playground_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
repository_dir="$(cd "${playground_dir}/../.." && pwd)"
source_icon="${repository_dir}/apps/store-assets/lumen-playground-icon.svg"
feature_graphic="${playground_dir}/Store/feature-graphic.svg"
resources_dir="${playground_dir}/app/src/main/res"
store_dir="${playground_dir}/Store"
temporary_dir="$(mktemp -d)"

cleanup() {
  rm -r "${temporary_dir}"
}
trap cleanup EXIT

qlmanage -t -s 1024 -o "${temporary_dir}" "${source_icon}" >/dev/null 2>&1
sips -s format jpeg -s formatOptions 100 "${temporary_dir}/lumen-playground-icon.svg.png" \
  --out "${temporary_dir}/master.jpg" >/dev/null
sips -s format png "${temporary_dir}/master.jpg" --out "${temporary_dir}/master.png" >/dev/null

# Round launchers on API 24-25 use app_icon_round as-is, so crop the same artwork to a circle and
# keep its transparent corners.
round_icon="${temporary_dir}/lumen-playground-round.svg"
sed 's#<g>#<defs><clipPath id="round"><circle cx="32" cy="32" r="32" /></clipPath></defs><g clip-path="url(\#round)">#' \
  "${source_icon}" >"${round_icon}"
qlmanage -t -s 1024 -o "${temporary_dir}" "${round_icon}" >/dev/null 2>&1

generate_icon() {
  local destination="$1"
  local pixels="$2"
  local source="${3:-${temporary_dir}/master.png}"
  mkdir -p "$(dirname "${destination}")"
  sips -z "${pixels}" "${pixels}" "${source}" --out "${destination}" >/dev/null
}

generate_round_icon() {
  generate_icon "$1" "$2" "${temporary_dir}/lumen-playground-round.svg.png"
}

generate_icon "${resources_dir}/mipmap-mdpi/app_icon.png" 48
generate_round_icon "${resources_dir}/mipmap-mdpi/app_icon_round.png" 48
generate_icon "${resources_dir}/mipmap-hdpi/app_icon.png" 72
generate_round_icon "${resources_dir}/mipmap-hdpi/app_icon_round.png" 72
generate_icon "${resources_dir}/mipmap-xhdpi/app_icon.png" 96
generate_round_icon "${resources_dir}/mipmap-xhdpi/app_icon_round.png" 96
generate_icon "${resources_dir}/mipmap-xxhdpi/app_icon.png" 144
generate_round_icon "${resources_dir}/mipmap-xxhdpi/app_icon_round.png" 144
generate_icon "${resources_dir}/mipmap-xxxhdpi/app_icon.png" 192
generate_round_icon "${resources_dir}/mipmap-xxxhdpi/app_icon_round.png" 192
generate_icon "${store_dir}/icon-512.png" 512

pnpm exec playwright screenshot \
  --viewport-size="1024,500" \
  "file://${feature_graphic}" \
  "${store_dir}/feature-graphic.png" >/dev/null
