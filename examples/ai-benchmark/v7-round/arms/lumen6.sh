# Lumen 6 as a consumer gets it from npm today: @santi020k/lumen-react 6.1.0 with the @santi020k/lumen-core it
# depends on as published, the @santi020k/lumen 6.1.0 CLI, the @santi020k/lumen-mcp 6.1.0 server installed locally,
# and the lumen-ui, lumen-review and lumen-migrate skills from git tag v6.1.0.
source $HERE/arms/lumen-approach.sh
MCP=$BENCH_ROOT/mcp-lumen6.json
LUMEN6_VERSION=6.1.0
arm_prep() {
  set_lumen_deps $LUMEN6_VERSION $LUMEN6_VERSION
  pnpm install --prefer-offline >/dev/null
  mkdir -p .claude
  git -C ${LUMEN_REPO:?Set LUMEN_REPO to the Lumen checkout} archive v$LUMEN6_VERSION \
    skills/lumen-ui skills/lumen-review skills/lumen-migrate | tar -x -C .claude
  # Installed once per BENCH_ROOT, as prep-compare.sh's mcp_local does: npx under parallel sessions was too slow.
  local servers=$BENCH_ROOT/mcp-servers/lumen6
  local entry=$servers/node_modules/@santi020k/lumen-mcp/bin/lumen-mcp.mjs
  mkdir -p $servers
  [ -f $servers/package.json ] || printf '{"name":"bench-mcp-lumen6","private":true}\n' > $servers/package.json
  [ -e $entry ] || (cd $servers && pnpm add @santi020k/lumen-mcp@$LUMEN6_VERSION >/dev/null)
  write_lumen_mcp $MCP $entry
}
