// Usage: node compare-tables.mjs <compare-results.json>
// Prints the comparison tables in examples/ai-benchmark/README.md from the summarize-compare.mjs output.
import fs from 'node:fs'

const { arms } = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const phases = ['build', 'grow', 'ledger']
const millions = n => `${(n / 1e6).toFixed(2)}M`
const thousands = n => `${Math.round(n / 1000)}K`
const each = (arm, cell) => phases.map(phase => arms[arm][phase] ? cell(arms[arm][phase]) : '-').join(' / ')

const table = (header, rows) => {
  const all = [header, ...rows]
  const widths = header.map((_, i) => Math.max(...all.map(row => row[i].length)))
  const line = row => `| ${row.map((cell, i) => cell.padEnd(widths[i])).join(' | ')} |`
  return [line(header), `| ${widths.map(w => '-'.repeat(w)).join(' | ')} |`, ...rows.map(line)].join('\n')
}

const usage = Object.keys(arms).map(arm => {
  const sessions = phases.map(phase => arms[arm][phase]).filter(Boolean)
  const total = sessions.reduce((sum, s) => sum + s.usage.usage.total, 0)
  const requests = sessions.reduce((sum, s) => sum + s.usage.requests, 0)
  return [`\`${arm}\``, ...phases.map(phase => {
    const s = arms[arm][phase]
    return s ? `${millions(s.usage.usage.total)}, ${s.usage.requests} req` : '-'
  }), `${millions(total)}, ${requests} req`, each(arm, s => thousands(s.usage.peakContextTokens))]
})

const guidance = Object.keys(arms).map(arm => [
  `\`${arm}\``,
  each(arm, s => s.tools.mcpServers.length ? String(s.tools.mcpCalls) : '-'),
  each(arm, s => s.tools.mcpServers.length ? thousands(s.tools.mcpResultChars) : '-'),
  each(arm, s => String(s.tools.skills.length)),
  each(arm, s => String(s.tools.libraryCliCalls)),
  each(arm, s => String(s.tools.packageReads))
])

const below = cross => Object.entries(cross ?? {}).filter(([, v]) => v.containment < 1).map(([k, v]) => `${k} ${v.containment.toFixed(2)}`).join(', ') || 'none'
const results = Object.keys(arms).map(arm => {
  const team = arms[arm].grow?.drift?.Team
  return [
    `\`${arm}\``,
    each(arm, s => s.summary ? `${s.summary.checksPassed}/${s.summary.checksTotal}` : '?'),
    each(arm, s => String(s.summary?.axeViolationNodes ?? '?')),
    team ? String(Object.values(team).reduce((a, b) => a + b, 0)) : '-',
    below(arms[arm].crossProject),
    each(arm, s => s.vendoredLines ? `${s.code.totalLines - s.vendoredLines} (+${s.vendoredLines})` : String(s.code.totalLines))
  ]
})

console.log(table(['Arm', 'Fieldnote', 'Team page', 'Ledger', 'Total', 'Peak context'], usage))
console.log()
console.log(table(['Arm', 'MCP calls', 'MCP result characters', 'Skills loaded', 'Library CLI calls', 'Package file reads'], guidance))
console.log()
console.log(table(['Arm', 'Checks', 'axe nodes', 'Team-only style values', 'Ledger categories below 1.00', 'Source lines (+ CLI-copied)'], results))
