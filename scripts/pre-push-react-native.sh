#!/usr/bin/env bash
# cspell:words mktemp
set -euo pipefail
export CI=1

pnpm run check:harmony-bundle

# The CI canary replaces workspace links with packed archives. Run that script
# inside a disposable copy so local development always keeps its original links.
mkdir -p .cache
stage=$(mktemp -d "$PWD/.cache/pre-push-expo.XXXXXXXX")
cleanup() {
  if [[ -n ${expo_pid:-} ]]; then
    kill "$expo_pid" 2>/dev/null || true
    wait "$expo_pid" 2>/dev/null || true
  fi
  rm -rf "$stage"
}
trap cleanup EXIT

app=apps/playground-react-native
mkdir -p "$stage/scripts" "$stage/$app/node_modules/@santi020k"
cp scripts/prepare-packed-react-native-canary.mjs "$stage/scripts/"
ln -s "$PWD/packages" "$stage/packages"
ln -s "$PWD/apps/docs" "$stage/apps/docs"
git archive HEAD "$app" | tar -x -C "$stage"
for dependency in "$PWD/$app/node_modules/"*; do
  if [[ ${dependency##*/} != @santi020k ]]; then
    ln -s "$dependency" "$stage/$app/node_modules/"
  fi
done
node "$stage/scripts/prepare-packed-react-native-canary.mjs"

port=$(node -e 'const server = require("node:net").createServer()
server.listen(0, "127.0.0.1", () => { console.log(server.address().port); server.close() })')
export LUMEN_REACT_NATIVE_URL="http://127.0.0.1:$port/"
(
  cd "$stage/$app"
  exec node node_modules/expo/bin/cli start --web --localhost --port "$port"
) > "$stage/expo.log" 2>&1 &
expo_pid=$!
for _ in {1..60}; do
  kill -0 "$expo_pid" 2>/dev/null || break
  curl --max-time 3 --fail --silent "$LUMEN_REACT_NATIVE_URL" >/dev/null && break
  sleep 2
done
if ! kill -0 "$expo_pid" 2>/dev/null || ! curl --max-time 5 --fail --silent "$LUMEN_REACT_NATIVE_URL" >/dev/null; then
  tail -100 "$stage/expo.log" >&2
  exit 1
fi
LUMEN_REQUIRE_PACKED=1 node "$stage/$app/scripts/test-component-accessibility.mjs"
pnpm run playground:react-native:capture
pnpm --filter @santi020k/lumen-docs exec node --experimental-strip-types \
  scripts/sync-native-component-captures.mjs --compare --platform=react-native --source=default --tolerance=0.06
