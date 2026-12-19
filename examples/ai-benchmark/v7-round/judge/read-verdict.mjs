// Usage: node judge/read-verdict.mjs <judge.jsonl> <out.json> <reviewDir>
// Takes the judge's JSON answer from the transcript's result event, checks its shape against the letter folders in
// <reviewDir> (the folder the judge session ran in), and audits file access: every Read and Glob path must be inside
// <reviewDir>. Writes <out.json> with the verdict, its problems, warnings and the audit. The verdict is usable when it
// parses, has every letter with six whole-number scores from 1 to 10, ranks every letter once, and the judge opened
// nothing outside its folder; otherwise the script exits 1.
import fs from 'node:fs'
import path from 'node:path'

const [transcript, out, reviewDir] = process.argv.slice(2)
if (!transcript || !out || !reviewDir) {
  console.error('Usage: node judge/read-verdict.mjs <judge.jsonl> <out.json> <reviewDir>')
  process.exit(1)
}
const criteria = ['visualPolish', 'layoutHierarchy', 'consistency', 'mobile', 'darkMode', 'specCompleteness']
const root = fs.realpathSync(reviewDir)
const letters = fs.readdirSync(root).filter(name => /^[A-Z]$/u.test(name) && fs.statSync(path.join(root, name)).isDirectory()).sort()
const events = fs.readFileSync(transcript, 'utf8').split('\n').filter(Boolean).flatMap(line => { try { return [JSON.parse(line)] } catch { return [] } })
const init = events.find(e => e.type === 'system' && e.subtype === 'init')
const result = events.findLast(e => e.type === 'result')

// File access audit. Paths are resolved against the review folder, where the session ran.
const inside = file => {
  const resolved = path.resolve(root, file)
  let real = resolved
  try { real = fs.realpathSync(resolved) } catch { /* a path that doesn't exist is judged by its text */ }
  return real === root || real.startsWith(`${root}${path.sep}`)
}
const tools = {}
const outside = []
const imagesRead = Object.fromEntries(letters.map(letter => [letter, new Set()]))
for (const e of events) {
  for (const part of e.message?.content ?? []) {
    if (part.type !== 'tool_use') continue
    tools[part.name] = (tools[part.name] ?? 0) + 1
    const target = part.name === 'Read' ? part.input?.file_path : part.name === 'Glob' ? part.input?.path ?? '.' : null
    if (part.name === 'Glob' && /(^|\/)\.\.(\/|$)|^\//u.test(String(part.input?.pattern ?? ''))) outside.push(`Glob pattern ${part.input.pattern}`)
    if (target === null || target === undefined) continue
    if (!inside(String(target))) outside.push(`${part.name} ${target}`)
    const relative = path.relative(root, path.resolve(root, String(target))).split(path.sep)
    if (part.name === 'Read' && relative.length === 2 && relative[1].endsWith('.png') && imagesRead[relative[0]]) imagesRead[relative[0]].add(relative[1])
  }
}
const coverage = Object.fromEntries(letters.map(letter => {
  const available = fs.readdirSync(path.join(root, letter)).filter(name => name.endsWith('.png')).length
  return [letter, `${imagesRead[letter].size}/${available}`]
}))

// The answer: the result text, with a Markdown fence or surrounding prose tolerated and reported.
const problems = []
const warnings = []
const text = String(result?.result ?? '')
let verdict = null
try {
  verdict = JSON.parse(text)
} catch {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start >= 0 && end > start) {
    try {
      verdict = JSON.parse(text.slice(start, end + 1))
      warnings.push('The answer had text around the JSON object')
    } catch { /* reported below */ }
  }
}
if (!verdict) problems.push(result ? 'The answer is not JSON' : 'The transcript has no result event')
else {
  for (const letter of letters) {
    const app = verdict.apps?.[letter]
    if (!app) {
      problems.push(`No entry for ${letter}`)
      continue
    }
    for (const name of criteria) {
      const score = app.scores?.[name]
      if (!Number.isInteger(score) || score < 1 || score > 10) problems.push(`${letter}.${name} is ${JSON.stringify(score)}, not a whole number from 1 to 10`)
    }
    if (typeof app.rationale !== 'string' || app.rationale.trim() === '') problems.push(`${letter} has no rationale`)
  }
  const extra = Object.keys(verdict.apps ?? {}).filter(letter => !letters.includes(letter))
  if (extra.length) problems.push(`Entries for letters that don't exist: ${extra.join(', ')}`)
  const ranking = Array.isArray(verdict.ranking) ? verdict.ranking : []
  if (ranking.length !== letters.length || [...ranking].sort().join() !== letters.join()) problems.push(`The ranking is not every letter once: ${JSON.stringify(verdict.ranking)}`)
  if (!letters.includes(verdict.best)) problems.push(`best is ${JSON.stringify(verdict.best)}, not a letter`)
  else if (ranking[0] && ranking[0] !== verdict.best) problems.push(`best (${verdict.best}) is not first in the ranking (${ranking[0]})`)
}
for (const letter of letters) {
  const [read, available] = coverage[letter].split('/').map(Number)
  if (read < available) warnings.push(`The judge read ${read} of ${available} screenshots of ${letter}`)
}

const report = {
  usable: verdict !== null && problems.length === 0 && outside.length === 0,
  verdict,
  problems,
  warnings,
  audit: {
    reviewDir: root, outsideReads: outside, tools, screenshotsRead: coverage,
    permissionDenials: result?.permission_denials?.map(d => `${d.tool_name} ${JSON.stringify(d.tool_input ?? {}).slice(0, 160)}`) ?? []
  },
  session: {
    model: init?.model ?? null, claudeCodeVersion: init?.claude_code_version ?? null, mcpServers: init?.mcp_servers ?? null,
    tools: init?.tools ?? null, subtype: result?.subtype ?? null, costUsd: result?.total_cost_usd ?? null,
    turns: result?.num_turns ?? null, durationMs: result?.duration_ms ?? null
  }
}
fs.writeFileSync(out, `${JSON.stringify(report, null, 1)}\n`)
console.log(`verdict ${verdict ? 'parsed' : 'missing'}, ${report.usable ? 'usable' : 'not usable'}; ${problems.length} problems, ${warnings.length} warnings, ${outside.length} reads outside the review folder; screenshots read ${Object.entries(coverage).map(([l, c]) => `${l} ${c}`).join(', ')}`)
for (const line of [...problems, ...outside.map(o => `outside: ${o}`), ...warnings.map(w => `warning: ${w}`)]) console.log(`- ${line}`)
process.exit(report.usable ? 0 : 1)
