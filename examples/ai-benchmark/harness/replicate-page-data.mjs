// Usage: node replicate-page-data.mjs <out-dir>
// Writes the comparison page's datasets as {rows, meta} JSON files: one row per session, every failed check, axe
// violation and overflow, Ledger's style match, the libraries, the apps, the first comparison round and the pilot.
// Reads replicate-results.json, apps/replicates/<run>/verify-*.json, compare-results.json and results.json.
import fs from 'node:fs'
import path from 'node:path'

const outDir = process.argv[2]
if (!outDir) {
  console.error('Usage: node replicate-page-data.mjs <out-dir>')
  process.exit(1)
}
const here = path.join(path.dirname(new URL(import.meta.url).pathname), '..')
const code = fs.readFileSync(new URL(import.meta.url), 'utf8')
const read = file => JSON.parse(fs.readFileSync(path.join(here, file), 'utf8'))

const libraries = [
  { arm: 'lumen-tools', library: 'Lumen', version: '6.0.0', tooling: 'lumen-ui skill, Lumen MCP server, Lumen CLI', alias: 'Lumen', genericTooling: 'Its own skill, MCP server and CLI' },
  { arm: 'shadcn-tools', library: 'shadcn/ui', version: '4.24.1', tooling: 'Official shadcn skill and MCP server, shadcn CLI (Base UI, Tailwind CSS 4.3.5)', alias: 'Library A', genericTooling: 'Official skill, MCP server and CLI' },
  { arm: 'mui-tools', library: 'Material UI', version: '9.6.0', tooling: 'Four skills from the MUI Claude Code plugin, @mui/mcp 0.1.11 (free docs tools)', alias: 'Library B', genericTooling: 'Official plugin skills and MCP server' },
  { arm: 'antd-tools', library: 'Ant Design', version: '6.7.2', tooling: 'Ant Design CLI 6.7.2: MCP server, skill and CLAUDE.md from antd setup', alias: 'Library C', genericTooling: 'Official CLI with MCP server and skill' },
  { arm: 'mantine-tools', library: 'Mantine', version: '9.9.0', tooling: 'mantinedev/skills plugin (nine skills), @mantine/mcp-server 9.9.0', alias: 'Library D', genericTooling: 'Official plugin skills and MCP server' }
]
const apps = [
  { id: 'build', app: 'Fieldnote', task: 'Build a four-page project dashboard from scratch' },
  { id: 'grow', app: 'Team page', task: 'Add a Team page to that app in a new session' },
  { id: 'ledger', app: 'Ledger', task: 'Build a second app that must match Fieldnote' }
]
const axeText = { 'scrollable-region-focusable': 'A scrollable region has no keyboard-focusable content' }
const checkText = {
  'create-project': 'Creating a project showed a toast but added no row (8 rows before and after)',
  'dialog-focus-restored': 'Focus did not return to the button that opened the dialog'
}
const round = (value, digits) => Math.round(value * 10 ** digits) / 10 ** digits
const { provenance, replicates } = read('replicate-results.json')
const runs = Object.keys(replicates).map(run => ({ id: run, number: Number(run.replace(/\D/gu, '')) }))

const sessionColumns = [
  'library', 'run', 'app', 'tokens', 'requests', 'minutes', 'costUsd', 'peakContext', 'mcpCalls', 'mcpResultChars',
  'packageReads', 'checksPassed', 'checksTotal', 'axeNodes', 'maxOverflowPx', 'jsGzipKb', 'sourceLines'
]
const sessions = []
const findings = []
const consistency = []
for (const lib of libraries) {
  for (const run of runs) {
    const arm = replicates[run.id][lib.arm]
    for (const app of apps) {
      const s = arm[app.id]
      sessions.push({
        library: lib.library,
        run: run.number,
        app: app.app,
        tokens: s.usage.usage.total,
        requests: s.usage.requests,
        minutes: round(s.usage.durationMs / 60000, 2),
        costUsd: round(s.usage.costUsd, 3),
        peakContext: s.usage.peakContextTokens,
        mcpCalls: s.tools.mcpCalls,
        mcpResultChars: s.tools.mcpResultChars,
        packageReads: s.tools.packageReads,
        checksPassed: s.summary.checksPassed,
        checksTotal: s.summary.checksTotal,
        axeNodes: s.summary.axeViolationNodes,
        maxOverflowPx: s.summary.maxOverflowPx,
        jsGzipKb: app.id === 'build' ? round(s.bundle.jsGzipBytes / 1000, 1) : null,
        sourceLines: (s.code?.totalLines ?? 0) - (s.vendoredLines ?? 0)
      })
      const verify = read(`apps/replicates/${run.id}/verify-${lib.arm}-${app.id}.json`)
      for (const [view, violations] of Object.entries(verify.axe ?? {})) {
        for (const v of violations) {
          const message = ((v.targets?.[0] ?? '').split(' | ')[1] ?? '').replace(/\s+/gu, ' ')
          const contrast = message.match(/contrast of ([\d.]+) \(foreground color: (#[0-9a-f]+), background color: (#[0-9a-f]+)/u)
          const detail = contrast
            ? `Text contrast ${contrast[1]}:1 (${contrast[2]} on ${contrast[3]}), below WCAG AA`
            : (axeText[v.id] ?? message.slice(0, 160))
          findings.push({ library: lib.library, run: run.number, app: app.app, kind: 'Accessibility (axe)', rule: v.id, nodes: v.nodes, where: view, detail })
        }
      }
      for (const [view, px] of Object.entries(verify.overflow ?? {})) {
        if (px > 0) findings.push({ library: lib.library, run: run.number, app: app.app, kind: 'Horizontal overflow', rule: 'page wider than viewport', nodes: null, where: view, detail: `${px}px wider than the viewport` })
      }
      for (const [id, check] of Object.entries(verify.checks ?? {})) {
        if (!check.ok) findings.push({ library: lib.library, run: run.number, app: app.app, kind: 'Failed check', rule: id, nodes: null, where: '', detail: checkText[id] ?? check.note ?? '' })
      }
    }
    for (const [category, v] of Object.entries(arm.crossProject ?? {})) {
      consistency.push({ library: lib.library, run: run.number, category, containment: v.containment, ledgerValues: v.ledger, sharedValues: v.shared })
    }
  }
}

const firstRound = read('compare-results.json')
const firstRoundRows = Object.entries(firstRound.arms).map(([arm, a]) => ({
  arm,
  tokens: apps.reduce((t, app) => t + (a[app.id]?.usage?.usage?.total ?? 0), 0),
  checksPassed: apps.reduce((t, app) => t + (a[app.id]?.summary?.checksPassed ?? 0), 0),
  axeNodes: apps.reduce((t, app) => t + (a[app.id]?.summary?.axeViolationNodes ?? 0), 0),
  axeRules: [...new Set(apps.flatMap(app => a[app.id]?.summary?.axeViolationRules ?? []))].join(' '),
  ledgerButtons: a.crossProject?.buttons?.containment ?? null,
  ledgerFields: a.crossProject?.fields?.containment ?? null
}))

const pilot = read('results.json')
const stageLabels = {
  vanilla: 'No UI library (reference)',
  'lumen-docs': 'Docs only',
  'lumen-mcp': 'Skill + MCP v1',
  'lumen-mcp-v2': 'v2',
  'lumen-mcp-v3': 'v3',
  'lumen-mcp-v4': 'v4 + CLI',
  'lumen-mcp-v5': 'v5'
}
const evolution = pilot.arms.map((a, index) => ({
  order: index,
  stage: stageLabels[a.id] ?? a.id,
  guidance: a.guidance,
  tokens: a.usage.total,
  requests: a.modelRequests,
  minutes: round(a.durationMs / 60000, 2),
  costUsd: a.cliCostEstimateUsd,
  peakContext: a.peakContextTokens,
  checksPassed: a.checksPassed,
  checksTotal: a.checksTotal,
  axeNodes: a.axeViolationNodes
}))

const scriptMeta = { label: 'replicate-page-data.mjs', value: code, type: 'code', lang: 'javascript' }
const replicateMeta = [
  { label: 'Model', value: `${provenance.model}, ${provenance.effort} effort, Claude Code ${provenance.claudeCode}` },
  { label: 'Runs', value: `${runs.length} independent runs per library; each run is 3 sessions (Fieldnote, Team page, Ledger)` },
  { label: 'Checks', value: '48 scripted browser checks per run (18 + 23 + 7), axe-core on every page at 1440 and 390 px, horizontal overflow' },
  { label: 'Measured', value: `${provenance.date}, Lumen at ${provenance.lumenCommit}` },
  { label: 'Input', value: 'examples/ai-benchmark/replicate-results.json and apps/replicates/<run>/verify-*.json' },
  scriptMeta
]
fs.mkdirSync(outDir, { recursive: true })
const write = (name, rows, meta) => fs.writeFileSync(path.join(outDir, `${name}.json`), JSON.stringify({ rows, meta }, null, 1))
write('sessions', sessions.map(row => Object.fromEntries(sessionColumns.map(c => [c, row[c]]))), replicateMeta)
write('findings', findings, replicateMeta)
write('consistency', consistency, replicateMeta)
write('libraries', libraries.map(({ library, version, tooling, alias, genericTooling }) => ({ library, version, tooling, alias, genericTooling })), [
  { label: 'Setup', value: 'examples/ai-benchmark/harness/compare-arms/*.sh: the versions each run installed and the agent tooling it loaded' },
  scriptMeta
])
write('apps', apps.map(({ app, task }) => ({ app, task })), [{ label: 'Prompts', value: 'examples/ai-benchmark/prompts/compare' }, scriptMeta])
write('first-round', firstRoundRows, [
  { label: 'Model', value: `${firstRound.provenance.model}, ${firstRound.provenance.effort} effort` },
  { label: 'Runs', value: `${firstRound.provenance.runsPerSession} run per arm` },
  { label: 'Measured', value: `${firstRound.provenance.date}, Lumen at ${firstRound.provenance.lumenCommit}` },
  { label: 'Input', value: 'examples/ai-benchmark/compare-results.json' },
  scriptMeta
])
write('evolution', evolution, [
  { label: 'Model', value: `${pilot.model}, ${pilot.effort} effort` },
  { label: 'Runs', value: `${pilot.runsPerArm} run per stage; Fieldnote build only (18 checks)` },
  { label: 'Measured', value: Object.entries(pilot.measuredOn).map(([k, v]) => `${k}: ${v}`).join(', ') },
  { label: 'Input', value: 'examples/ai-benchmark/results.json' },
  scriptMeta
])
console.log({ sessions: sessions.length, findings: findings.length, consistency: consistency.length, firstRound: firstRoundRows.length, evolution: evolution.length })
