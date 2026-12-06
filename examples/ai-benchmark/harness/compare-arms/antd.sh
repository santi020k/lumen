# Ant Design 6 with the official Ant Design CLI: its offline MCP server, and the skill and CLAUDE.md that `antd setup` writes.
APPROACH='Use Ant Design, the installed antd package, for every UI element it provides; write your own CSS only for page layout. Use the antd skill and the Ant Design MCP tools for component guidance. Do not use any other UI library or CSS framework. The Ant Design CLI is installed; you may run pnpm exec antd.'
MCP=$B/mcp-antd.json; SOURCES=project; EXTRA_TOOLS=,Skill; SKILL_FLAG=()
EXTRA_ALLOWED=(Skill 'mcp__antd__*' 'Bash(pnpm exec antd:*)')
arm_prep() {
  pnpm add antd@6.7.2 >/dev/null
  pnpm add -D @ant-design/cli@6.7.2 >/dev/null
  pnpm exec antd setup --client claude --mode both < /dev/null
  # --strict-mcp-config ignores the project's .mcp.json, so the same server is passed with --mcp-config.
  printf '{"mcpServers":{"antd":{"command":"npx","args":["-y","@ant-design/cli@6.7.2","mcp"]}}}\n' > $B/mcp-antd.json
}
