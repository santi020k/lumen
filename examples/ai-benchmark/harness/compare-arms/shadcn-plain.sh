# Control: shadcn/ui set up exactly as the shadcn arm, but with no skill and no MCP server, so the agent relies on
# what the model already knows about shadcn/ui and on the CLI.
source $HERE/compare-arms/shadcn.sh
APPROACH="$SHADCN_APPROACH Do not use any other UI library."
MCP=$B/mcp-empty.json; SOURCES=""; EXTRA_TOOLS=""; SKILL_FLAG=(--disable-slash-commands)
EXTRA_ALLOWED=('Bash(pnpm exec shadcn:*)' 'Bash(npx shadcn@latest:*)' 'Bash(pnpm dlx shadcn@latest:*)')
SHADCN_SKILLS=
