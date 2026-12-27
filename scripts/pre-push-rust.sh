#!/usr/bin/env bash
# cspell:words mktemp rustfmt rustup rustdocflags rustsec wasm32
set -euo pipefail

cache="${XDG_CACHE_HOME:-$HOME/.cache}/lumen"
export CARGO_TARGET_DIR="$cache/cargo-target" RUSTUP_TOOLCHAIN=stable
export CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0 RUSTDOCFLAGS='-D warnings'
if [[ $(uname -s) == Darwin && -z ${DEVELOPER_DIR:-} && $(xcode-select -p) == /Library/Developer/CommandLineTools ]]; then
  export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
fi

examples=(gpui-theme/examples/showcase gpui-theme/examples/gpui-ce)
crates=(gpui-fonts gpui-theme gpui gpui-ce dioxus "${examples[@]}")

if [[ ${1:-} == preflight ]]; then
  cmp packages/gpui/src/ai/state.rs packages/gpui-ce/src/ai/state.rs
  cmp packages/gpui/src/form/state.rs packages/gpui-ce/src/form/state.rs
  node scripts/generate-dioxus-motion-illustrations.mjs --check
  node scripts/generate-dioxus-data-world-map.mjs --check
  for crate in "${crates[@]}"; do
    cargo fmt --manifest-path "packages/$crate/Cargo.toml" --check
  done

  # Match rust-audit.yml without replacing the developer's global cargo-audit.
  audit="$cache/cargo-audit-0.23.0"
  if [[ ! -x "$audit/bin/cargo-audit" ]]; then
    cargo install cargo-audit --version 0.23.0 --locked --root "$audit"
  fi
  test "$("$audit/bin/cargo-audit" --version)" = "cargo-audit 0.23.0"
  locks=$(mktemp)
  trap 'rm -f "$locks"' EXIT
  git ls-files -z -- '**/Cargo.lock' > "$locks"
  test -s "$locks"
  while IFS= read -r -d '' lock; do
    "$audit/bin/cargo-audit" audit --file "$lock"
  done < "$locks"
  bash scripts/check-zbus-backports.sh
  exit 0
fi
[[ ${1:-} == crates ]] || exit 2

# Keep the feature combinations aligned with gpui-theme.yml and dioxus.yml.
for crate in "${crates[@]}"; do
  (
    cd "packages/$crate"
    if [[ $crate == gpui-ce ]]; then
      cargo clippy --locked --all-targets --all-features -- -D warnings
    else
      cargo clippy --locked --all-targets -- -D warnings
    fi
    case "$crate" in
      gpui-theme)
        for feature in fonts icons; do
          cargo clippy --locked --all-targets --features "$feature" -- -D warnings
        done
        cargo clippy --locked --all-targets --all-features -- -D warnings
        ;;
      dioxus)
        cargo clippy --locked --all-targets --features brand-icons,fonts -- -D warnings
        ;;
    esac
    case "$crate" in
      gpui|gpui-ce|dioxus) cargo clippy --locked --lib --no-default-features -- -D warnings ;;
    esac
  )
done

for crate in gpui-theme gpui-ce dioxus; do
  (
    cd "packages/$crate"
    minimum=$(sed -n 's/^rust-version = "\([0-9.]*\)".*/\1/p' Cargo.toml)
    test -n "$minimum"
    if [[ $minimum == *.* && $minimum != *.*.* ]]; then minimum="$minimum.0"; fi
    flags=(--all-features)
    if [[ $crate == dioxus ]]; then flags=(--features brand-icons,fonts); fi
    cargo "+$minimum" check --locked --lib "${flags[@]}"
  )
done

for crate in gpui-fonts gpui-theme gpui "${examples[@]}"; do
  (cd "packages/$crate" && cargo test --locked)
done
cargo package --manifest-path packages/gpui-fonts/Cargo.toml --locked
(
  cd packages/gpui-theme
  cargo test --locked --all-features
  cargo +1.85.0 test --locked --all-features --ignore-rust-version
  cargo +1.85.0 test --locked --manifest-path ../gpui-fonts/Cargo.toml --ignore-rust-version
  cargo doc --locked --no-deps --all-features
)
(
  cd packages/gpui-ce
  cargo test --locked --all-features
  cargo doc --locked --no-deps --all-features
)
cargo doc --manifest-path packages/gpui/Cargo.toml --locked --no-deps
(
  cd packages/dioxus
  cargo test --locked --features brand-icons
  cargo test --locked --features fonts --test styles
  cargo test --locked --no-default-features --lib
  cargo doc --locked --no-deps --features brand-icons,fonts
  cargo check --locked --example gallery --features native-example
  cargo check --locked --example desktop --features desktop-example
  cargo check --locked --lib --target wasm32-unknown-unknown
  cargo check --locked --lib --target wasm32-unknown-unknown --no-default-features
  cargo check --locked --example web --features web-example --target wasm32-unknown-unknown
  for features in none icon-names locale-data default; do
    flags=(--no-default-features)
    if [[ $features != none ]]; then flags+=(--features "$features"); fi
    CARGO_PROFILE_RELEASE_STRIP=symbols cargo run --locked --release --example feature_size "${flags[@]}"
  done
  cargo package --locked
)

# Verify the two unpublished crates against one another as in the release workflow.
workspace=$(mktemp -d)
trap 'rm -rf "$workspace"' EXIT
git archive HEAD packages/gpui-fonts packages/gpui-theme | tar -x -C "$workspace"
cd "$workspace"
printf '%s\n' '[workspace]' 'resolver = "3"' 'members = ["packages/gpui-fonts", "packages/gpui-theme"]' > Cargo.toml
cp packages/gpui-theme/Cargo.lock Cargo.lock
export CARGO_TARGET_DIR="$workspace/target"
cargo package --locked --workspace --all-features
tar -tzf target/package/lumen-gpui-theme-*.crate > theme-files.txt
if grep -E '\.(ttf|woff2)$' theme-files.txt; then
  echo "Bundled fonts must stay in lumen-gpui-fonts." >&2
  exit 1
fi
