import { readFileSync } from 'node:fs'
const [file] = process.argv.slice(2)
const lines = readFileSync(file, 'utf8').split('\n').filter(Boolean)
const uses = new Map()
const rows = []
for (const line of lines) {
  let event
  try { event = JSON.parse(line) } catch { continue }
  const content = event?.message?.content
  if (!Array.isArray(content)) continue
  for (const part of content) {
    if (part.type === 'tool_use') uses.set(part.id, { name: part.name, input: JSON.stringify(part.input).slice(0, 110) })
    if (part.type === 'tool_result') {
      const text = typeof part.content === 'string' ? part.content : JSON.stringify(part.content)
      const use = uses.get(part.tool_use_id) ?? { name: '?', input: '' }
      rows.push({ chars: text.length, ...use })
    }
  }
}
rows.sort((a, b) => b.chars - a.chars)
const byTool = {}
for (const r of rows) byTool[r.name] = (byTool[r.name] ?? 0) + r.chars
console.log(JSON.stringify(byTool, null, 1))
for (const r of rows.slice(0, 15)) console.log(r.chars, r.name, r.input)
