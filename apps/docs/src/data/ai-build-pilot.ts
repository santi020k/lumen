// The app-scale pilot in examples/ai-benchmark. Keep these numbers identical to
// examples/ai-benchmark/results.json; that file holds the full evidence and provenance.

export interface PilotArm {
  /** Behavior checks passed out of `aiBuildPilot.checksTotal`. */
  checksPassed: number
  /** Hand-written CSS lines. */
  cssLines: number
  /** Distinct background colors used across all pages. */
  distinctBackgrounds: number
  id: string
  label: string
  /** Largest single model request: uncached input, cache writes and cache reads. */
  peakContextTokens: number
  /** TypeScript and CSS lines the agent wrote. */
  sourceLines: number
  /** Input (cached and uncached) plus output across the whole run. */
  totalTokens: number
  turns: number
}

export interface PilotSummary {
  arms: readonly PilotArm[]
  checksTotal: number
  client: string
  effort: string
  /** First and last run dates, as ISO dates. */
  measured: { from: string; to: string }
  model: string
  runsPerArm: number
}

const arms: readonly PilotArm[] = [
  {
    checksPassed: 18,
    cssLines: 1_767,
    distinctBackgrounds: 24,
    id: 'vanilla',
    label: 'No UI library',
    peakContextTokens: 104_236,
    sourceLines: 3_953,
    totalTokens: 1_724_304,
    turns: 49
  },
  {
    checksPassed: 18,
    cssLines: 446,
    distinctBackgrounds: 9,
    id: 'lumen-docs',
    label: 'Lumen, README and types',
    peakContextTokens: 266_833,
    sourceLines: 1_872,
    totalTokens: 20_850_058,
    turns: 154
  },
  {
    checksPassed: 18,
    cssLines: 269,
    distinctBackgrounds: 10,
    id: 'lumen-mcp',
    label: 'Lumen, skill and MCP',
    peakContextTokens: 219_720,
    sourceLines: 1_631,
    totalTokens: 7_954_285,
    turns: 89
  },
  {
    checksPassed: 18,
    cssLines: 360,
    distinctBackgrounds: 12,
    id: 'lumen-mcp-v2',
    label: 'Lumen, skill and MCP, first fixes',
    peakContextTokens: 165_537,
    sourceLines: 1_666,
    totalTokens: 7_183_863,
    turns: 94
  },
  {
    checksPassed: 18,
    cssLines: 346,
    distinctBackgrounds: 12,
    id: 'lumen-mcp-v3',
    label: 'Lumen, skill and MCP, contract gaps closed',
    peakContextTokens: 187_126,
    sourceLines: 1_643,
    totalTokens: 7_729_211,
    turns: 101
  },
  {
    checksPassed: 18,
    cssLines: 360,
    distinctBackgrounds: 10,
    id: 'lumen-mcp-v4',
    label: 'Lumen, skill, MCP and CLI, batch call and type files',
    peakContextTokens: 133_936,
    sourceLines: 1_443,
    totalTokens: 6_299_787,
    turns: 87
  },
  {
    checksPassed: 18,
    cssLines: 278,
    distinctBackgrounds: 11,
    id: 'lumen-mcp-v5',
    label: 'Lumen, skill router, project-scoped MCP and CLI',
    peakContextTokens: 141_314,
    sourceLines: 1_451,
    totalTokens: 3_323_087,
    turns: 57
  }
]

export const aiBuildPilot: PilotSummary = {
  arms,
  checksTotal: 18,
  client: 'Claude Code 2.1.326',
  effort: 'high',
  measured: { from: '2026-12-04', to: '2026-12-05' },
  model: 'claude-opus-5-5',
  runsPerArm: 1
}
