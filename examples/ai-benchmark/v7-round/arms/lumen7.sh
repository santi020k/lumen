# Lumen 7 from this checkout: @santi020k/lumen-core, @santi020k/lumen-react and @santi020k/lumen tarballs packed
# into $BENCH_ROOT/tarballs (any version; one file per package), the MCP server built in $LUMEN_REPO/packages/mcp,
# and every skill in $LUMEN_REPO/skills. Core is pinned with a pnpm override, as harness/compare-arms/lumen.sh does.
source $HERE/arms/lumen-approach.sh
MCP=$BENCH_ROOT/mcp-lumen7.json
# Prints the one tarball for a package name, such as lumen-react for santi020k-lumen-react-7.0.0.tgz.
lumen7_tarball() {
  local matches=($BENCH_ROOT/tarballs/santi020k-$1-[0-9]*.tgz(N))
  if (( ${#matches} != 1 )); then
    print -r -- "Expected one $BENCH_ROOT/tarballs/santi020k-$1-<version>.tgz, found ${#matches}" >&2
    return 1
  fi
  print -r -- $matches[1]
}
arm_prep() {
  local react cli core
  react=$(lumen7_tarball lumen-react)
  cli=$(lumen7_tarball lumen)
  core=$(lumen7_tarball lumen-core)
  # LUMEN7_SNAPSHOT freezes the server and skills for a whole round, so edits to the checkout during a round
  # can't change what later sessions see: <snapshot>/mcp holds an installed @santi020k/lumen-mcp tarball and
  # <snapshot>/skills a copy of the repository skills. Without it, the live checkout is used.
  local mcp_entry skills
  if [ -n "${LUMEN7_SNAPSHOT:-}" ]; then
    mcp_entry=$LUMEN7_SNAPSHOT/mcp/node_modules/@santi020k/lumen-mcp/bin/lumen-mcp.mjs
    skills=$LUMEN7_SNAPSHOT/skills
  else
    mcp_entry=${LUMEN_REPO:?Set LUMEN_REPO to the Lumen checkout}/packages/mcp/bin/lumen-mcp.mjs
    skills=$LUMEN_REPO/skills
  fi
  [ -f ${mcp_entry:h:h}/dist/index.js ] || { print -r -- "No built MCP server at ${mcp_entry:h:h}" >&2; return 1 }
  set_lumen_deps "file:$react" "file:$cli"
  printf 'overrides:\n  "@santi020k/lumen-core": file:%s\n' $core > pnpm-workspace.yaml
  pnpm install --prefer-offline >/dev/null
  mkdir -p .claude
  cp -R $skills .claude/skills
  write_lumen_mcp $MCP $mcp_entry
}
