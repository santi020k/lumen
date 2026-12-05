# Mantine 9 with its official Claude Code plugin (mantinedev/skills): nine skills and the Mantine MCP server.
# --strict-mcp-config would drop a plugin's server, so the plugin's skills are copied and its server passed directly.
APPROACH='Use Mantine, the installed @mantine/core, @mantine/hooks and @mantine/notifications packages, for every UI element they provide; write your own CSS only for page layout. Use the Mantine skills and the Mantine MCP tools for component guidance. Do not use any other UI library or CSS framework.'
MCP=$B/mcp-mantine.json; SOURCES=project; EXTRA_TOOLS=,Skill; SKILL_FLAG=()
EXTRA_ALLOWED=(Skill 'mcp__mantine__*')
arm_prep() {
  pnpm add @mantine/core@9.9.0 @mantine/hooks@9.9.0 @mantine/notifications@9.9.0 >/dev/null
  pnpm add -D postcss postcss-preset-mantine postcss-simple-vars >/dev/null
  cat > postcss.config.cjs <<'P'
module.exports = {
  plugins: {
    'postcss-preset-mantine': {},
    'postcss-simple-vars': {
      variables: {
        'mantine-breakpoint-xs': '36em',
        'mantine-breakpoint-sm': '48em',
        'mantine-breakpoint-md': '62em',
        'mantine-breakpoint-lg': '75em',
        'mantine-breakpoint-xl': '88em'
      }
    }
  }
}
P
  mkdir -p .claude/skills && cp -R ${BENCH_VENDOR:?}/mantinedev_skills/skills/. .claude/skills/
  mcp_local @mantine/mcp-server@9.9.0 mantine @mantine/mcp-server/bin/mcp-server.cjs
}
