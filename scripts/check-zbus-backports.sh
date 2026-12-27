#!/usr/bin/env bash
# Run after cargo audit refreshes its RustSec checkout. RustSec only compares
# registry packages, so also require a review on ANY change to zbus advisories.
set -euo pipefail

database="${CARGO_HOME:-$HOME/.cargo}/advisory-db"
reviewed=b31c4c8ba83bdbfd5f9c1ef18df4a198a8f3d3e3
current=$(git --git-dir="$database/.git" rev-parse --verify HEAD:crates/zbus)
if [[ $current != "$reviewed" ]]; then
  echo "RustSec changed its zbus advisories. Review both backports in vendor/zbus before releasing." >&2
  exit 1
fi

# Cargo only warns if a resolver update leaves a patch unused.
for crate in dioxus gpui gpui-ce gpui-theme/examples/gpui-ce gpui-theme/examples/showcase; do
  lock="packages/$crate/Cargo.lock"
  version=5.19.0+lumen.1
  if [[ $crate == dioxus ]]; then version=4.4.0+lumen.1; fi
  if grep -Fqx '[[patch.unused]]' "$lock" || ! grep -Fqx "version = \"$version\"" "$lock"; then
    echo "Check the zbus patch in $lock. Expected $version and no unused patches." >&2
    exit 1
  fi
done

cargo +stable test --locked --manifest-path vendor/zbus/checks/Cargo.toml
