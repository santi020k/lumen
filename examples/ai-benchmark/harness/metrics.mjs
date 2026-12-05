// Usage: node metrics.mjs <arm>  -> prints JSON usage metrics from agent-<arm>.jsonl
import fs from 'node:fs'
const B = process.env.BENCH_DIR ?? process.cwd()
const arm = process.argv[2]
const lines = fs.readFileSync(`${B}/agent-${arm}.jsonl`, 'utf8').trim().split('\n').map(l => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean)
const seen = new Set(); let peak = 0; let requests = 0; const tools = {}; const readPaths = new Set(); let readCalls = 0
for (const e of lines) {
  if (e.type !== 'assistant' || !e.message) continue
  const m = e.message
  if (m.usage && !seen.has(m.id)) {
    seen.add(m.id); requests++
    const u = m.usage; const ctx = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0)
    if (ctx > peak) peak = ctx
  }
  for (const c of m.content || []) if (c.type === 'tool_use') {
    tools[c.name] = (tools[c.name] || 0) + 1
    if (c.name === 'Read') { readCalls++; readPaths.add(c.input?.file_path) }
  }
}
const r = lines.find(e => e.type === 'result') || {}
const u = r.usage || {}
const total = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.output_tokens || 0)
const nm = [...readPaths].filter(p => p && p.includes('node_modules')).length
console.log(JSON.stringify({ arm, subtype: r.subtype, isError: r.is_error, numTurns: r.num_turns, durationMs: r.duration_ms, costUsd: r.total_cost_usd,
  usage: { input: u.input_tokens, cacheCreate: u.cache_creation_input_tokens, cacheRead: u.cache_read_input_tokens, output: u.output_tokens, thinking: u.output_tokens_details?.thinking_tokens, total, uncachedInput: (u.input_tokens||0)+(u.cache_creation_input_tokens||0) },
  requests, peakContextTokens: peak, toolCalls: Object.values(tools).reduce((a, b) => a + b, 0), tools, readCalls, uniqueFilesRead: readPaths.size, nodeModulesFilesRead: nm,
  modelUsage: r.modelUsage }, null, 1))
