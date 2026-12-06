#!/bin/zsh
# Usage: prep-compare.sh <arm> [grow]
# Without a second argument: copies the installed Fieldnote and Ledger bases ($BENCH_DIR/base-fieldnote and
# base-ledger) into $BENCH_DIR/<arm>, runs the arm's arm_prep setup in each, and commits them.
# With grow: copies the finished Fieldnote build into $BENCH_DIR/<arm>/grow and commits it, so the growth
# session starts from the app its own arm built.
set -euo pipefail
B=${BENCH_DIR:?Set BENCH_DIR to the benchmark working directory}
ARM=$1; HERE=${0:A:h}
commit() { git -c user.name=bench -c user.email=bench@example.invalid commit -qm "$1"; }
if [ "${2:-}" = grow ]; then
  [ -e $B/$ARM/grow ] && { echo "exists: $B/$ARM/grow"; exit 1; }
  cp -R $B/$ARM/fieldnote $B/$ARM/grow
  cd $B/$ARM/grow && rm -rf dist && git add -A && commit 'Fieldnote as the build session left it'
  exit 0
fi
arm_prep() { :; }
# Installs an MCP server package once under $BENCH_DIR/mcp-servers and writes its --mcp-config file. Launching it with npx
# each session was too slow under parallel runs: Claude Code gave up on the MUI and Mantine servers before they started.
mcp_local() {
  local pkg=$1 name=$2 entry=$3
  mkdir -p $B/mcp-servers
  [ -f $B/mcp-servers/package.json ] || printf '{"name":"bench-mcp-servers","private":true}\n' > $B/mcp-servers/package.json
  [ -e $B/mcp-servers/node_modules/$entry ] || (cd $B/mcp-servers && pnpm add $pkg >/dev/null)
  printf '{"mcpServers":{"%s":{"command":"%s","args":["%s"]}}}\n' $name "$(command -v node)" $B/mcp-servers/node_modules/$entry > $B/mcp-$name.json
}
source $HERE/compare-arms/$ARM.sh
# With ledger as the second argument, only a fresh Ledger is prepared (to rerun that session after a Fieldnote build).
APPS=(fieldnote ledger); [ "${2:-}" = ledger ] && APPS=(ledger)
for app in $APPS; do
  T=$B/$ARM/$app
  [ -e $T ] && { echo "exists: $T"; exit 1; }
  mkdir -p $T && cp -R $B/base-$app/. $T/
  # Standalone subshells, so set -e stops on the first failing setup command.
  (cd $T; arm_prep)
  (cd $T; git init -q; git add -A; commit fixture)
done
