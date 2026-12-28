#!/usr/bin/env bash
set -euo pipefail
export CI=true

if [[ ${1:-} == compatibility ]]; then
  # A clean tree may have been validated on a different runtime. Key each
  # build and test run by the resolved versions, as the workflow does.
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
      QUALITY_TASK_RUNTIME="$(node --version)-$(pnpm --version)-$(node -p 'process.platform + "/" + process.arch')"
      export QUALITY_TASK_RUNTIME
      tasks=(build test)
      if [[ $version == 22.* ]]; then tasks=(build typecheck test); fi
      pnpm exec turbo run "${tasks[@]}" --filter='!@santi020k/lumen-arkui' --filter='!@santi020k/lumen-playground-harmony' --concurrency=50%
    )
  done
  exit 0
fi

# Only the MCP server and its client need Node 20. Keep pnpm on the workspace runtime.
mcp_node=$(pnpm --silent --package=node@20.20.0 dlx node -p 'process.execPath')
"$mcp_node" packages/mcp/scripts/smoke-package.mjs
LUMEN_VITEST_MAX_WORKERS=4 pnpm run test:web-coverage
(
  # On macOS Firefox can fail to find its profile before Playwright opens a page.
  # Give these two suites private data directories without touching the user's profile.
  if [[ $(uname -s) == Darwin ]]; then
    firefox=$(mktemp -d)
    trap 'rm -rf "$firefox"' EXIT
    mkdir "$firefox/data" "$firefox/cache"
    export MOZ_APP_DATA="$firefox/data" MOZ_LOCAL_APP_DATA="$firefox/cache"
  fi
  pnpm run test:interactions
  pnpm run test:framework-conformance
)
pnpm run test:figma-plugin
pnpm --filter @santi020k/lumen-figma-plugin run package
pnpm --filter @santi020k/lumen-motion run test:browser
pnpm run test:motion
pnpm run check:route-delivery
pnpm run measure:subscribe-form
for suite in a11y editorial product-workflows portable-editorial rendered-audit; do
  pnpm run "test:$suite" --max-failures=1
done
