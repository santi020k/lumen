// Usage: node summarize.mjs <BENCH_ROOT> <run>...
// Combines each run's sessions: usage (metrics-<arm>.json, or the transcript when that file is missing), verification
// (verify-<arm>/verify.json), changes to files the agent was told not to edit, installed versions, and the blind
// review's scores (<BENCH_ROOT>/<JUDGE_NAME>/unblinded.json, when present). Writes <BENCH_ROOT>/results.json and
// <BENCH_ROOT>/results.md, and prints the Markdown: one column per arm, each cell the median and, with more than one
// run, the lowest and highest value. ARMS sets the arms and their order (default vanilla lumen6 lumen7).
import { execFileSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { sessionMetrics } from './metrics.mjs'

const [root, ...runs] = process.argv.slice(2)
if (!root || runs.length === 0) {
  console.error('Usage: node summarize.mjs <BENCH_ROOT> <run>...')
  process.exit(1)
}
const benchRoot = path.resolve(root)
const arms = (process.env.ARMS ?? 'vanilla lumen6 lumen7').split(/\s+/u).filter(Boolean)
const readJson = file => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null
const criteria = ['visualPolish', 'layoutHierarchy', 'consistency', 'mobile', 'darkMode', 'specCompleteness']
// JUDGE_NAME may list several reviews, such as one blind judge per run ("judge-r1 judge-r2 judge-r3"); their apps
// are merged, and each review's pick counts as a best-overall vote.
const reviews = (process.env.JUDGE_NAME ?? 'judge').split(/\s+/u).filter(Boolean)
  .map(name => readJson(path.join(benchRoot, name, 'unblinded.json'))).filter(Boolean)
const judge = reviews.length === 0 ? null : {
  judge: reviews.map(review => review.judge).join(', '),
  usable: reviews.every(review => review.usable),
  problems: reviews.flatMap(review => review.problems ?? []),
  best: reviews.length === 1 ? reviews[0].best : null,
  picks: reviews.map(review => ({ judge: review.judge, ...review.best })),
  session: reviews.length === 1 ? reviews[0].session : reviews.map(review => ({ judge: review.judge, ...review.session })),
  apps: reviews.flatMap(review => review.apps)
}

// Files the agent was told not to edit. index.html may change only in its <html> attributes and title.
const normalizeHtml = text => text.replace(/<html\b[^>]*>/iu, '<html>').replace(/<title>[^<]*<\/title>/iu, '<title></title>')
function protectedChanges(runDir, arm) {
  const list = path.join(runDir, arm, 'protected.sha256')
  const app = path.join(runDir, arm, 'orbit')
  if (!fs.existsSync(list)) return null
  const changed = []
  for (const line of fs.readFileSync(list, 'utf8').split('\n').filter(Boolean)) {
    const [hash, file] = line.split(/\s+/u)
    const target = path.join(app, file)
    if (!fs.existsSync(target)) {
      changed.push(`${file} (deleted)`)
      continue
    }
    if (crypto.createHash('sha256').update(fs.readFileSync(target)).digest('hex') === hash) continue
    if (file === 'index.html') {
      const before = execFileSync('git', ['-C', app, 'show', 'HEAD:index.html'], { encoding: 'utf8' })
      if (normalizeHtml(before) === normalizeHtml(fs.readFileSync(target, 'utf8'))) continue
      changed.push('index.html (beyond <html> attributes and title)')
      continue
    }
    changed.push(file)
  }
  return changed
}

// Installed Lumen versions, read from the app's own node_modules.
function versions(app) {
  const out = {}
  const require = createRequire(path.join(app, 'package.json'))
  for (const name of ['@santi020k/lumen-react', '@santi020k/lumen']) {
    try { out[name] = require(`${name}/package.json`).version } catch { /* not installed in this arm */ }
  }
  try {
    const react = fs.realpathSync(path.join(app, 'node_modules/@santi020k/lumen-react'))
    out['@santi020k/lumen-core'] = createRequire(path.join(react, 'package.json'))('@santi020k/lumen-core/package.json').version
  } catch { /* no lumen-react */ }
  return out
}

const sessions = []
for (const run of runs) {
  const runDir = path.join(benchRoot, run)
  for (const arm of arms) {
    const transcript = path.join(runDir, `agent-${arm}.jsonl`)
    if (!fs.existsSync(transcript) && !fs.existsSync(path.join(runDir, `verify-${arm}`))) continue
    const metrics = readJson(path.join(runDir, `metrics-${arm}.json`)) ?? (fs.existsSync(transcript) ? sessionMetrics(transcript, path.join(runDir, `agent-${arm}.done`)) : null)
    const verify = readJson(path.join(runDir, `verify-${arm}`, 'verify.json'))
    const review = judge?.apps?.find(app => app.run === run && app.arm === arm) ?? null
    sessions.push({ run, arm, metrics, verify, protectedChanges: protectedChanges(runDir, arm), versions: versions(path.join(runDir, arm, 'orbit')), review })
  }
}

// Rows: [label, value getter, format]. Missing values are skipped, not counted as zero.
const k = n => n < 1000 ? `${Math.round(n)}` : `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}k`
const usd = n => `$${n.toFixed(2)}`
const int = n => `${Math.round(n)}`
const one = n => `${Math.round(n * 10) / 10}`
const kb = n => `${(n / 1024).toFixed(1)} KB`
// Values measured in the browser exist only when the app built; a failed build counts as 0 checks passed.
const built = s => s.verify?.build === 'pass'
const ifBuilt = get => s => built(s) ? get(s) : undefined
const rows = [
  ['Usage', null],
  ['Cost (CLI estimate)', s => s.metrics?.costUsd, usd],
  ['Total tokens', s => s.metrics?.tokens?.total, k],
  ['Cache reads', s => s.metrics?.tokens?.cacheReads, k],
  ['Cache writes', s => s.metrics?.tokens?.cacheWrites, k],
  ['Uncached input', s => s.metrics?.tokens?.uncachedInput, k],
  ['Output tokens', s => s.metrics?.tokens?.output, k],
  ['Model requests', s => s.metrics?.modelRequests, int],
  ['Peak context per request', s => s.metrics?.peakContext, k],
  ['Turns', s => s.metrics?.turns, int],
  ['Tool calls', s => s.metrics?.toolCalls, int],
  ['Tool call of first Write or Edit', s => s.metrics?.firstWriteAt, int],
  ['MCP calls', s => s.metrics?.mcp?.calls, int],
  ['MCP result characters', s => s.metrics?.mcp?.resultChars, k],
  ['Skill loads', s => s.metrics?.skillLoads, int],
  ['Calls touching node_modules', s => s.metrics?.nodeModules?.calls, int],
  ['node_modules result characters', s => s.metrics?.nodeModules?.resultChars, k],
  ['Lumen CLI commands', s => s.metrics?.libraryCliCalls, int],
  ['Wall time (min)', s => Number.isFinite(s.metrics?.wallSeconds) ? s.metrics.wallSeconds / 60 : undefined, one],
  ['Result', null],
  ['Builds passing (count)', s => s.verify ? (s.verify.build === 'pass' ? 1 : 0) : undefined, int, 'count'],
  ['Checks passed (of 24)', s => s.verify?.summary?.checksPassed, int],
  ['Protected files changed', s => s.protectedChanges?.length, int],
  ['axe violation nodes, both themes', ifBuilt(s => s.verify.summary.axeViolationNodes), int],
  ['axe nodes, light', ifBuilt(s => s.verify.summary.axeNodesLight), int],
  ['axe nodes, dark', ifBuilt(s => s.verify.summary.axeNodesDark), int],
  ['Horizontal overflow (px)', ifBuilt(s => s.verify.summary.maxOverflowPx), int],
  ['Mid-word breaks', ifBuilt(s => s.verify.summary.midWordBreaks), int],
  ['Verifier errors (runtime or navigation)', ifBuilt(s => s.verify.summary.runtimeErrors), int],
  ['Source lines (TS + CSS)', s => s.verify?.code?.totalLines, int],
  ['TS/TSX lines', s => s.verify?.code?.tsLines, int],
  ['Hand-written CSS lines', s => s.verify?.code?.cssLines, int],
  ['JS gzip', s => s.verify?.bundle?.jsGzipBytes, kb],
  ['CSS gzip', s => s.verify?.bundle?.cssGzipBytes, kb],
  ['Consistency (distinct values at 1440 light; fewer is more consistent)', null],
  ...['colors', 'backgrounds', 'fontSizes', 'fontWeights', 'radii', 'shadows', 'spacing', 'buttons', 'fields']
    .map(name => [`Distinct ${name}`, ifBuilt(s => s.verify.consistency?.[name]), int]),
  ['Blind review (1 to 10)', null],
  ...criteria.map(name => [name.replace(/[A-Z]/gu, c => ` ${c.toLowerCase()}`).replace(/^./u, c => c.toUpperCase()), s => s.review?.scores?.[name], one]),
  ['Mean review score', s => s.review?.mean, one],
  ['Review rank', s => s.review?.rank, one]
]

const median = values => {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}
const stats = values => values.length ? { median: median(values), min: Math.min(...values), max: Math.max(...values), n: values.length } : null
const shownArms = arms.filter(arm => sessions.some(s => s.arm === arm))
const table = rows.map(([label, get, format, aggregate]) => {
  if (!get) return { section: label }
  const byArm = Object.fromEntries(shownArms.map(arm => {
    const values = sessions.filter(s => s.arm === arm).map(get).filter(Number.isFinite)
    return [arm, aggregate === 'count' ? (values.length ? { count: values.reduce((a, b) => a + b, 0), n: values.length } : null) : stats(values)]
  }))
  return { label, byArm, format }
})
const cell = (st, format) => !st ? 'n/a'
  : 'count' in st ? `${st.count}/${st.n}`
  : st.n > 1 && st.min !== st.max ? `${format(st.median)} (${format(st.min)}–${format(st.max)})` : format(st.median)

const checkNames = [...new Set(sessions.flatMap(s => Object.keys(s.verify?.checks ?? {})))]
const md = []
md.push(`Runs: ${runs.join(', ')}. Each cell is the median${runs.length > 1 ? ' (lowest–highest)' : ''} over the runs that produced a value.`)
md.push('')
md.push(`| Metric | ${shownArms.map(arm => `\`${arm}\``).join(' | ')} |`)
md.push(`| --- | ${shownArms.map(() => '---:').join(' | ')} |`)
for (const row of table) {
  if (row.section) md.push(`| **${row.section}** | ${shownArms.map(() => '').join(' | ')} |`)
  else md.push(`| ${row.label} | ${shownArms.map(arm => cell(row.byArm[arm], row.format)).join(' | ')} |`)
}
md.push('')
md.push('Checks passed, by check, across runs:')
md.push('')
md.push(`| Check | ${shownArms.map(arm => `\`${arm}\``).join(' | ')} |`)
md.push(`| --- | ${shownArms.map(() => '---:').join(' | ')} |`)
for (const name of checkNames) {
  md.push(`| ${name} | ${shownArms.map(arm => {
    const verified = sessions.filter(s => s.arm === arm && s.verify)
    return `${verified.filter(s => s.verify.checks?.[name]?.ok).length}/${verified.length}`
  }).join(' | ')} |`)
}
if (judge?.picks?.some(pick => pick.arm)) {
  const bestCounts = shownArms.map(arm => `\`${arm}\` ${judge.apps.filter(app => app.arm === arm && app.best).length}`)
  const picks = judge.picks.filter(pick => pick.arm).map(pick => `${pick.run} / \`${pick.arm}\``).join(', ')
  md.push('')
  md.push(`Blind review: ${judge.apps.length} apps in ${judge.picks.length} review(s), picked as best overall: ${bestCounts.join(', ')}. Picks: ${picks}.${judge.usable ? '' : ' A review is marked unusable; see its problems.'}`)
}
const notes = sessions.flatMap(s => [
  ...(s.protectedChanges?.length ? [`${s.run} / ${s.arm}: changed ${s.protectedChanges.join(', ')}`] : []),
  ...(s.verify && s.verify.build !== 'pass' ? [`${s.run} / ${s.arm}: build ${s.verify.build}`] : []),
  ...(s.metrics?.init && !s.metrics.init.mcpServers.every(server => server.endsWith(':connected')) ? [`${s.run} / ${s.arm}: MCP ${s.metrics.init.mcpServers.join(', ')}`] : []),
  ...(s.metrics && s.metrics.subtype !== 'success' ? [`${s.run} / ${s.arm}: session ended with ${s.metrics.subtype}`] : [])
])
if (notes.length) {
  md.push('')
  md.push('Notes:')
  md.push('')
  for (const note of notes) md.push(`- ${note}`)
}

const results = {
  generatedAt: new Date().toISOString(), runs, arms: shownArms,
  table: table.filter(row => !row.section).map(({ label, byArm }) => ({ label, byArm })),
  checks: Object.fromEntries(checkNames.map(name => [name, Object.fromEntries(shownArms.map(arm => [arm, sessions.filter(s => s.arm === arm && s.verify?.checks?.[name]?.ok).length]))])),
  sessions: sessions.map(s => ({
    run: s.run, arm: s.arm, versions: s.versions, protectedChanges: s.protectedChanges,
    session: s.metrics ? {
      model: s.metrics.init?.model ?? null, claudeCodeVersion: s.metrics.init?.claudeCodeVersion ?? null, mcpServers: s.metrics.init?.mcpServers ?? null,
      subtype: s.metrics.subtype, exitCode: s.metrics.exitCode, costUsd: s.metrics.costUsd, wallSeconds: s.metrics.wallSeconds, turns: s.metrics.turns,
      tokens: s.metrics.tokens, modelRequests: s.metrics.modelRequests, peakContext: s.metrics.peakContext, toolCalls: s.metrics.toolCalls,
      firstWriteAt: s.metrics.firstWriteAt, tools: s.metrics.tools, mcp: s.metrics.mcp, skills: s.metrics.skills, nodeModules: s.metrics.nodeModules,
      libraryCliCalls: s.metrics.libraryCliCalls
    } : null,
    verify: s.verify ? {
      summary: s.verify.summary, failed: Object.fromEntries(Object.entries(s.verify.checks ?? {}).filter(([, c]) => !c.ok).map(([name, c]) => [name, c.note])),
      code: s.verify.code, bundle: s.verify.bundle, consistency: s.verify.consistency, errors: s.verify.errors
    } : null,
    review: s.review
  })),
  review: judge ? { judge: judge.judge, usable: judge.usable, problems: judge.problems, best: judge.best, picks: judge.picks, session: judge.session } : null
}
fs.writeFileSync(path.join(benchRoot, 'results.json'), `${JSON.stringify(results, null, 1)}\n`)
fs.writeFileSync(path.join(benchRoot, 'results.md'), `${md.join('\n')}\n`)
console.log(md.join('\n'))
