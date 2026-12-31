#!/usr/bin/env bash
# cspell:words mktemp rustfmt rustup rustdocflags rustsec wasm32
set -euo pipefail

cache="${XDG_CACHE_HOME:-$HOME/.cache}/lumen"
export CARGO_TARGET_DIR="$cache/cargo-target" RUSTUP_TOOLCHAIN=stable
export CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0 RUSTDOCFLAGS='-D warnings'
if [[ $(uname -s) == Darwin ]]; then
  DEVELOPER_DIR=$(node scripts/apple-toolchain.mjs developer-dir)
  export DEVELOPER_DIR
fi

examples=(gpui-theme/examples/showcase gpui-theme/examples/gpui-ce)
crates=(gpui-fonts gpui-theme gpui gpui-ce dioxus "${examples[@]}")

# Names a failed check and how to rerun it, then exits with its status.
report_failure() {
  printf 'Rust check failed: %s (line %s, exit status %s)\n' "$1" "$2" "$3" >&2
  printf 'Reproduce: %s\n' "$4" >&2
  exit "$3"
}

# Runs one Cargo command in a directory and names it on failure. Leading `--env NAME=value`
# pairs set constant variables for this command only. The message holds only the label, line,
# status, those constants and the quoted Cargo arguments, never the inherited environment.
run_cargo() {
  local label=$1 directory=$2 status=0 frame=0 prefix=''
  local -a settings=()
  shift 2
  while [[ ${1:-} == --env ]]; do
    settings+=("$2")
    prefix+="$(printf '%q' "$2") "
    shift 2
  done
  # Report the line of the check itself, not of the crate_cargo wrapper.
  if [[ ${FUNCNAME[1]:-} == crate_cargo ]]; then frame=1; fi
  (cd "$directory" && env ${settings[@]+"${settings[@]}"} cargo "$@") || status=$?
  if ((status)); then
    report_failure "$label" "${BASH_LINENO[frame]}" "$status" \
      "(cd $(printf '%q' "$directory") && ${prefix}cargo$(printf ' %q' "$@"))"
  fi
}

crate_cargo() {
  local crate=$1
  shift
  run_cargo "$crate" "packages/$crate" "$@"
}

if [[ ${1:-} == preflight ]]; then
  cmp packages/gpui/src/ai/state.rs packages/gpui-ce/src/ai/state.rs
  cmp packages/gpui/src/form/state.rs packages/gpui-ce/src/form/state.rs
  node scripts/generate-dioxus-motion-illustrations.mjs --check
  node scripts/generate-dioxus-data-world-map.mjs --check
  for crate in "${crates[@]}"; do
    run_cargo "$crate" . fmt --manifest-path "packages/$crate/Cargo.toml" --check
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

# Clippy and the minimum supported Rust versions. These fail fastest, so the hook runs them
# right after the preflight, before the Swift and workspace checks.
lint() {
  # Keep the feature combinations aligned with gpui-theme.yml and dioxus.yml.
  for crate in "${crates[@]}"; do
    if [[ $crate == gpui-ce ]]; then
      crate_cargo "$crate" clippy --locked --all-targets --all-features -- -D warnings
    else
      crate_cargo "$crate" clippy --locked --all-targets -- -D warnings
    fi
    case "$crate" in
      gpui-theme)
        for feature in fonts icons; do
          crate_cargo "$crate" clippy --locked --all-targets --features "$feature" -- -D warnings
        done
        crate_cargo "$crate" clippy --locked --all-targets --all-features -- -D warnings
        ;;
      dioxus)
        crate_cargo "$crate" clippy --locked --all-targets --features brand-icons,fonts -- -D warnings
        ;;
    esac
    case "$crate" in
      gpui|gpui-ce|dioxus) crate_cargo "$crate" clippy --locked --lib --no-default-features -- -D warnings ;;
    esac
  done

  local minimum flags
  for crate in gpui-theme gpui-ce dioxus; do
    minimum=$(sed -n 's/^rust-version = "\([0-9.]*\)".*/\1/p' "packages/$crate/Cargo.toml")
    test -n "$minimum"
    if [[ $minimum == *.* && $minimum != *.*.* ]]; then minimum="$minimum.0"; fi
    flags=(--all-features)
    if [[ $crate == dioxus ]]; then flags=(--features "brand-icons,fonts"); fi
    crate_cargo "$crate" "+$minimum" check --locked --lib "${flags[@]}"
  done
}

# Tests, documentation, targets, feature sizes and packaging.
tests() {
  for crate in gpui-fonts gpui-theme gpui "${examples[@]}"; do
    crate_cargo "$crate" test --locked
  done
  run_cargo gpui-fonts . package --manifest-path packages/gpui-fonts/Cargo.toml --locked

  crate_cargo gpui-theme test --locked --all-features
  crate_cargo gpui-theme +1.85.0 test --locked --all-features --ignore-rust-version
  crate_cargo gpui-theme +1.85.0 test --locked --manifest-path ../gpui-fonts/Cargo.toml --ignore-rust-version
  crate_cargo gpui-theme doc --locked --no-deps --all-features

  crate_cargo gpui-ce test --locked --all-features
  crate_cargo gpui-ce doc --locked --no-deps --all-features

  run_cargo gpui . doc --manifest-path packages/gpui/Cargo.toml --locked --no-deps

  crate_cargo dioxus test --locked --features brand-icons
  crate_cargo dioxus test --locked --features fonts --test styles
  crate_cargo dioxus test --locked --no-default-features --lib
  crate_cargo dioxus doc --locked --no-deps --features brand-icons,fonts
  crate_cargo dioxus check --locked --example gallery --features native-example
  crate_cargo dioxus check --locked --example desktop --features desktop-example
  crate_cargo dioxus check --locked --lib --target wasm32-unknown-unknown
  crate_cargo dioxus check --locked --lib --target wasm32-unknown-unknown --no-default-features
  crate_cargo dioxus check --locked --example web --features web-example --target wasm32-unknown-unknown
  local features flags
  for features in none icon-names locale-data default; do
    flags=(--no-default-features)
    if [[ $features != none ]]; then flags+=(--features "$features"); fi
    run_cargo "dioxus feature_size" packages/dioxus --env CARGO_PROFILE_RELEASE_STRIP=symbols run --locked --release --example feature_size "${flags[@]}"
  done
  crate_cargo dioxus package --locked

  # Verify the two unpublished crates against one another as in the release workflow.
  workspace=$(mktemp -d)
  trap 'rm -rf "$workspace"' EXIT
  git archive HEAD packages/gpui-fonts packages/gpui-theme | tar -x -C "$workspace"
  cd "$workspace"
  printf '%s\n' '[workspace]' 'resolver = "3"' 'members = ["packages/gpui-fonts", "packages/gpui-theme"]' > Cargo.toml
  cp packages/gpui-theme/Cargo.lock Cargo.lock
  export CARGO_TARGET_DIR="$workspace/target"
  # The workspace is removed on exit, so the rerun is this phase, which rebuilds it from HEAD.
  cargo package --locked --workspace --all-features ||
    report_failure "gpui-fonts and gpui-theme workspace" "$LINENO" "$?" \
      "bash scripts/pre-push-rust.sh tests"
  tar -tzf target/package/lumen-gpui-theme-*.crate > theme-files.txt
  if grep -E '\.(ttf|woff2)$' theme-files.txt; then
    echo "Bundled fonts must stay in lumen-gpui-fonts." >&2
    exit 1
  fi
}

case ${1:-} in
  lint) lint ;;
  tests) tests ;;
  # The complete run, as before the split.
  crates)
    lint
    tests
    ;;
  *)
    echo "Usage: bash scripts/pre-push-rust.sh preflight|lint|tests|crates" >&2
    exit 2
    ;;
esac
