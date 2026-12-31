#!/usr/bin/env bash
set -euo pipefail
export CI=true

# Each mode is a separate pre-push step, so a failed suite can be retried alone.
# With no mode, this script runs every suite except compatibility, motion first.
modes=(motion mcp coverage interactions frameworks accessibility)
# The hook runs the motion checks as these separately retryable modes, one at a time.
# `motion` still runs all of them once, with every Playwright motion project in one run.
motion_modes=(motion-primitives motion-chromium motion-mobile-chromium motion-webkit route-delivery subscribe-form)

# On macOS Firefox can fail to find its profile before Playwright opens a page.
# Give the Firefox suites private data directories without touching the user's profile.
firefox_profile() {
  if [[ $(uname -s) == Darwin ]]; then
    firefox=$(mktemp -d)
    trap 'rm -rf "$firefox"' EXIT
    mkdir "$firefox/data" "$firefox/cache"
    export MOZ_APP_DATA="$firefox/data" MOZ_LOCAL_APP_DATA="$firefox/cache"
  fi
}

# Use the same cache key for the compatibility builds and each suite that reads them.
# Resolve it inside the subshell so the selected Node version is already on PATH.
bind_task_runtime() {
  local node_version pnpm_version platform
  node_version=$(node --version)
  pnpm_version=$(pnpm --version)
  platform=$(node -p 'process.platform + "/" + process.arch')
  export QUALITY_TASK_RUNTIME="$node_version-$pnpm_version-$platform"
}

# Runs in a subshell so the Firefox profile and its clean-up stay inside one mode.
run_mode() (
  case $1 in
    # These members never read the shared docs: the primitives serve their own app, route
    # delivery builds a local fixture and the subscribe form measures packed packages.
    motion-primitives|route-delivery|subscribe-form)
      bind_task_runtime
      unset LUMEN_SHARED_DOCS_OUT_DIR
      ;;
    motion|motion-chromium|motion-mobile-chromium|motion-webkit|interactions|interactions-[12]|accessibility|accessibility-[12]|a11y|editorial|product-workflows|portable-editorial|rendered-audit)
      bind_task_runtime
      unset LUMEN_SHARED_DOCS_OUT_DIR
      if directory=$(node scripts/shared-docs-build.mjs dir); then
        export LUMEN_SHARED_DOCS_OUT_DIR="$directory"
        # Keep a cold build outside the Playwright server startup budget.
        node scripts/shared-docs-build.mjs ensure "$directory"
      fi
      ;;
  esac
  case $1 in
    compatibility)
      # A clean tree may have been validated on a different runtime. Key each
      # build and test run by the resolved versions, as the workflow does.
      # `pnpm run validate` builds without a runtime key, so its Turbo outputs may come from
      # another runtime. Both slots therefore always build, even on a validated tree.
      active=$(node -p 'process.versions.node.split(".")[0]')
      for version in 22.23.5 24.24.0; do
        (
          if [[ ${version%%.*} != "$active" ]]; then
            runtime="${NVM_DIR:-$HOME/.nvm}/versions/node/v$version/bin/node"
            if [[ ! -x $runtime ]]; then
              runtime=$(pnpm --silent --package="node@$version" dlx node -p 'process.execPath')
            fi
            export PATH="${runtime%/*}:$PATH"
            test "$(pnpm --silent exec node --version)" = "v$version"
          fi
          bind_task_runtime
          tasks=(build test)
          if [[ $version == 22.* ]]; then tasks=(build typecheck test); fi
          pnpm exec turbo run "${tasks[@]}" --filter='!@santi020k/lumen-arkui' --filter='!@santi020k/lumen-playground-harmony' --concurrency=50%
        )
      done
      ;;
    motion)
      pnpm --filter @santi020k/lumen-motion run test:browser
      pnpm run test:motion
      pnpm run check:route-delivery
      firefox_profile
      pnpm run measure:subscribe-form
      ;;
    motion-primitives)
      pnpm --filter @santi020k/lumen-motion run test:browser
      ;;
    motion-chromium|motion-mobile-chromium|motion-webkit)
      # The hook runs every member even after a failure, so each keeps its own traces.
      pnpm run test:motion --project="${1#motion-}" --output="test-results/motion-${1#motion-}"
      ;;
    route-delivery)
      pnpm run check:route-delivery
      ;;
    subscribe-form)
      firefox_profile
      pnpm run measure:subscribe-form
      ;;
    mcp)
      # Only the MCP server and its client need Node 20. Keep pnpm on the workspace runtime.
      mcp_node=$(pnpm --silent --package=node@20.20.0 dlx node -p 'process.execPath')
      "$mcp_node" packages/mcp/scripts/smoke-package.mjs
      ;;
    coverage)
      # A focused retry also works before the workspace build.
      pnpm exec turbo run build --filter=@santi020k/lumen-core
      # Follow the local Vitest worker limit. Only the dedicated CI runner forces four.
      pnpm run test:web-coverage
      ;;
    interactions-1|interactions-2)
      firefox_profile
      pnpm run test:interactions --shard="${1#interactions-}/2"
      ;;
    interactions)
      firefox_profile
      pnpm run test:interactions
      ;;
    frameworks)
      (
        firefox_profile
        pnpm run test:framework-conformance
      )
      pnpm run test:figma-plugin
      pnpm --filter @santi020k/lumen-figma-plugin run package
      ;;
    accessibility-1|accessibility-2)
      pnpm run test:a11y --shard="${1#accessibility-}/2"
      if [[ $1 == accessibility-1 ]]; then
        for suite in editorial product-workflows portable-editorial rendered-audit; do
          pnpm run "test:$suite" --project=chromium
        done
      fi
      ;;
    a11y|editorial|product-workflows|portable-editorial|rendered-audit)
      pnpm run "test:$1" --max-failures=1
      ;;
    accessibility)
      for suite in a11y editorial product-workflows portable-editorial rendered-audit; do
        pnpm run "test:$suite" --max-failures=1
      done
      ;;
    *)
      echo "Unknown pre-push-web.sh mode: $1" >&2
      exit 2
      ;;
  esac
)

if (($# > 1)); then
  echo "Usage: bash scripts/pre-push-web.sh [compatibility|${modes[*]}|${motion_modes[*]}|interactions-{1,2}|accessibility-{1,2}|a11y|editorial|product-workflows|portable-editorial|rendered-audit]" >&2
  exit 2
fi

if (($# == 1)); then
  run_mode "$1"
else
  for mode in "${modes[@]}"; do run_mode "$mode"; done
fi
