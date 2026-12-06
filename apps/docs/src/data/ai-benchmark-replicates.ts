import replicateResults from '../../../../examples/ai-benchmark/replicate-results.json'

/**
 * The replicate round of the UI library agent benchmark: five React UI libraries, each used with
 * the agent skill and MCP server it publishes, three runs of the same three sessions. The source
 * of truth is `examples/ai-benchmark/replicate-results.json`; this module reads it as untrusted
 * input and derives the numbers the `/benchmark` page shows. The README tables in
 * `examples/ai-benchmark/README.md#replicate-round-three-runs-of-the-tools-required-approaches`
 * come from the same file through `harness/replicate-tables.mjs` and use the same arithmetic.
 */

export const benchmarkPhases = ['build', 'grow', 'ledger'] as const

export type BenchmarkPhase = (typeof benchmarkPhases)[number]

export const benchmarkPhaseLabels: Readonly<Record<BenchmarkPhase, string>> = {
  build: 'Fieldnote',
  grow: 'Team page',
  ledger: 'Ledger'
}

export interface BenchmarkLibrary {
  /** Short id used in screenshot file names. */
  id: 'antd' | 'lumen' | 'mantine' | 'mui' | 'shadcn'
  /** The approach key in the results file. */
  approach: string
  label: string
  /** The UI packages and versions the sessions installed. */
  ui: string
  /** The agent tooling each session had to load. */
  tooling: string
}

export const benchmarkLibraries: readonly BenchmarkLibrary[] = [
  {
    approach: 'lumen-tools',
    id: 'lumen',
    label: 'Lumen',
    tooling: 'The lumen-ui skill and the Lumen MCP server',
    ui: '@santi020k/lumen-react 6.0.0, an unpublished build from f80e8d3e9'
  },
  {
    approach: 'shadcn-tools',
    id: 'shadcn',
    label: 'shadcn/ui',
    tooling: 'The shadcn skills (shadcn-ui/ui at 28ec0d7) and the shadcn MCP server',
    ui: 'shadcn/ui 4.24.1 with Base UI and Tailwind CSS 4.3.5'
  },
  {
    approach: 'mui-tools',
    id: 'mui',
    label: 'Material UI',
    tooling: 'The MUI Claude Code plugin skills (mui/material-ui at eb5ec30) and @mui/mcp 0.1.11',
    ui: '@mui/material and @mui/icons-material 9.6.0 with Emotion'
  },
  {
    approach: 'antd-tools',
    id: 'antd',
    label: 'Ant Design',
    tooling: 'What antd setup --client claude writes: a skill, a CLAUDE.md and its MCP server',
    ui: 'antd 6.7.2 and @ant-design/cli 6.7.2'
  },
  {
    approach: 'mantine-tools',
    id: 'mantine',
    label: 'Mantine',
    tooling: 'The mantinedev/skills skills at cc099a7 and @mantine/mcp-server 9.9.0',
    ui: '@mantine/core, @mantine/hooks and @mantine/notifications 9.9.0'
  }
]

/** One Claude Code session's measurements. */
interface BenchmarkSession {
  /** Every token the session's model requests used, cached input included. */
  tokens: number
  requests: number
  durationMs: number
  /** Claude Code's cost estimate at API prices, not a bill. */
  costUsd: number
  /** The largest single prompt in the session. */
  peakContextTokens: number
  mcpCalls: number
  mcpResultChars: number
  checksPassed: number
  checksTotal: number
  axeViolationNodes: number
  axeViolationRules: readonly string[]
  /** How far the widest page ran past the viewport, in CSS pixels. */
  maxOverflowPx: number
  failedChecks: readonly string[]
  jsGzipBytes: number
}

/** One library's three sessions in one run, with the run totals the README reports. */
export interface BenchmarkRun {
  run: string
  sessions: Readonly<Record<BenchmarkPhase, BenchmarkSession>>
  tokens: number
  requests: number
  minutes: number
  costUsd: number
  peakContextTokens: number
  mcpCalls: number
  mcpResultChars: number
  checksPassed: number
  checksTotal: number
  axeViolationNodes: number
  axeViolationRules: readonly string[]
  maxOverflowPx: number
  failedChecks: readonly string[]
  /** Fieldnote's gzipped JavaScript. */
  fieldnoteJsGzipBytes: number
  /**
   * Computed style values (colors, backgrounds, type, radii, shadows, spacing, button and field
   * sizes) that appear on the Team page and on no other Fieldnote page.
   */
  teamOnlyStyleValues: number
}

export interface BenchmarkSpread {
  median: number
  min: number
  max: number
}

export interface BenchmarkLibraryResult {
  library: BenchmarkLibrary
  runs: readonly BenchmarkRun[]
  tokens: BenchmarkSpread
  sessionTokens: Readonly<Record<BenchmarkPhase, BenchmarkSpread>>
  requests: BenchmarkSpread
  minutes: BenchmarkSpread
  costUsd: BenchmarkSpread
  peakContextTokens: BenchmarkSpread
  mcpCalls: BenchmarkSpread
  mcpResultChars: BenchmarkSpread
  checksPassed: BenchmarkSpread
  axeViolationNodes: BenchmarkSpread
  fieldnoteJsGzipBytes: BenchmarkSpread
  teamOnlyStyleValues: BenchmarkSpread
}

interface BenchmarkProvenance {
  date: string
  claudeCode: string
  model: string
  effort: string
  lumenCommit: string
  runs: readonly string[]
  notes: readonly string[]
}

interface BenchmarkReplicateRound {
  provenance: BenchmarkProvenance
  libraries: readonly BenchmarkLibraryResult[]
  /** The session count: libraries × runs × three sessions. */
  sessionCount: number
}

type UnknownRecord = Readonly<Record<string, unknown>>

const fail = (message: string): never => {
  throw new Error(`Benchmark replicate results: ${message}`)
}

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const readRecord = (value: unknown, path: string): UnknownRecord =>
  isRecord(value) ? value : fail(`${path} must be an object`)

const readArray = (value: unknown, path: string): readonly unknown[] => {
  if (!Array.isArray(value)) return fail(`${path} must be an array`)

  const items: readonly unknown[] = value

  return items
}

const readString = (value: unknown, path: string): string =>
  typeof value === 'string' && value.length > 0 ? value : fail(`${path} must be a non-empty string`)

const readStrings = (value: unknown, path: string): readonly string[] =>
  readArray(value, path).map((item, index) => readString(item, `${path}[${index}]`))

const readNumber = (value: unknown, path: string): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : fail(`${path} must be a non-negative number`)

const readCount = (value: unknown, path: string): number => {
  const count = readNumber(value, path)

  return Number.isInteger(count) ? count : fail(`${path} must be a whole number`)
}

const readSession = (value: unknown, path: string): BenchmarkSession => {
  const session = readRecord(value, path)
  const usage = readRecord(session.usage, `${path}.usage`)
  const tokens = readRecord(usage.usage, `${path}.usage.usage`)
  const tools = readRecord(session.tools, `${path}.tools`)
  const summary = readRecord(session.summary, `${path}.summary`)
  const bundle = readRecord(session.bundle, `${path}.bundle`)
  const checks = readRecord(session.checks, `${path}.checks`)

  const failedChecks = Object.entries(checks)
    .filter(([name, check]) => readRecord(check, `${path}.checks.${name}`).ok !== true)
    .map(([name]) => name)
  const checksPassed = readCount(summary.checksPassed, `${path}.summary.checksPassed`)
  const checksTotal = readCount(summary.checksTotal, `${path}.summary.checksTotal`)

  if (checksPassed > checksTotal) return fail(`${path}.summary.checksPassed must not exceed checksTotal`)

  return {
    axeViolationNodes: readCount(summary.axeViolationNodes, `${path}.summary.axeViolationNodes`),
    axeViolationRules: readStrings(summary.axeViolationRules, `${path}.summary.axeViolationRules`),
    checksPassed,
    checksTotal,
    costUsd: readNumber(usage.costUsd, `${path}.usage.costUsd`),
    durationMs: readNumber(usage.durationMs, `${path}.usage.durationMs`),
    failedChecks,
    jsGzipBytes: readCount(bundle.jsGzipBytes, `${path}.bundle.jsGzipBytes`),
    maxOverflowPx: readNumber(summary.maxOverflowPx, `${path}.summary.maxOverflowPx`),
    mcpCalls: readCount(tools.mcpCalls, `${path}.tools.mcpCalls`),
    mcpResultChars: readCount(tools.mcpResultChars, `${path}.tools.mcpResultChars`),
    peakContextTokens: readCount(usage.peakContextTokens, `${path}.usage.peakContextTokens`),
    requests: readCount(usage.requests, `${path}.usage.requests`),
    tokens: readCount(tokens.total, `${path}.usage.usage.total`)
  }
}

const unique = (values: readonly string[]): readonly string[] => [...new Set(values)]

const sum = (sessions: readonly BenchmarkSession[], value: (session: BenchmarkSession) => number): number =>
  sessions.reduce((total, session) => total + value(session), 0)

/** Sums the Team page's style values that no other page uses, as `harness/replicate-tables.mjs` does. */
const readTeamOnlyStyleValues = (session: unknown, path: string): number => {
  const drift = readRecord(readRecord(session, path).drift, `${path}.drift`)
  const team = readRecord(drift.Team, `${path}.drift.Team`)

  return Object.entries(team).reduce(
    (total, [category, value]) => total + readCount(value, `${path}.drift.Team.${category}`),
    0
  )
}

const readRun = (value: unknown, run: string, path: string): BenchmarkRun => {
  const record = readRecord(value, path)
  const build = readSession(record.build, `${path}.build`)
  const grow = readSession(record.grow, `${path}.grow`)
  const ledger = readSession(record.ledger, `${path}.ledger`)
  const sessions = [build, grow, ledger]

  return {
    axeViolationNodes: sum(sessions, session => session.axeViolationNodes),
    axeViolationRules: unique(sessions.flatMap(session => session.axeViolationRules)),
    checksPassed: sum(sessions, session => session.checksPassed),
    checksTotal: sum(sessions, session => session.checksTotal),
    costUsd: sum(sessions, session => session.costUsd),
    failedChecks: unique(sessions.flatMap(session => session.failedChecks)),
    fieldnoteJsGzipBytes: build.jsGzipBytes,
    maxOverflowPx: Math.max(...sessions.map(session => session.maxOverflowPx)),
    mcpCalls: sum(sessions, session => session.mcpCalls),
    mcpResultChars: sum(sessions, session => session.mcpResultChars),
    minutes: sum(sessions, session => session.durationMs) / 60_000,
    peakContextTokens: Math.max(...sessions.map(session => session.peakContextTokens)),
    requests: sum(sessions, session => session.requests),
    run,
    sessions: { build, grow, ledger },
    teamOnlyStyleValues: readTeamOnlyStyleValues(record.grow, `${path}.grow`),
    tokens: sum(sessions, session => session.tokens)
  }
}

/** The middle value, or the mean of the two middle values for an even count. */
export const median = (values: readonly number[]): number => {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  const upper = sorted[middle]

  if (upper === undefined) return fail('a median needs at least one value')

  if (sorted.length % 2 === 1) return upper

  const lower = sorted[middle - 1]

  return lower === undefined ? upper : (lower + upper) / 2
}

const spread = (runs: readonly BenchmarkRun[], value: (run: BenchmarkRun) => number): BenchmarkSpread => {
  const values = runs.map(value)

  return { max: Math.max(...values), median: median(values), min: Math.min(...values) }
}

/** Reads a replicate results document. Throws with the failing path when the shape is wrong. */
export const readBenchmarkReplicates = (input: unknown): BenchmarkReplicateRound => {
  const document = readRecord(input, 'document')
  const provenanceRecord = readRecord(document.provenance, 'provenance')
  const replicates = readRecord(document.replicates, 'replicates')
  const runs = readStrings(provenanceRecord.replicates, 'provenance.replicates')

  if (runs.length === 0) return fail('provenance.replicates must name at least one run')

  const libraries = benchmarkLibraries.map(library => {
    const libraryRuns = runs.map(run => {
      const arms = readRecord(replicates[run], `replicates.${run}`)

      return readRun(arms[library.approach], run, `replicates.${run}.${library.approach}`)
    })

    return {
      axeViolationNodes: spread(libraryRuns, run => run.axeViolationNodes),
      checksPassed: spread(libraryRuns, run => run.checksPassed),
      costUsd: spread(libraryRuns, run => run.costUsd),
      fieldnoteJsGzipBytes: spread(libraryRuns, run => run.fieldnoteJsGzipBytes),
      library,
      mcpCalls: spread(libraryRuns, run => run.mcpCalls),
      mcpResultChars: spread(libraryRuns, run => run.mcpResultChars),
      minutes: spread(libraryRuns, run => run.minutes),
      peakContextTokens: spread(libraryRuns, run => run.peakContextTokens),
      requests: spread(libraryRuns, run => run.requests),
      runs: libraryRuns,
      sessionTokens: {
        build: spread(libraryRuns, run => run.sessions.build.tokens),
        grow: spread(libraryRuns, run => run.sessions.grow.tokens),
        ledger: spread(libraryRuns, run => run.sessions.ledger.tokens)
      },
      teamOnlyStyleValues: spread(libraryRuns, run => run.teamOnlyStyleValues),
      tokens: spread(libraryRuns, run => run.tokens)
    }
  })

  return {
    libraries,
    provenance: {
      claudeCode: readString(provenanceRecord.claudeCode, 'provenance.claudeCode'),
      date: readString(provenanceRecord.date, 'provenance.date'),
      effort: readString(provenanceRecord.effort, 'provenance.effort'),
      lumenCommit: readString(provenanceRecord.lumenCommit, 'provenance.lumenCommit'),
      model: readString(provenanceRecord.model, 'provenance.model'),
      notes: readStrings(provenanceRecord.notes, 'provenance.notes'),
      runs
    },
    sessionCount: libraries.length * runs.length * benchmarkPhases.length
  }
}

const recordedResults: unknown = replicateResults

export const benchmarkReplicates: BenchmarkReplicateRound = readBenchmarkReplicates(recordedResults)

export const getBenchmarkLibraryResult = (id: BenchmarkLibrary['id']): BenchmarkLibraryResult =>
  benchmarkReplicates.libraries.find(result => result.library.id === id) ?? fail(`no results for library ${id}`)

/** `2.27M`, as in the README tables. */
export const formatMillions = (value: number): string => `${(value / 1e6).toFixed(2)}M`

/** `90K`, as in the README tables. */
export const formatThousands = (value: number): string => `${Math.round(value / 1000)}K`

export const formatMinutes = (value: number): string => value.toFixed(1)

export const formatUsd = (value: number): string => `$${value.toFixed(2)}`
