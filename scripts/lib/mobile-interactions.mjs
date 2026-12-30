import path from 'node:path'

import { buildCommands } from './docs-performance.mjs'

// An opt-in local probe for before/after comparisons. It never gates CI, so these limits only
// reject runs that collected too little evidence to compare, never slow ones.
export const minimumFrameIntervals = 10
export const minimumLatencySamples = 5
// A frame longer than three 60 Hz frames is visible as a stall.
export const longFrameMs = 50

export const mobileProfile = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true
}

export const sites = {
  dots: { directory: 'apps/dots/dist', build: buildCommands.dots },
  docs: { directory: 'apps/docs/cloudflare/dist', build: buildCommands.docs }
}

/**
 * @typedef {{ selector: string, expect: { selector: string, attribute?: string, text?: string, value?: string } }} Interaction
 * @typedef {{ id: string, site: keyof typeof sites, route: string, ready: string, scrollViewports: number,
 *   prepare?: { scrollTo: string, ready: string }, interactions: Interaction[] }} Fixture
 */

/** @type {Fixture[]} */
export const fixtures = [
  {
    id: 'dots-home',
    site: 'dots',
    route: '/',
    ready: '[data-story][data-ready]',
    scrollViewports: 3,
    // Chapter links scroll the story, and the story then renders the chapter's caption.
    interactions: [
      {
        selector: 'nav[aria-label="Jump to chapter"] a[href="#frequency"]',
        expect: { selector: '[data-story] [data-title]', text: 'Sound' }
      },
      {
        selector: 'nav[aria-label="Jump to chapter"] a[href="#universe"]',
        expect: { selector: '[data-story] [data-title]', text: 'Universe' }
      }
    ]
  },
  {
    id: 'button-guide',
    site: 'docs',
    route: '/docs/components/button',
    ready: '#button-mixer',
    scrollViewports: 4,
    // The mixer starts when it nears the viewport. A preset repaints both preview stages and the code.
    prepare: { scrollTo: '#button-mixer', ready: '#button-mixer[data-ready]' },
    interactions: [
      {
        selector: '#button-mixer [data-preset="1"]',
        expect: { selector: '#button-mixer [data-preset="1"]', attribute: 'aria-pressed', value: 'true' }
      },
      {
        selector: '#button-mixer [data-preset="0"]',
        expect: { selector: '#button-mixer [data-preset="0"]', attribute: 'aria-pressed', value: 'true' }
      }
    ]
  }
]

/** A broken fixture, failed interaction or inadequate sample. The message says which. */
export class ProbeError extends Error {
  name = 'ProbeError'
}

const usage = `Usage: node scripts/measure-mobile-interactions.mjs [options]

  --fixture=<id>      ${fixtures.map(fixture => fixture.id).join(' or ')}; repeat for both (default both)
  --runs=<n>          fresh page loads per fixture, 1-20 (default 3)
  --cycles=<n>        measured interaction cycles per run, 3-100 (default 10)
  --cpu-slowdown=<n>  Chromium CPU throttling rate, 1-20 (default 4)
  --opening-ms=<n>    opening frame window in ms, 1000-15000 (default 3000)
  --output=<file>     write the JSON report
  --baseline=<file>   compare with an earlier JSON report
  --json              print the JSON report instead of the summary`

/**
 * @param {string} name
 * @param {string} raw
 * @param {number} min
 * @param {number} max
 * @param {boolean} integer
 */
const readNumber = (name, raw, min, max, integer) => {
  const value = Number(raw)

  if (
    raw.trim() === '' ||
    !Number.isFinite(value) ||
    (integer && !Number.isInteger(value)) ||
    value < min ||
    value > max
  )
    throw new ProbeError(
      `--${name} must be ${integer ? 'an integer' : 'a number'} from ${min} to ${max}, got "${raw}".`
    )

  return value
}

/** @param {string[]} argv */
export const parseProbeArgs = argv => {
  const options = {
    baseline: /** @type {string | undefined} */ (undefined),
    cpuSlowdown: 4,
    cycles: 10,
    fixtures: /** @type {Fixture[]} */ ([]),
    help: false,
    json: false,
    openingMs: 3000,
    output: /** @type {string | undefined} */ (undefined),
    runs: 3
  }

  for (const argument of argv) {
    if (argument === '--help') options.help = true
    else if (argument === '--json') options.json = true
    else {
      const separator = argument.indexOf('=')
      const name = separator > 2 && argument.startsWith('--') ? argument.slice(2, separator) : ''
      const value = argument.slice(separator + 1)

      if (name === 'fixture') {
        const fixture = fixtures.find(entry => entry.id === value)

        if (!fixture)
          throw new ProbeError(`Unknown fixture "${value}". Choose ${fixtures.map(f => f.id).join(' or ')}.`)
        if (!options.fixtures.includes(fixture)) options.fixtures.push(fixture)
      } else if (name === 'runs') options.runs = readNumber(name, value, 1, 20, true)
      else if (name === 'cycles') options.cycles = readNumber(name, value, 3, 100, true)
      else if (name === 'cpu-slowdown') options.cpuSlowdown = readNumber(name, value, 1, 20, false)
      else if (name === 'opening-ms') options.openingMs = readNumber(name, value, 1000, 15000, true)
      else if (name === 'output' && value) options.output = value
      else if (name === 'baseline' && value) options.baseline = value
      else throw new ProbeError(`Unknown option "${argument}".\n\n${usage}`)
    }
  }

  if (options.fixtures.length === 0) options.fixtures = [...fixtures]

  return options
}

export const probeUsage = usage

/**
 * Nearest-rank percentile.
 * @param {number[]} values
 * @param {number} rank from 0 to 100
 */
export const percentile = (values, rank) => {
  if (values.length === 0) throw new ProbeError('Cannot take a percentile of no samples.')
  if (values.some(value => !Number.isFinite(value))) throw new ProbeError('Samples must be finite numbers.')

  const sorted = [...values].sort((a, b) => a - b)

  return sorted[Math.max(0, Math.ceil((rank / 100) * sorted.length) - 1)]
}

/** @param {number} value */
const round = value => Math.round(value * 10) / 10

/**
 * Summarizes requestAnimationFrame timestamps in milliseconds.
 * @param {number[]} timestamps
 * @param {string} label
 */
export const summarizeFrames = (timestamps, label) => {
  /** @type {number[]} */
  const intervals = []

  for (let index = 1; index < timestamps.length; index++) {
    const interval = timestamps[index] - timestamps[index - 1]

    if (!Number.isFinite(interval) || interval < 0) throw new ProbeError(`${label} frame timestamps are not in order.`)
    intervals.push(interval)
  }

  if (intervals.length < minimumFrameIntervals)
    throw new ProbeError(
      `${label} collected ${intervals.length} frame intervals, fewer than the ${minimumFrameIntervals} needed to compare.`
    )

  return {
    intervals: intervals.length,
    p50Ms: round(percentile(intervals, 50)),
    p95Ms: round(percentile(intervals, 95)),
    maxMs: round(Math.max(...intervals)),
    longFrames: intervals.filter(interval => interval > longFrameMs).length
  }
}

/**
 * Summarizes input-to-next-paint latencies in milliseconds.
 * @param {number[]} latencies
 */
export const summarizeLatencies = latencies => {
  if (latencies.length < minimumLatencySamples)
    throw new ProbeError(
      `Recorded ${latencies.length} interaction latencies, fewer than the ${minimumLatencySamples} needed to compare.`
    )

  if (latencies.some(latency => !Number.isFinite(latency) || latency < 0))
    throw new ProbeError('Interaction latencies must be finite and not negative.')

  return {
    samples: latencies.length,
    p50Ms: round(percentile(latencies, 50)),
    p95Ms: round(percentile(latencies, 95)),
    maxMs: round(Math.max(...latencies))
  }
}

/**
 * @typedef {{ usedHeapBytes: number, nodes: number, listeners: number }} MemorySample
 * @typedef {{ available: false, reason: string } | { available: true, unit: 'bytes', cycles: number,
 *   heapGrowthBytes: number, heapGrowthPerCycleBytes: number, nodeGrowth: number, listenerGrowth: number }} MemoryGrowth
 */

/**
 * Compares garbage-collected heap samples taken before and after the measured cycles.
 * @param {MemorySample | { unavailable: string }} before
 * @param {MemorySample | { unavailable: string }} after
 * @param {number} cycles
 * @returns {MemoryGrowth}
 */
export const memoryGrowth = (before, after, cycles) => {
  if ('unavailable' in before) return { available: false, reason: before.unavailable }
  if ('unavailable' in after) return { available: false, reason: after.unavailable }

  for (const sample of [before, after])
    for (const value of [sample.usedHeapBytes, sample.nodes, sample.listeners])
      if (!Number.isFinite(value) || value < 0)
        return { available: false, reason: 'The browser returned an invalid sample.' }

  const heapGrowthBytes = after.usedHeapBytes - before.usedHeapBytes

  return {
    available: true,
    unit: 'bytes',
    cycles,
    heapGrowthBytes,
    heapGrowthPerCycleBytes: Math.round(heapGrowthBytes / cycles),
    nodeGrowth: after.nodes - before.nodes,
    listenerGrowth: after.listeners - before.listeners
  }
}

/**
 * @typedef {{ opening: ReturnType<typeof summarizeFrames>, scroll: ReturnType<typeof summarizeFrames>,
 *   latency: ReturnType<typeof summarizeLatencies>, memory: MemoryGrowth }} RunResult
 */

/**
 * Flattens one run into comparable numbers. Unavailable memory becomes null.
 * @param {RunResult} run
 * @returns {Record<string, number | null>}
 */
export const runMetrics = run => ({
  openingP50Ms: run.opening.p50Ms,
  openingP95Ms: run.opening.p95Ms,
  openingMaxMs: run.opening.maxMs,
  openingLongFrames: run.opening.longFrames,
  scrollP50Ms: run.scroll.p50Ms,
  scrollP95Ms: run.scroll.p95Ms,
  scrollMaxMs: run.scroll.maxMs,
  scrollLongFrames: run.scroll.longFrames,
  latencyP50Ms: run.latency.p50Ms,
  latencyP95Ms: run.latency.p95Ms,
  latencyMaxMs: run.latency.maxMs,
  heapGrowthBytes: run.memory.available ? run.memory.heapGrowthBytes : null,
  heapGrowthPerCycleBytes: run.memory.available ? run.memory.heapGrowthPerCycleBytes : null,
  nodeGrowth: run.memory.available ? run.memory.nodeGrowth : null,
  listenerGrowth: run.memory.available ? run.memory.listenerGrowth : null
})

/** @param {number[]} values */
export const median = values => {
  if (values.length === 0) return null

  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)

  return sorted.length % 2 ? sorted[middle] : round((sorted[middle - 1] + sorted[middle]) / 2)
}

/**
 * Takes the median of every metric across runs, skipping runs where it was unavailable.
 * @param {RunResult[]} runs
 */
export const medianMetrics = runs => {
  const rows = runs.map(runMetrics)
  /** @type {Record<string, number | null>} */
  const result = {}

  for (const key of Object.keys(rows[0] ?? {}))
    result[key] = median(rows.map(row => row[key]).filter(value => typeof value === 'number'))

  return result
}

/**
 * @typedef {{ profile: Record<string, unknown>, fixtures: { id: string, median: Record<string, number | null> }[] }} Report
 */

/**
 * Parses a saved report and checks that it has the shape this probe writes.
 * @param {string} json
 * @returns {Report}
 */
export const readReport = json => {
  /** @type {unknown} */
  let value

  try {
    value = JSON.parse(json)
  } catch (error) {
    throw new ProbeError(`The baseline is not valid JSON: ${error instanceof Error ? error.message : String(error)}`, {
      cause: error
    })
  }

  const fixtures = typeof value === 'object' && value !== null ? Reflect.get(value, 'fixtures') : undefined
  const profile = typeof value === 'object' && value !== null ? Reflect.get(value, 'profile') : undefined
  const valid =
    Array.isArray(fixtures) &&
    typeof profile === 'object' &&
    profile !== null &&
    fixtures.every(
      fixture =>
        typeof fixture === 'object' &&
        fixture !== null &&
        typeof fixture.id === 'string' &&
        typeof fixture.median === 'object' &&
        fixture.median !== null
    )

  if (!valid) throw new ProbeError('The baseline is not a mobile interaction report.')

  return /** @type {Report} */ (value)
}

/**
 * Lists metric changes between two reports and any profile differences that make them unequal.
 * @param {Report} baseline
 * @param {Report} current
 */
export const compareReports = (baseline, current) => {
  /** @type {string[]} */
  const warnings = []

  for (const key of new Set([...Object.keys(baseline.profile), ...Object.keys(current.profile)])) {
    const before = JSON.stringify(baseline.profile[key])
    const after = JSON.stringify(current.profile[key])

    if (before !== after)
      warnings.push(`Profile ${key} differs: ${before ?? 'missing'} before, ${after ?? 'missing'} now.`)
  }

  /** @type {{ fixture: string, metric: string, before: number, after: number, delta: number, percent: number | null }[]} */
  const changes = []

  for (const fixture of current.fixtures) {
    const previous = baseline.fixtures.find(entry => entry.id === fixture.id)

    if (!previous) {
      warnings.push(`The baseline has no ${fixture.id} fixture.`)
      continue
    }

    for (const [metric, after] of Object.entries(fixture.median)) {
      const before = previous.median[metric]

      if (typeof before !== 'number' || typeof after !== 'number') continue

      changes.push({
        fixture: fixture.id,
        metric,
        before,
        after,
        delta: round(after - before),
        percent: before === 0 ? null : round(((after - before) / Math.abs(before)) * 100)
      })
    }
  }

  return { changes, warnings }
}

/**
 * Maps a request path to the build files that may serve it, or none when it leaves the directory.
 * @param {string} directory absolute build directory
 * @param {string} pathname decoded URL path
 */
export const staticCandidates = (directory, pathname) => {
  const root = path.resolve(directory)
  const route = pathname === '/' ? '/index.html' : pathname
  const files = path.extname(route)
    ? [path.resolve(root, `.${route}`)]
    : [path.resolve(root, `.${route}.html`), path.resolve(root, `.${route}`, 'index.html')]

  return files.filter(file => file.startsWith(`${root}${path.sep}`))
}

/**
 * @param {string} url
 * @param {string} origin the local server origin
 */
export const isLocalRequest = (url, origin) => {
  try {
    const parsed = new URL(url)

    return parsed.origin === origin || parsed.protocol === 'data:' || parsed.protocol === 'blob:'
  } catch {
    return false
  }
}

/** @param {number} bytes */
const formatBytes = bytes => `${bytes >= 0 ? '+' : ''}${round(bytes / 1024)} KiB`

/**
 * @param {{ id: string, route: string, runs: RunResult[], median: Record<string, number | null>, blocked: string[] }} fixture
 */
export const formatFixture = fixture => {
  const m = fixture.median
  const memory = fixture.runs.find(run => run.memory.available)?.memory
  const lines = [
    `${fixture.id} ${fixture.route} (median of ${fixture.runs.length} runs)`,
    `  opening frames   p50 ${m.openingP50Ms} ms, p95 ${m.openingP95Ms} ms, max ${m.openingMaxMs} ms, ${m.openingLongFrames} over ${longFrameMs} ms`,
    `  touch scroll     p50 ${m.scrollP50Ms} ms, p95 ${m.scrollP95Ms} ms, max ${m.scrollMaxMs} ms, ${m.scrollLongFrames} over ${longFrameMs} ms`,
    `  tap to paint     p50 ${m.latencyP50Ms} ms, p95 ${m.latencyP95Ms} ms, max ${m.latencyMaxMs} ms`,
    memory?.available && typeof m.heapGrowthBytes === 'number'
      ? `  memory growth    JS heap ${formatBytes(m.heapGrowthBytes)} over ${memory.cycles} cycles (${formatBytes(m.heapGrowthPerCycleBytes ?? 0)} per cycle), DOM nodes ${m.nodeGrowth}, listeners ${m.listenerGrowth}`
      : `  memory growth    unavailable: ${fixture.runs.map(run => (run.memory.available ? '' : run.memory.reason)).find(Boolean) ?? 'no sample'}`
  ]

  if (fixture.blocked.length > 0) lines.push(`  blocked external requests: ${fixture.blocked.join(', ')}`)

  return lines.join('\n')
}

/** @param {ReturnType<typeof compareReports>} comparison */
export const formatComparison = ({ changes, warnings }) =>
  [
    'Compared with the baseline (after - before):',
    ...warnings.map(warning => `  WARN ${warning}`),
    ...changes.map(
      ({ fixture, metric, before, after, delta, percent }) =>
        `  ${fixture} ${metric}: ${before} -> ${after} (${delta >= 0 ? '+' : ''}${delta}${percent === null ? '' : `, ${percent >= 0 ? '+' : ''}${percent}%`})`
    )
  ].join('\n')
