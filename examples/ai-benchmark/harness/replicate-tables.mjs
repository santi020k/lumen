// Usage: node replicate-tables.mjs <replicate-results.json>
// Prints the replicate round's tables in examples/ai-benchmark/README.md: for each approach, the median and the
// lowest–highest value of each measure across runs, then each run's totals.
import fs from 'node:fs'

const { replicates } = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const runs = Object.values(replicates)
const arms = Object.keys(runs[0])
const phases = ['build', 'grow', 'ledger']
const sum = (arm, value) => phases.reduce((total, phase) => total + (value(arm[phase]) ?? 0), 0)
const median = values => {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = sorted.length >> 1
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}
const millions = n => `${(n / 1e6).toFixed(2)}M`
const thousands = n => `${Math.round(n / 1000)}K`
const whole = n => String(Math.round(n))
const range = (values, format) => `${format(median(values))} (${format(Math.min(...values))}–${format(Math.max(...values))})`
const teamOnly = arm => Object.values(arm.grow?.drift?.Team ?? {}).reduce((a, b) => a + b, 0)
const ledgerBelow = arm => Object.values(arm.crossProject ?? {}).filter(v => v.containment < 1).length

const measures = [
  ['Total tokens', arm => sum(arm, s => s?.usage?.usage?.total), millions],
  ['Fieldnote tokens', arm => arm.build?.usage?.usage?.total ?? 0, millions],
  ['Team page tokens', arm => arm.grow?.usage?.usage?.total ?? 0, millions],
  ['Ledger tokens', arm => arm.ledger?.usage?.usage?.total ?? 0, millions],
  ['Model requests', arm => sum(arm, s => s?.usage?.requests), whole],
  ['Agent minutes', arm => sum(arm, s => s?.usage?.durationMs) / 60000, n => n.toFixed(1)],
  ['CLI cost estimate', arm => sum(arm, s => s?.usage?.costUsd), n => `$${n.toFixed(2)}`],
  ['Peak context', arm => Math.max(...phases.map(phase => arm[phase]?.usage?.peakContextTokens ?? 0)), thousands],
  ['MCP calls', arm => sum(arm, s => s?.tools?.mcpCalls), whole],
  ['MCP result characters', arm => sum(arm, s => s?.tools?.mcpResultChars), thousands],
  ['Package file reads', arm => sum(arm, s => s?.tools?.packageReads), whole],
  ['Checks passed (of 48)', arm => sum(arm, s => s?.summary?.checksPassed), whole],
  ['axe violation nodes', arm => sum(arm, s => s?.summary?.axeViolationNodes), whole],
  ['Team-only style values', teamOnly, whole],
  ['Ledger categories below 1.00', ledgerBelow, whole],
  ['Source lines (no CLI copies)', arm => sum(arm, s => (s?.code?.totalLines ?? 0) - (s?.vendoredLines ?? 0)), whole],
  ['Fieldnote JS, gzip', arm => arm.build?.bundle?.jsGzipBytes ?? 0, thousands]
]

const table = (header, rows) => {
  const all = [header, ...rows]
  const widths = header.map((_, i) => Math.max(...all.map(row => row[i].length)))
  const line = row => `| ${row.map((cell, i) => cell.padEnd(widths[i])).join(' | ')} |`
  return [line(header), `| ${widths.map(w => '-'.repeat(w)).join(' | ')} |`, ...rows.map(line)].join('\n')
}

console.log(table(['Median (lowest–highest)', ...arms], measures.map(([name, value, format]) => [name, ...arms.map(arm => range(runs.map(run => value(run[arm])), format))])))
console.log()
console.log(table(['Approach', ...Object.keys(replicates)], arms.map(arm => [arm, ...runs.map(run => {
  const a = run[arm]
  return `${millions(sum(a, s => s?.usage?.usage?.total))}, ${sum(a, s => s?.summary?.checksPassed)}/48, axe ${sum(a, s => s?.summary?.axeViolationNodes)}`
})])))
