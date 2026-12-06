# Material UI 9 with the official MUI MCP server (free docs tools only) and the four skills of its Claude Code plugin.
APPROACH='Use Material UI, the installed @mui/material with @mui/icons-material for icons, for every UI element it provides; write your own CSS only for page layout. Use the Material UI skills and the MUI MCP tools for component guidance. Do not use any other UI library or CSS framework.'
# The MUI server loads its docs catalog from a hosted backend that takes 30 to 60 seconds to start when idle; until it
# answers, the server misses Claude Code's connection window. Wake the backend before each session.
curl -s -o /dev/null -m 120 https://chat-backend.mui.com/v1/public/packages/list || true
MCP=$B/mcp-mui.json; SOURCES=project; EXTRA_TOOLS=,Skill; SKILL_FLAG=()
EXTRA_ALLOWED=(Skill 'mcp__mui__*')
arm_prep() {
  pnpm add @mui/material@9.6.0 @mui/icons-material@9.6.0 @emotion/react @emotion/styled @fontsource/roboto >/dev/null
  mkdir -p .claude/skills && for s in material-ui-nextjs material-ui-styling material-ui-tailwind material-ui-theming; do cp -R ${BENCH_VENDOR:?}/mui_material-ui/skills/$s .claude/skills/; done
  mcp_local @mui/mcp@0.1.11 mui @mui/mcp/stdio.js
}
