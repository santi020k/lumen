// Usage: BENCH_DIR=… node summarize-compare.mjs <arm>… > compare-results.json
// Combines each arm's three sessions: usage from the transcript (metrics.mjs), host verification,
// files the agent wasn't allowed to change, component source a CLI copied into the app, the Team
// page's style drift, and how much of Ledger's styling Fieldnote already used.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const B = process.env.BENCH_DIR ?? process.cwd()
const here = path.dirname(new URL(import.meta.url).pathname)
const dirs = { build: 'fieldnote', grow: 'grow', ledger: 'ledger' }
const protectedFiles = ['package.json', 'pnpm-workspace.yaml', 'tsconfig.json', 'vite.config.ts', 'index.html', 'src/data.ts']
const lines = file => fs.readFileSync(file, 'utf8').split('\n').filter(line => line.trim()).length
const walk = dir => fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]) : []
// shadcn/ui and Chakra UI copy component source into src/components/ui; it counts as app code but the agent didn't write it.
const vendoredLines = dir => walk(path.join(dir, 'src/components/ui')).filter(f => /\.(tsx?|css)$/.test(f)).reduce((sum, f) => sum + lines(f), 0)
const read = file => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null
const libraryCli = /\b(?:pnpm exec|npx(?: -y)?|pnpm dlx)\s+(?:lumen|shadcn(?:@\S+)?|antd)\b/
// How the agent got its library guidance: MCP server status at start, MCP calls, skills loaded, library CLI commands,
// and reads of installed package files. Only tool names, inputs' paths and result sizes are read from the transcript.
const toolUse = file => {
  const events = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).flatMap(line => { try { return [JSON.parse(line)] } catch { return [] } })
  const init = events.find(e => e.type === 'system' && e.subtype === 'init')
  const names = new Map(); const result = { mcpServers: (init?.mcp_servers ?? []).map(s => `${s.name}:${s.status}`), toolCalls: 0, firstWriteAt: null, mcpCalls: 0, mcpResultChars: 0, mcpTools: {}, skills: [], libraryCliCalls: 0, packageReads: 0 }
  for (const e of events) for (const part of e?.message?.content ?? []) {
    if (part.type === 'tool_use') {
      result.toolCalls++; names.set(part.id, part.name)
      if (result.firstWriteAt === null && (part.name === 'Write' || part.name === 'Edit')) result.firstWriteAt = result.toolCalls
      if (part.name === 'Skill') result.skills.push(String(part.input?.skill ?? part.input?.command ?? ''))
      if (part.name.startsWith('mcp__')) { result.mcpCalls++; const tool = part.name.replace(/^mcp__[^_]+__/, ''); result.mcpTools[tool] = (result.mcpTools[tool] ?? 0) + 1 }
      const input = JSON.stringify(part.input ?? {})
      if (part.name === 'Bash' && libraryCli.test(String(part.input?.command ?? ''))) result.libraryCliCalls++
      if (['Read', 'Grep', 'Glob', 'Bash'].includes(part.name) && input.includes('node_modules')) result.packageReads++
    }
    if (part.type === 'tool_result' && names.get(part.tool_use_id)?.startsWith('mcp__'))
      result.mcpResultChars += (typeof part.content === 'string' ? part.content : JSON.stringify(part.content)).length
  }
  return result
}

const arms = {}
for (const arm of process.argv.slice(2)) {
  arms[arm] = {}
  for (const [phase, dirName] of Object.entries(dirs)) {
    const id = `${arm}-${phase}`
    if (!fs.existsSync(path.join(B, `agent-${id}.jsonl`))) continue
    const usage = JSON.parse(execFileSync('node', [path.join(here, 'metrics.mjs'), id], { encoding: 'utf8', env: { ...process.env, BENCH_DIR: B } }))
    delete usage.modelUsage
    const dir = path.join(B, arm, dirName)
    const verify = read(path.join(B, `verify-${id}`, 'verify.json'))
    const changed = execFileSync('git', ['diff', '--name-only', 'HEAD', '--', ...protectedFiles], { cwd: dir, encoding: 'utf8' }).trim().split('\n').filter(Boolean)
    arms[arm][phase] = {
      usage, tools: toolUse(path.join(B, `agent-${id}.jsonl`)), protectedFilesChanged: changed, vendoredLines: vendoredLines(dir),
      ...(verify ? { build: verify.build, code: verify.code, bundle: verify.bundle, summary: verify.summary, checks: verify.checks, consistency: verify.consistency, drift: verify.drift } : {})
    }
  }
  const fieldnote = path.join(B, `verify-${arm}-build`, 'verify.json')
  const ledger = path.join(B, `verify-${arm}-ledger`, 'verify.json')
  if (fs.existsSync(fieldnote) && fs.existsSync(ledger))
    arms[arm].crossProject = JSON.parse(execFileSync('node', [path.join(here, 'compare-consistency.mjs'), fieldnote, ledger], { encoding: 'utf8' }))
}
console.log(JSON.stringify({ arms }, null, 1))
