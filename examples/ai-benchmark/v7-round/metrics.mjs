// Usage: node metrics.mjs <runDir> <arm>   (prints JSON; run-round.sh saves it as <runDir>/metrics-<arm>.json)
// Per-session usage from the stream-json transcript <runDir>/agent-<arm>.jsonl and <runDir>/agent-<arm>.done.
// Token totals come from the final result event, which totals every model request. Peak context is the largest
// single request: uncached input, cache writes and cache reads. Only tool names, inputs and result sizes are read.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const libraryCli = /\b(?:pnpm exec|npx(?: -y)?|pnpm dlx)\s+lumen\b/u
const resultText = content => typeof content === 'string' ? content : JSON.stringify(content ?? '')

export function sessionMetrics(transcript, doneFile) {
  const events = fs.readFileSync(transcript, 'utf8').split('\n').filter(Boolean).flatMap(line => { try { return [JSON.parse(line)] } catch { return [] } })
  const init = events.find(e => e.type === 'system' && e.subtype === 'init')
  const result = events.findLast(e => e.type === 'result') ?? {}
  const u = result.usage ?? {}
  const requests = new Map()
  const tools = {}
  const names = new Map()
  const mcpByTool = {}
  const skills = []
  const bash = []
  const nodeModules = { calls: 0, filesRead: new Set(), resultChars: 0 }
  const nodeModulesIds = new Set()
  let toolCalls = 0
  let firstWriteAt = null
  let libraryCliCalls = 0
  for (const e of events) {
    const m = e.message
    if (e.type === 'assistant' && m?.usage && m.id) requests.set(m.id, m.usage)
    for (const part of m?.content ?? []) {
      if (part.type === 'tool_use') {
        toolCalls++
        tools[part.name] = (tools[part.name] ?? 0) + 1
        names.set(part.id, part.name)
        if (firstWriteAt === null && (part.name === 'Write' || part.name === 'Edit')) firstWriteAt = toolCalls
        if (part.name === 'Skill') skills.push(String(part.input?.skill ?? part.input?.command ?? ''))
        if (part.name.startsWith('mcp__')) {
          const tool = part.name.replace(/^mcp__[^_]+__/u, '')
          mcpByTool[tool] ??= { calls: 0, resultChars: 0 }
          mcpByTool[tool].calls++
        }
        if (part.name === 'Bash') {
          const command = String(part.input?.command ?? '')
          bash.push(command.slice(0, 160))
          if (libraryCli.test(command)) libraryCliCalls++
        }
        const input = JSON.stringify(part.input ?? {})
        if (['Read', 'Grep', 'Glob', 'Bash'].includes(part.name) && input.includes('node_modules')) {
          nodeModules.calls++
          nodeModulesIds.add(part.id)
          if (part.name === 'Read') nodeModules.filesRead.add(part.input?.file_path)
        }
      }
      if (part.type === 'tool_result') {
        const name = names.get(part.tool_use_id) ?? ''
        const chars = resultText(part.content).length
        if (name.startsWith('mcp__')) mcpByTool[name.replace(/^mcp__[^_]+__/u, '')].resultChars += chars
        if (nodeModulesIds.has(part.tool_use_id)) nodeModules.resultChars += chars
      }
    }
  }
  const contexts = [...requests.values()].map(r => (r.input_tokens ?? 0) + (r.cache_creation_input_tokens ?? 0) + (r.cache_read_input_tokens ?? 0))
  const done = doneFile && fs.existsSync(doneFile) ? fs.readFileSync(doneFile, 'utf8') : ''
  const mcpCalls = Object.values(mcpByTool).reduce((total, t) => total + t.calls, 0)
  return {
    subtype: result.subtype ?? null, isError: result.is_error ?? null,
    exitCode: Number(/exit=(\d+)/u.exec(done)?.[1] ?? Number.NaN), wallSeconds: Number(/seconds=(\d+)/u.exec(done)?.[1] ?? Number.NaN),
    durationMs: result.duration_ms ?? null, apiDurationMs: result.duration_api_ms ?? null,
    costUsd: result.total_cost_usd ?? null, turns: result.num_turns ?? null,
    permissionDenials: result.permission_denials?.length ?? 0,
    tokens: {
      total: (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.output_tokens ?? 0),
      uncachedInput: u.input_tokens ?? 0, cacheWrites: u.cache_creation_input_tokens ?? 0, cacheReads: u.cache_read_input_tokens ?? 0, output: u.output_tokens ?? 0
    },
    modelRequests: requests.size,
    peakContext: Math.max(0, ...contexts),
    meanContext: contexts.length ? Math.round(contexts.reduce((a, b) => a + b, 0) / contexts.length) : 0,
    contextPerRequest: contexts,
    toolCalls, firstWriteAt, tools,
    mcp: { calls: mcpCalls, resultChars: Object.values(mcpByTool).reduce((total, t) => total + t.resultChars, 0), byTool: mcpByTool },
    skillLoads: skills.length, skills,
    nodeModules: { calls: nodeModules.calls, filesRead: [...nodeModules.filesRead].length, resultChars: nodeModules.resultChars },
    libraryCliCalls, bashCommands: bash,
    init: init ? {
      model: init.model, claudeCodeVersion: init.claude_code_version, permissionMode: init.permissionMode,
      mcpServers: (init.mcp_servers ?? []).map(s => `${s.name}:${s.status}`), tools: init.tools?.length ?? 0,
      skills: init.skills ?? null, slashCommands: init.slash_commands?.length ?? null
    } : null,
    modelUsage: result.modelUsage ?? null
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [runDir, arm] = process.argv.slice(2)
  if (!runDir || !arm) {
    console.error('Usage: node metrics.mjs <runDir> <arm>')
    process.exit(1)
  }
  const metrics = sessionMetrics(path.join(runDir, `agent-${arm}.jsonl`), path.join(runDir, `agent-${arm}.done`))
  console.log(JSON.stringify({ run: path.basename(runDir), arm, ...metrics }, null, 1))
}
