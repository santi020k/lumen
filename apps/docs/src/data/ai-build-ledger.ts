/**
 * AI build ledger: the AI tokens and Git changes that went into Lumen.
 *
 * Token totals come from the local client logs on the maintainer's development Mac. They are
 * client-reported usage, not invoices. The method and limits are published at
 * /guides/measure-ai-ui-token-usage#build-ledger; update this snapshot and that page together.
 */

export interface LedgerClient {
  /** Cached input the model re-read from the provider's prompt cache. */
  readonly cachedInputTokens: number
  readonly client: 'Antigravity' | 'Claude Code' | 'Codex'
  /** What the local logs cover and what they miss. */
  readonly coverage: string
  /** First and last day with recorded usage, ISO 8601. */
  readonly from: string
  readonly outputTokens: number
  readonly to: string
  readonly uncachedInputTokens: number
}

export interface LedgerGit {
  readonly commits: number
  readonly firstCommit: string
  readonly linesAdded: number
  readonly linesDeleted: number
  readonly revision: string
}

const clients: readonly LedgerClient[] = [
  {
    cachedInputTokens: 21_135_957_120,
    client: 'Codex',
    coverage: '1,109 sessions, including subagents and automatic reviews.',
    from: '2026-07-23',
    outputTokens: 45_480_198,
    to: '2026-12-03',
    uncachedInputTokens: 396_440_856
  },
  {
    cachedInputTokens: 17_108_318_054,
    client: 'Claude Code',
    coverage: '74 sessions and 448 subagent transcripts. Claude Code keeps about 30 days of local logs.',
    from: '2026-11-22',
    outputTokens: 50_430_002,
    to: '2026-12-04',
    uncachedInputTokens: 262_445_944
  },
  {
    cachedInputTokens: 483_019_381,
    client: 'Antigravity',
    coverage: '41 of 116 conversations. The 75 from October 3 to 6 have no local usage records.',
    from: '2026-11-16',
    outputTokens: 3_309_738,
    to: '2026-12-04',
    uncachedInputTokens: 31_236_716
  }
]

export const clientTotal = (client: LedgerClient): number =>
  client.cachedInputTokens + client.uncachedInputTokens + client.outputTokens

const sum = (pick: (client: LedgerClient) => number): number =>
  clients.reduce((total, client) => total + pick(client), 0)

export const aiBuildLedger = {
  clients,
  git: {
    commits: 1061,
    firstCommit: '2026-07-03',
    linesAdded: 2_386_771,
    linesDeleted: 494_491,
    revision: 'ef34ddc99'
  } satisfies LedgerGit,
  measuredOn: '2026-12-04',
  totals: {
    cachedInputTokens: sum(client => client.cachedInputTokens),
    outputTokens: sum(client => client.outputTokens),
    tokens: sum(clientTotal),
    uncachedInputTokens: sum(client => client.uncachedInputTokens)
  }
} as const

const compactFormat = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
  notation: 'compact'
})

/** Formats a count as 39B, 97.3M or 488K. */
export const compactCount = (value: number): string => compactFormat.format(value)
