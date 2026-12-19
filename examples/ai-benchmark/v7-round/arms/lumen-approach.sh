# The approach text both Lumen arms get: harness/compare-arms/lumen.sh, not the "-tools" variant. Only the
# package, skill and MCP server versions differ between lumen6 and lumen7.
APPROACH='Use the installed Lumen UI library, @santi020k/lumen-react, for every UI element it provides; write your own CSS only for page layout. Use the lumen-ui skill and the Lumen MCP tools for setup and component guidance. Do not use any other UI library or CSS framework. The Lumen CLI is installed; you may run pnpm exec lumen.'
# Session settings for both Lumen arms: project settings so .claude/skills loads, the Skill tool, the lumen MCP
# server's tools and the Lumen CLI.
SOURCES=project; EXTRA_TOOLS=,Skill; SKILL_FLAG=()
EXTRA_ALLOWED=(Skill 'mcp__lumen__*' 'Bash(pnpm exec lumen:*)')
# Sets the Lumen package specs in package.json: set_lumen_deps <lumen-react spec> <lumen CLI spec>.
set_lumen_deps() {
  node -e '
const fs = require("fs")
const p = JSON.parse(fs.readFileSync("package.json", "utf8"))
p.dependencies["@santi020k/lumen-react"] = process.argv[1]
p.devDependencies["@santi020k/lumen"] = process.argv[2]
fs.writeFileSync("package.json", JSON.stringify(p, null, 2) + "\n")' "$1" "$2"
}
# Writes the --mcp-config file for a stdio server named lumen, so the tools are mcp__lumen__*.
write_lumen_mcp() {
  printf '{"mcpServers":{"lumen":{"command":"%s","args":["%s"]}}}\n' "$(command -v node)" "$2" > $1
}
