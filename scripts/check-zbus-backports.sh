#!/usr/bin/env bash
# Run after cargo audit refreshes its RustSec checkout. Require a review on ANY
# change to the zbus, zgvariant or zvariant advisories, then confirm every tracked lockfile
# resolves only the reviewed D-Bus releases.
set -euo pipefail

database="${CARGO_HOME:-$HOME/.cargo}/advisory-db"
for entry in \
  zbus=20be6f259f73572a76f158440a681a3703d5abc3 \
  zgvariant=efb413111613bb97b7be8c5ece60d140a84e1e7a \
  zvariant=8c9d1f1bb987d3d4398e5e607b0f77682209907f; do
  crate=${entry%%=*}
  reviewed=${entry#*=}
  if ! current=$(git --git-dir="$database/.git" rev-parse --verify --quiet "HEAD:crates/$crate"); then
    echo "RustSec has no crates/$crate tree. Review the D-Bus dependencies before releasing." >&2
    exit 1
  fi
  if [[ $current != "$reviewed" ]]; then
    echo "RustSec changed its $crate advisories. Review the D-Bus dependencies before releasing." >&2
    exit 1
  fi
done

# Print "name version source" for each locked package.
packages() {
  awk -F '"' '
    function flush() { if (in_package && name != "") print name, version, (source == "" ? "-" : source) }
    /^\[/ { flush(); in_package = ($0 == "[[package]]"); name = version = source = ""; next }
    in_package && /^name = / { name = $2 }
    in_package && /^version = / { version = $2 }
    in_package && /^source = / { source = $2 }
    END { flush() }
  ' "$1"
}

# Exact sorted list of locked versions for one crate, space separated.
versions() {
  packages "$1" | awk -v crate="$2" '$1 == crate { print $2 }' | sort -u | paste -sd ' ' -
}

fail() {
  echo "$1" >&2
  exit 1
}

# Cargo only warns if a resolver update leaves a patch unused.
accesskit_rev=9dfad9796f71563a78bc6a7d5f01b111d80e63e6
accesskit_source="git+https://github.com/AccessKit/accesskit?rev=$accesskit_rev#$accesskit_rev"
for crate in dioxus gpui gpui-ce gpui-theme/examples/gpui-ce gpui-theme/examples/showcase; do
  lock="packages/$crate/Cargo.lock"
  zbus="5.19.3 6.12.0"
  if [[ $crate == dioxus ]]; then zbus=5.19.3; fi

  if grep -Fqx '[[patch.unused]]' "$lock"; then
    fail "$lock has an unused patch. Remove it or restore the dependency it replaces."
  fi
  found=$(versions "$lock" zbus)
  if [[ $found != "$zbus" ]]; then
    fail "$lock resolves zbus ${found:-none}. Expected exactly $zbus."
  fi
  found=$(versions "$lock" zvariant)
  if [[ $found != 5.15.2 ]]; then
    fail "$lock resolves zvariant ${found:-none}. Expected exactly 5.15.2."
  fi

  found=$(versions "$lock" zgvariant)
  if [[ $crate == gpui || $crate == gpui-theme/examples/showcase ]]; then
    if [[ $found != 2.1.0 ]]; then
      fail "$lock resolves zgvariant ${found:-none}. Expected exactly 2.1.0."
    fi
  elif [[ -n $found ]]; then
    fail "$lock unexpectedly resolves zgvariant $found. Review the new dependency."
  fi

  # The Dioxus gallery takes its AccessKit platform adapters from one reviewed commit, so the
  # shared types match every platform adapter.
  if [[ $crate == dioxus ]]; then
    for name in accesskit accesskit_atspi_common accesskit_consumer accesskit_macos \
      accesskit_unix accesskit_windows; do
      found=$(packages "$lock" | awk -v crate="$name" '$1 == crate { print $3 }' | sort -u | paste -sd ' ' -)
      if [[ $found != "$accesskit_source" ]]; then
        fail "$lock resolves $name from ${found:-nothing}. Expected AccessKit commit $accesskit_rev."
      fi
    done
    if [[ $(versions "$lock" accesskit_winit) != 0.23.1 ]]; then
      fail "$lock needs the published accesskit_winit 0.23.1 API for Blitz."
    fi
  fi
done

cargo +stable test --locked --manifest-path vendor/zbus/checks/Cargo.toml
