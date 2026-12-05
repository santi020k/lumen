# Lumen 6 with the lumen-ui skill (.claude/skills), the local Lumen MCP server and the Lumen CLI: the v5 prompt.
APPROACH='Use the installed Lumen UI library, @santi020k/lumen-react, for every UI element it provides; write your own CSS only for page layout. Use the lumen-ui skill and the Lumen MCP tools for setup and component guidance. Do not use any other UI library or CSS framework. The Lumen CLI is installed; you may run pnpm exec lumen.'
MCP=$B/mcp-lumen.json; SOURCES=project; EXTRA_TOOLS=,Skill; SKILL_FLAG=()
EXTRA_ALLOWED=(Skill 'mcp__lumen__*' 'Bash(pnpm exec lumen:*)')
# Local 6.0.0 tarballs packed from the release, the repository skills, and the MCP server built in $LUMEN_REPO.
arm_prep() {
  node -e '
const fs=require("fs");const t=process.argv[1];const p=JSON.parse(fs.readFileSync("package.json","utf8"));
p.dependencies["@santi020k/lumen-react"]=`file:${t}/santi020k-lumen-react-6.0.0.tgz`;
p.devDependencies["@santi020k/lumen"]=`file:${t}/santi020k-lumen-6.0.0.tgz`;
fs.writeFileSync("package.json",JSON.stringify(p,null,2)+"\n")' $B/tarballs
  printf 'overrides:\n  "@santi020k/lumen-core": file:%s/santi020k-lumen-core-6.0.0.tgz\n' $B/tarballs > pnpm-workspace.yaml
  mkdir -p .claude && cp -R ${LUMEN_REPO:?}/skills .claude/skills
  pnpm install --prefer-offline >/dev/null
  printf '{"mcpServers":{"lumen":{"command":"%s","args":["%s/packages/mcp/bin/lumen-mcp.mjs"]}}}\n' "$(command -v node)" $LUMEN_REPO > $B/mcp-lumen.json
}
