#!/usr/bin/env bash

# cspell:words qlmanage

set -euo pipefail

playground_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
repository_dir="$(cd "${playground_dir}/../.." && pwd)"
source_icon="${repository_dir}/apps/store-assets/lumen-playground-icon.svg"
source_mark="${repository_dir}/apps/store-assets/lumen-playground-mark.svg"
harmony_dir="${playground_dir}/harmony"
app_media="${harmony_dir}/AppScope/resources/base/media"
entry_media="${harmony_dir}/entry/src/main/resources/base/media"
test_media="${harmony_dir}/entry/src/ohosTest/resources/base/media"
temporary_dir="$(mktemp -d)"

cleanup() {
  rm -r "${temporary_dir}"
}
trap cleanup EXIT

# The layered icon background is the tile color alone; the system mask shapes it.
background_svg="${temporary_dir}/lumen-playground-background.svg"
printf '%s\n' '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#0f172a" /></svg>' \
  >"${background_svg}"

qlmanage -t -s 1024 -o "${temporary_dir}" "${source_icon}" "${source_mark}" "${background_svg}" >/dev/null 2>&1

# Opaque layers go through JPEG to drop the alpha channel; the foreground keeps its transparency.
make_opaque() {
  local source="$1"
  local destination="$2"
  sips -s format jpeg -s formatOptions 100 "${source}" --out "${temporary_dir}/opaque.jpg" >/dev/null
  sips -s format png "${temporary_dir}/opaque.jpg" --out "${destination}" >/dev/null
}

make_opaque "${temporary_dir}/lumen-playground-icon.svg.png" "${temporary_dir}/icon.png"
make_opaque "${temporary_dir}/lumen-playground-background.svg.png" "${temporary_dir}/background.png"

generate_image() {
  local source="$1"
  local destination="$2"
  local pixels="$3"
  mkdir -p "$(dirname "${destination}")"
  sips -z "${pixels}" "${pixels}" "${source}" --out "${destination}" >/dev/null
}

generate_image "${temporary_dir}/icon.png" "${app_media}/app_icon.png" 114
generate_image "${temporary_dir}/icon.png" "${test_media}/icon.png" 114
generate_image "${temporary_dir}/background.png" "${entry_media}/background.png" 288
generate_image "${temporary_dir}/lumen-playground-mark.svg.png" "${entry_media}/foreground.png" 288
# The start window shows this transparent mark on the #0f172a start_window_background, like the
# Expo splash screen.
generate_image "${temporary_dir}/lumen-playground-mark.svg.png" "${entry_media}/startIcon.png" 144

# Both HarmonyOS hosts use the same launcher layers and transparent launch mark.
arkui_media="${repository_dir}/apps/playground-arkui/harmony/entry/src/main/resources/base/media"
mkdir -p "${arkui_media}"
for asset in background.png foreground.png startIcon.png; do
  cp "${entry_media}/${asset}" "${arkui_media}/${asset}"
done
