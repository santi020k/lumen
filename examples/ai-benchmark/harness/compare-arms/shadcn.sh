# shadcn/ui 4.24.1 (Base UI, Tailwind CSS 4) with its official skill and MCP server.
SHADCN_APPROACH='Use shadcn/ui for every UI element it provides, styled with Tailwind CSS; write your own CSS only for page layout. The project is already initialized for shadcn/ui (components.json, Tailwind CSS 4, Base UI); add components with the shadcn CLI, which may add the npm packages they need to package.json.'
APPROACH="$SHADCN_APPROACH Use the shadcn skill and the shadcn MCP tools for component guidance. Do not use any other UI library."
MCP=$B/mcp-shadcn.json; SOURCES=project; EXTRA_TOOLS=,Skill; SKILL_FLAG=()
# The skill's own allowed-tools run the CLI through npx or pnpm dlx at @latest (4.24.1 on the run date).
EXTRA_ALLOWED=(Skill 'mcp__shadcn__*' 'Bash(pnpm exec shadcn:*)' 'Bash(npx shadcn@latest:*)' 'Bash(pnpm dlx shadcn@latest:*)')
SHADCN_SKILLS=1
# Scaffolded the way the shadcn Vite guide does: Tailwind's Vite plugin, an @ alias, then shadcn init with Base UI.
arm_prep() {
  pnpm add tailwindcss@4.3.5 @tailwindcss/vite@4.3.5 >/dev/null
  pnpm add -D @types/node shadcn@4.24.1 >/dev/null
  node -e 'const fs=require("fs");const t=JSON.parse(fs.readFileSync("tsconfig.json","utf8"));t.compilerOptions.paths={"@/*":["./src/*"]};fs.writeFileSync("tsconfig.json",JSON.stringify(t,null,2)+"\n")'
  cat > vite.config.ts <<'V'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } }
})
V
  printf '@import "tailwindcss";\n' > src/index.css
  sed -i '' "s#import { App } from './App'#import { App } from './App'\nimport './index.css'#" src/main.tsx
  pnpm exec shadcn init -b base -p nova -y --no-monorepo < /dev/null
  if [ -n "${SHADCN_SKILLS:-}" ]; then mkdir -p .claude/skills && cp -R ${BENCH_VENDOR:?}/shadcn-ui_ui/skills/. .claude/skills/; fi
  printf '{"mcpServers":{"shadcn":{"command":"npx","args":["-y","shadcn@4.24.1","mcp"]}}}\n' > $B/mcp-shadcn.json
}
