import { describe, expect, test as it } from 'vitest'

import {
  type BenchmarkPhase,
  benchmarkLibraries,
  benchmarkReplicates,
  formatMillions,
  formatMinutes,
  formatThousands,
  formatUsd,
  getBenchmarkLibraryResult,
  median,
  readBenchmarkReplicates
} from './ai-benchmark-replicates'

describe('benchmark replicate results', () => {
  it('reads every library, run and session from the recorded results', () => {
    expect(benchmarkReplicates.provenance.runs).toEqual(['r1', 'r2', 'r3'])
    expect(benchmarkReplicates.provenance.model).toBe('claude-sonnet-5-5')
    expect(benchmarkReplicates.provenance.lumenCommit).toBe('f80e8d3e9')
    expect(benchmarkReplicates.libraries.map(result => result.library.id)).toEqual(
      benchmarkLibraries.map(library => library.id)
    )
    expect(benchmarkReplicates.sessionCount).toBe(45)

    for (const result of benchmarkReplicates.libraries) {
      expect(result.runs).toHaveLength(3)

      for (const run of result.runs) expect(run.checksTotal).toBe(48)
    }
  })

  it('matches the README replicate table for Lumen', () => {
    const lumen = getBenchmarkLibraryResult('lumen')

    expect(formatMillions(lumen.tokens.median)).toBe('2.27M')
    expect(formatMillions(lumen.tokens.min)).toBe('1.96M')
    expect(formatMillions(lumen.tokens.max)).toBe('2.53M')
    expect(formatUsd(lumen.costUsd.median)).toBe('$1.58')
    expect(formatUsd(lumen.costUsd.min)).toBe('$1.56')
    expect(formatUsd(lumen.costUsd.max)).toBe('$1.62')
    expect(formatMinutes(lumen.minutes.median)).toBe('8.2')
    expect(formatThousands(lumen.peakContextTokens.median)).toBe('90K')
    expect(formatThousands(lumen.fieldnoteJsGzipBytes.max)).toBe('254K')
    expect(lumen.mcpCalls.median).toBe(13)
    expect(lumen.runs.map(run => [run.checksPassed, run.axeViolationNodes, run.maxOverflowPx])).toEqual([
      [48, 0, 0],
      [48, 0, 0],
      [48, 0, 0]
    ])
  })

  it('keeps the other libraries’ ranges and failures', () => {
    const shadcn = getBenchmarkLibraryResult('shadcn')
    const mui = getBenchmarkLibraryResult('mui')
    const antd = getBenchmarkLibraryResult('antd')
    const mantine = getBenchmarkLibraryResult('mantine')

    expect(formatMillions(shadcn.tokens.median)).toBe('2.35M')
    expect(formatMillions(shadcn.tokens.max)).toBe('3.30M')
    expect(formatThousands(shadcn.mcpResultChars.median)).toBe('15K')
    expect(shadcn.runs.map(run => run.axeViolationRules)).toEqual([[], ['scrollable-region-focusable'], []])
    expect(formatMillions(mui.tokens.median)).toBe('3.03M')
    expect(mui.runs.map(run => run.maxOverflowPx > 0)).toEqual([true, false, true])
    expect(formatMillions(antd.tokens.min)).toBe('2.22M')
    expect(formatMillions(antd.tokens.max)).toBe('4.41M')
    expect(antd.runs.map(run => run.failedChecks)).toEqual([[], [], ['create-project']])
    expect(formatUsd(mantine.costUsd.median)).toBe('$2.24')
    expect(mantine.runs.map(run => run.failedChecks)).toEqual([['dialog-focus-restored'], [], []])
    expect(formatMillions(antd.sessionTokens.grow.median)).toBe('0.44M')
    expect(formatMillions(antd.sessionTokens.ledger.median)).toBe('0.34M')
  })

  it('matches the README Team-only style values', () => {
    expect(
      benchmarkReplicates.libraries.map(result => [
        result.library.id,
        result.teamOnlyStyleValues.median,
        result.teamOnlyStyleValues.min,
        result.teamOnlyStyleValues.max
      ])
    ).toEqual([
      ['lumen', 2, 2, 2],
      ['shadcn', 1, 0, 2],
      ['mui', 2, 0, 2],
      ['antd', 0, 0, 1],
      ['mantine', 0, 0, 1]
    ])
  })

  it('supports every comparison the /benchmark page states', () => {
    const lumen = getBenchmarkLibraryResult('lumen')
    const shadcn = getBenchmarkLibraryResult('shadcn')
    const mui = getBenchmarkLibraryResult('mui')
    const antd = getBenchmarkLibraryResult('antd')
    const mantine = getBenchmarkLibraryResult('mantine')
    const others = benchmarkReplicates.libraries.filter(result => result.library.id !== 'lumen')

    expect(lumen.costUsd.max).toBeLessThan(Math.min(...others.map(result => result.costUsd.min)))
    expect(shadcn.sessionTokens.grow.median).toBeLessThan(lumen.sessionTokens.grow.median)
    expect(antd.sessionTokens.grow.median).toBeLessThan(lumen.sessionTokens.grow.median)
    expect(antd.sessionTokens.ledger.median).toBeLessThan(lumen.sessionTokens.ledger.median)
    expect(mantine.sessionTokens.ledger.median).toBeLessThan(lumen.sessionTokens.ledger.median)
    expect(shadcn.mcpResultChars.median).toBeLessThan(lumen.mcpResultChars.median)
    expect(antd.tokens.min).toBeLessThan(lumen.tokens.max)
    expect(shadcn.tokens.median).toBeGreaterThanOrEqual(lumen.tokens.min)
    expect(shadcn.tokens.median).toBeLessThanOrEqual(lumen.tokens.max)
    expect(mui.mcpCalls.median).toBeLessThan(lumen.mcpCalls.median)
    expect(antd.requests.median).toBeLessThan(lumen.requests.median)
    // One sentence names Ant Design's median for both libraries, and says Lumen's held in every run.
    expect(mantine.teamOnlyStyleValues.median).toBe(antd.teamOnlyStyleValues.median)
    expect(antd.teamOnlyStyleValues.median).toBeLessThan(lumen.teamOnlyStyleValues.min)
    expect(shadcn.teamOnlyStyleValues.median).toBeLessThan(lumen.teamOnlyStyleValues.min)
    expect(lumen.teamOnlyStyleValues.min).toBe(lumen.teamOnlyStyleValues.max)

    const sessionSpread = (phase: BenchmarkPhase): number => {
      const medians = benchmarkReplicates.libraries.map(result => result.sessionTokens[phase].median)

      return Math.max(...medians) - Math.min(...medians)
    }

    expect(sessionSpread('build')).toBeGreaterThan(sessionSpread('grow'))
    expect(sessionSpread('build')).toBeGreaterThan(sessionSpread('ledger'))
  })

  it('takes the median of odd and even counts', () => {
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 3, 2])).toBe(2.5)
    expect(() => median([])).toThrow('at least one value')
  })

  it('names the failing path when the document has the wrong shape', () => {
    expect(() => readBenchmarkReplicates(null)).toThrow('document must be an object')
    expect(() => readBenchmarkReplicates({ provenance: { replicates: [] }, replicates: {} })).toThrow(
      'provenance.replicates must name at least one run'
    )
    expect(() =>
      readBenchmarkReplicates({ provenance: { replicates: ['r1'] }, replicates: { r1: { 'lumen-tools': {} } } })
    ).toThrow('replicates.r1.lumen-tools.build must be an object')
    expect(() =>
      readBenchmarkReplicates({
        provenance: { replicates: ['r1'] },
        replicates: {
          r1: {
            'lumen-tools': {
              build: {
                bundle: { jsGzipBytes: 1 },
                checks: {},
                summary: {},
                tools: {},
                usage: { costUsd: -1, usage: {} }
              }
            }
          }
        }
      })
    ).toThrow('replicates.r1.lumen-tools.build.summary.checksPassed must be a non-negative number')
  })

  it('rejects fractional counts, impossible check totals and a missing Team page drift', () => {
    const session = (summary: Readonly<Record<string, unknown>>, drift: unknown = { Team: { colors: 0 } }) => ({
      bundle: { jsGzipBytes: 1 },
      checks: {},
      drift,
      summary: {
        axeViolationNodes: 0,
        axeViolationRules: [],
        checksPassed: 1,
        checksTotal: 1,
        maxOverflowPx: 0,
        ...summary
      },
      tools: { mcpCalls: 1, mcpResultChars: 1 },
      usage: { costUsd: 0.1, durationMs: 1, peakContextTokens: 1, requests: 1, usage: { total: 1 } }
    })
    const document = (build: unknown, grow: unknown = session({})) => ({
      provenance: { replicates: ['r1'] },
      replicates: { r1: { 'lumen-tools': { build, grow, ledger: session({}) } } }
    })

    expect(() => readBenchmarkReplicates(document(session({ checksPassed: 1.5 })))).toThrow(
      'replicates.r1.lumen-tools.build.summary.checksPassed must be a whole number'
    )
    expect(() => readBenchmarkReplicates(document(session({ checksPassed: 2 })))).toThrow(
      'replicates.r1.lumen-tools.build.summary.checksPassed must not exceed checksTotal'
    )
    expect(() => readBenchmarkReplicates(document(session({}), session({}, {})))).toThrow(
      'replicates.r1.lumen-tools.grow.drift.Team must be an object'
    )
    expect(() => readBenchmarkReplicates(document(session({}), session({}, { Team: { colors: 0.5 } })))).toThrow(
      'replicates.r1.lumen-tools.grow.drift.Team.colors must be a whole number'
    )
  })
})
