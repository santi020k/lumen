// Read-only release time report. It reads one retained Quality pre-push report, an optional
// validation timing record and explicitly selected GitHub Actions runs (plus the jobs of a
// successful main Release run), then prints the elapsed wall time. It never writes files, starts
// workflows or decides whether a release is authorized.
//
//   node scripts/release-timing.mjs --push run-<digits>[-<digits>] --ci <id> [--ci <id> ...]
//     [--publish <id> ...] [--validation <start unix ms>] [--retry] [--json]
//   node scripts/release-timing.mjs --local --push run-<digits>[-<digits>] [--json]
//
// --local measures one incremental local push from its retained Quality report alone. It reads
// no validation record and makes no GitHub request.
//
// Every mode also lists the three slowest named pre-push steps and every step that did not pass,
// with only each step's name, duration and status; no logs or commands are read.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const repository = 'santi020k/lumen'
export const releaseLimitSeconds = 7200
export const retryLimitSeconds = 900
export const localPushLimitSeconds = 600
// The step in .github/workflows/release.yml that actually publishes npm versions.
export const publishStep = 'Publish unreleased versions'
const releasePath = '.github/workflows/release.yml'

const pushId = /^run-\d+(?:-\d+)?$/
const runId = /^[1-9]\d*$/
const sha = /^[0-9a-f]{40}$/
const isoDate = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/
const passing = new Set(['passed', 'success'])
const active = new Set(['queued', 'in_progress', 'waiting', 'requested', 'pending'])

// Workflows that can publish Lumen. The Release workflow runs on main; it may only open the
// release pull request, so the report calls it a selected publication workflow, never a publication.
const publishTags = {
  '.github/workflows/publish-compose.yml': 'compose',
  '.github/workflows/publish-dioxus.yml': 'dioxus',
  '.github/workflows/publish-gpui-ce.yml': 'gpui-ce',
  '.github/workflows/publish-gpui-fonts.yml': 'gpui-fonts',
  '.github/workflows/publish-gpui-theme.yml': 'gpui-theme',
  '.github/workflows/publish-gpui.yml': 'gpui'
}

const fail = message => {
  throw new Error(message)
}

const isObject = value => typeof value === 'object' && value !== null && !Array.isArray(value)
const nonNegativeInteger = value => Number.isSafeInteger(value) && value >= 0

export function parseArguments(argv) {
  const options = { ci: [], json: false, local: false, publish: [], retry: false }
  for (let index = 0; index < argv.length; index++) {
    const flag = argv[index]
    if (flag === '--retry' || flag === '--json' || flag === '--local') {
      if (options[flag.slice(2)]) fail(`${flag} was given twice.`)
      options[flag.slice(2)] = true
      continue
    }
    if (!['--push', '--ci', '--publish', '--validation'].includes(flag)) fail(`Unknown argument: ${flag}`)
    const value = argv[++index]
    if (value === undefined) fail(`${flag} needs a value.`)
    if (flag === '--push') {
      if (options.push) fail('--push was given twice.')
      if (!pushId.test(value)) fail(`Invalid Quality run ID: ${value}`)
      options.push = value
    } else if (flag === '--validation') {
      if (options.validation) fail('--validation was given twice.')
      if (!runId.test(value) || !Number.isSafeInteger(Number(value))) fail(`Invalid validation start: ${value}`)
      options.validation = value
    } else {
      if (!runId.test(value) || !Number.isSafeInteger(Number(value))) fail(`Invalid workflow run ID: ${value}`)
      options[flag.slice(2)].push(value)
    }
  }
  if (!options.push) fail('--push is required.')
  if (options.local) {
    const extra = [
      options.ci.length > 0 && '--ci',
      options.publish.length > 0 && '--publish',
      options.validation && '--validation',
      options.retry && '--retry'
    ].filter(Boolean)
    if (extra.length > 0) fail(`A local push is measured from --push alone; omit ${extra.join(', ')}.`)
    return options
  }
  if (options.ci.length === 0) fail('At least one --ci run is required.')
  if (options.retry && options.publish.length > 0) fail('A retry is measured through CI; omit --publish.')
  const ids = [...options.ci, ...options.publish]
  if (new Set(ids).size !== ids.length) fail('Each workflow run ID may be given only once.')
  return options
}

export function readPush(report, id) {
  if (!isObject(report)) fail(`Quality report ${id} is not an object.`)
  if (report.id !== undefined && report.id !== id) fail(`Quality report ${id} names another run.`)
  if (report.hook !== 'pre-push') fail(`Quality report ${id} is not a pre-push run.`)
  const { duration_ms: duration, started_at_unix_ms: start, status, steps } = report
  if (!nonNegativeInteger(start) || start === 0) fail(`Quality report ${id} has an invalid start.`)
  if (!nonNegativeInteger(duration)) fail(`Quality report ${id} has an invalid duration.`)
  if (typeof status !== 'string') fail(`Quality report ${id} has no status.`)
  if (!Array.isArray(steps) || steps.some(step => !isObject(step) || typeof step.status !== 'string'))
    fail(`Quality report ${id} has malformed steps.`)
  const head = report.head_sha ?? report.head
  if (head !== undefined && !sha.test(head)) fail(`Quality report ${id} has an invalid head.`)
  const passed = passing.has(status) && steps.length > 0 && steps.every(step => passing.has(step.status))
  return {
    end: start + duration,
    head,
    label: `pre-push ${id}`,
    start,
    state: passed ? 'success' : 'failed',
    steps: pushSteps(steps)
  }
}

// Each step keeps only its own name, duration and status; steps may overlap, so durations are never
// summed. A missing or malformed name or duration stays absent instead of being invented.
export const slowestStepCount = 3
const stepSummary = step => ({
  durationMs: nonNegativeInteger(step.duration_ms) ? step.duration_ms : undefined,
  name: typeof step.name === 'string' && step.name !== '' ? step.name.replaceAll(/\p{Cc}/gu, ' ') : undefined,
  status: step.status.replaceAll(/\p{Cc}/gu, ' ')
})

export function pushSteps(steps) {
  const all = steps.map(stepSummary)
  const slowest = all
    .filter(step => step.name !== undefined && step.durationMs !== undefined)
    .sort((left, right) => right.durationMs - left.durationMs)
    .slice(0, slowestStepCount)
  // Anything short of passing fails the push verdict, so it is listed as a failure too.
  const failed = all.filter(step => !passing.has(step.status))
  return { failed, slowest }
}

export function readValidation(report, start) {
  if (!isObject(report)) fail('The validation record is not an object.')
  const { duration_ms: duration, head, started_at_unix_ms: started } = report
  if (started !== Number(start)) fail('The validation record does not match its start.')
  if (!nonNegativeInteger(duration)) fail('The validation record has an invalid duration.')
  if (typeof head !== 'string' || !sha.test(head)) fail('The validation record has an invalid head.')
  return { end: started + duration, head, label: `validation ${start}`, start: started, state: 'success' }
}

const parseDate = (value, field, id) => {
  if (typeof value !== 'string' || !isoDate.test(value)) fail(`Run ${id} has a malformed ${field}.`)
  const time = Date.parse(value)
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 19) !== value.slice(0, 19))
    fail(`Run ${id} has a malformed ${field}.`)
  return time
}

export function publicationWorkflow(run) {
  const { event, head_branch: branch, path } = run
  if (path === releasePath) return branch === 'main' && ['push', 'workflow_dispatch'].includes(event)
  const prefix = publishTags[path]
  if (!prefix || !['push', 'workflow_dispatch'].includes(event) || typeof branch !== 'string') return false
  const tag = `${prefix}-v`
  if (!branch.startsWith(tag) || branch.length === tag.length) return false
  // Same version alphabet as publish-compose; the crate workflows narrow it further themselves.
  return /^[0-9A-Za-z][0-9A-Za-z._-]*$/.test(branch.slice(tag.length))
}

export function readRun(run, id, kind) {
  if (!isObject(run)) fail(`Run ${id} is not an object.`)
  if (String(run.id) !== id) fail(`Run ${id} returned another run ID.`)
  if (run.repository?.full_name !== repository) fail(`Run ${id} is not a ${repository} run.`)
  if (typeof run.head_sha !== 'string' || !sha.test(run.head_sha)) fail(`Run ${id} has an invalid head.`)
  if (typeof run.path !== 'string') fail(`Run ${id} has no workflow path.`)
  if (kind === 'publish' && !publicationWorkflow(run))
    fail(`Run ${id} is not a Lumen publication workflow on main or a release tag.`)
  if (kind === 'ci' && publicationWorkflow(run)) fail(`Run ${id} is a publication workflow, not CI.`)
  const start = parseDate(run.created_at, 'created_at', id)
  const label = `${String(run.name ?? run.path).replaceAll(/\p{Cc}/gu, ' ')} #${id}`
  const release = run.path === releasePath
  if (active.has(run.status)) return { head: run.head_sha, label, release, start, state: 'pending' }
  if (run.status !== 'completed') fail(`Run ${id} has an unknown status.`)
  const end = parseDate(run.updated_at, 'updated_at', id)
  if (end < start) fail(`Run ${id} ends before it starts.`)
  const state = run.conclusion === 'success' ? 'success' : 'failed'
  return { end, head: run.head_sha, label, release, start, state }
}

// Returns why a successful Release run did not publish, or undefined when its publish step passed.
export function readPublishStep(response, id) {
  if (!isObject(response) || !Array.isArray(response.jobs)) fail(`Run ${id} jobs are malformed.`)
  const { jobs, total_count: total } = response
  if (total !== undefined && total !== jobs.length) fail(`Run ${id} has more jobs than one page lists.`)
  const malformed = job => !isObject(job) || String(job.run_id) !== id || !Array.isArray(job.steps ?? [])
  if (jobs.some(malformed)) fail(`Run ${id} returned malformed jobs or jobs from another run.`)
  const steps = jobs.flatMap(job => job.steps ?? []).filter(step => isObject(step) && step.name === publishStep)
  if (steps.some(step => step.conclusion === 'success')) return
  if (steps.length === 0) return `no "${publishStep}" step`
  const skipped = steps.every(step => step.conclusion === 'skipped')
  return `"${publishStep}" ${skipped ? 'was skipped' : 'did not succeed'}`
}

// A phase spans its first start to its last end, so overlapping runs count once and gaps stay in.
const phase = (name, parts) => {
  const pending = parts.some(part => part.end === undefined)
  let state = pending ? 'pending' : 'success'
  if (parts.some(part => part.state === 'failed')) state = 'failed'
  return {
    end: pending ? undefined : Math.max(...parts.map(part => part.end)),
    name,
    runs: parts,
    start: Math.min(...parts.map(part => part.start)),
    state
  }
}

export function buildReport({ ci, publish = [], push, retry = false, validation }) {
  const heads = new Set(ci.map(run => run.head))
  if (heads.size !== 1) fail('The CI runs test different revisions.')
  const [head] = heads
  if (push.head !== undefined && push.head !== head) fail('The pre-push report tested another revision.')
  // Publication may test a merge commit, so it only has to agree with itself.
  if (new Set(publish.map(run => run.head)).size > 1) fail('The publication workflows test different revisions.')
  if (validation) {
    if (validation.head !== head) fail('The validation record tested another revision.')
    const nested = validation.start >= push.start && validation.end <= push.end
    if (!nested && validation.end > push.start) fail('Validation crosses a pre-push boundary.')
  }
  const phases = []
  if (validation) phases.push(phase('validation', [validation]))
  const ciPhase = phase('CI', ci)
  phases.push(phase('pre-push', [push]), ciPhase)
  // GitHub rounds timestamps down to whole seconds, so compare against the push's last whole second.
  if (ciPhase.start < Math.floor(push.end / 1000) * 1000) fail('CI starts before pre-push ends.')
  if (publish.length > 0) {
    const publishPhase = phase('publication workflows', publish)
    if (ciPhase.end === undefined || publishPhase.start < ciPhase.end)
      fail('Publication workflows start before CI ends.')
    phases.push(publishPhase)
  }

  const missing = retry ? [] : [!validation && 'validation', publish.length === 0 && 'publication'].filter(Boolean)
  const start = Math.min(...phases.map(item => item.start))
  const last = phases.at(-1)
  const pending = phases.some(item => item.state === 'pending')
  const failed = phases.some(item => item.state === 'failed')
  const end = pending ? undefined : Math.max(...phases.map(item => item.end))
  const elapsed = end === undefined ? undefined : (end - start) / 1000
  const limit = retry ? retryLimitSeconds : releaseLimitSeconds
  let state = 'complete'
  if (failed) state = 'failed'
  else if (pending) state = 'pending'
  else if (missing.length > 0) state = 'partial'
  return {
    elapsedSeconds: elapsed,
    head,
    limitSeconds: limit,
    // Strictly under the limit, and only for complete passing runs.
    met: state === 'complete' && elapsed < limit,
    missing,
    mode: retry ? 'retry through CI' : 'release',
    phases: phases.map(summarize),
    publicationHead: publish[0]?.head,
    pushSteps: push.steps,
    state,
    through: last.name
  }
}

const seconds = item => (item.end === undefined ? undefined : (item.end - item.start) / 1000)

const summarize = item => ({
  end: item.end,
  name: item.name,
  runs: item.runs.map(run => ({
    end: run.end,
    head: run.head,
    label: run.label,
    reason: run.reason,
    seconds: seconds(run),
    start: run.start,
    state: run.state
  })),
  seconds: seconds(item),
  start: item.start,
  state: item.state
})

// An incremental local push is the pre-push hook alone: CI, validation and publication are
// measured by the release and retry modes instead.
export function buildLocalReport({ push }) {
  const item = phase('pre-push', [push])
  const elapsed = seconds(item)
  const state = item.state === 'failed' ? 'failed' : 'complete'
  return {
    elapsedSeconds: elapsed,
    head: push.head,
    limitSeconds: localPushLimitSeconds,
    // Strictly under the limit, and only for a passing push.
    met: state === 'complete' && elapsed < localPushLimitSeconds,
    missing: [],
    mode: 'incremental local push',
    phases: [summarize(item)],
    publicationHead: undefined,
    pushSteps: push.steps,
    state,
    through: item.name
  }
}

const clock = seconds => {
  if (seconds === undefined) return 'pending'
  // Round down so a duration under the limit never displays as the limit.
  const whole = Math.floor(seconds)
  const hours = Math.floor(whole / 3600)
  const minutes = Math.floor((whole % 3600) / 60)
  return `${hours}h ${String(minutes).padStart(2, '0')}m ${String(whole % 60).padStart(2, '0')}s`
}

export function renderReport(report) {
  const lines = [`Lumen ${report.mode} timing for ${report.head ?? 'an unrecorded revision'}`]
  for (const item of report.phases) {
    lines.push(`  ${item.name}: ${clock(item.seconds)} (${item.state})`)
    for (const run of item.runs) {
      const state = run.reason ? `${run.state}: ${run.reason}` : run.state
      lines.push(`    ${run.label}: ${clock(run.seconds)} (${state})`)
    }
  }
  const step = item => {
    const time = item.durationMs === undefined ? 'no duration' : clock(item.durationMs / 1000)
    return `    ${item.name ?? 'unnamed step'}: ${time} (${item.status})`
  }
  const { failed, slowest } = report.pushSteps
  lines.push(`  slowest pre-push steps:${slowest.length === 0 ? ' none recorded' : ''}`, ...slowest.map(step))
  if (failed.length > 0) lines.push('  failed pre-push steps:', ...failed.map(step))
  const label = report.state === 'partial' ? 'partial duration' : 'elapsed'
  lines.push(`  ${label} through ${report.through}: ${clock(report.elapsedSeconds)}`)
  if (report.missing.length > 0) lines.push(`  missing: ${report.missing.join(', ')}`)
  const verdict = report.met ? 'met' : 'not met'
  lines.push(`  target under ${report.limitSeconds}s: ${verdict} (${report.state})`)
  const scope = report.mode === 'incremental local push' ? 'Local pre-push timing' : 'Selected workflow timings'
  lines.push(`  ${scope} only. This is not release authorization.`)
  return lines.join('\n')
}

const defaultRun = (command, args) =>
  execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

const parseJson = (text, what) => {
  try {
    return JSON.parse(text)
  } catch {
    return fail(`${what} is not valid JSON.`)
  }
}

export function collect(options, { readFile = path => readFileSync(path, 'utf8'), run = defaultRun } = {}) {
  const gitPath = path => run('git', ['rev-parse', '--git-path', path]).trim()
  const push = readPush(
    parseJson(readFile(gitPath(`quality/local-ci/${options.push}.json`)), 'The Quality report'),
    options.push
  )
  // A local push needs only its retained report, so this mode never calls gh.
  if (options.local) return buildLocalReport({ push })
  const validation =
    options.validation &&
    readValidation(
      parseJson(readFile(gitPath(`lumen/validation-times/${options.validation}.json`)), 'The validation record'),
      options.validation
    )
  const api = (path, what) => parseJson(run('gh', ['api', `repos/${repository}/actions/runs/${path}`]), what)
  const fetch = (id, kind) => readRun(api(id, `Run ${id}`), id, kind)
  // A green Release run may only have opened the release pull request, so check its publish step.
  const fetchPublish = id => {
    const item = fetch(id, 'publish')
    if (!item.release || item.state !== 'success') return item
    const reason = readPublishStep(api(`${id}/jobs?per_page=100`, `Run ${id} jobs`), id)
    return reason ? { ...item, reason, state: 'failed' } : item
  }
  return buildReport({
    ci: options.ci.map(id => fetch(id, 'ci')),
    publish: options.publish.map(fetchPublish),
    push,
    retry: options.retry,
    validation
  })
}

export function main(argv, dependencies) {
  const options = parseArguments(argv)
  const report = collect(options, dependencies)
  return options.json ? JSON.stringify(report, null, 2) : renderReport(report)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    process.stdout.write(`${main(process.argv.slice(2))}\n`)
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 1
  }
}
