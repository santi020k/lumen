export type LumenSplitTextBy = 'char' | 'word'

export type LumenSplitTextTrigger = 'load' | 'none' | 'visible'

/** One masked, independently animated piece of text. */
export interface LumenSplitTextItem {
  index: number
  value: string
}

/**
 * A word keeps its characters together on one line; whitespace between words stays
 * outside every mask so wrapping, justification and copied text are unaffected.
 */
export type LumenSplitTextPart =
  | { kind: 'space', value: string } |
  { items: LumenSplitTextItem[], kind: 'word', value: string }

export interface LumenSplitTextOptions {
  by?: LumenSplitTextBy | undefined
  /** Starting stagger index, so several runs inside one heading continue one sequence. */
  offset?: number | undefined
}

export interface LumenSplitTextResult {
  /** Number of masked items; add it to `offset` to continue the stagger in a following run. */
  count: number
  parts: LumenSplitTextPart[]
}

export const normalizeLumenSplitTextBy = (value: unknown): LumenSplitTextBy => (
  value === 'char' ? 'char' : 'word'
)

export const normalizeLumenSplitTextTrigger = (value: unknown): LumenSplitTextTrigger => (
  value === 'load' || value === 'none' ? value : 'visible'
)

/** Clamp an uncontrolled numeric option to a finite, non-negative integer. */
export const normalizeLumenSplitTextCount = (value: unknown, fallback = 0): number => {
  const number = typeof value === 'number' ? value : Number(value)

  return Number.isFinite(number) && number > 0 ? Math.floor(number) : fallback
}

/** Breaking whitespace only; no-break spaces stay inside words to keep their no-wrap meaning. */
const breakingSpaces = new Set([0x20, 0x1680, 0x2028, 0x2029, 0x205f, 0x3000])

const isBreakingSpace = (code: number): boolean => (
  breakingSpaces.has(code) ||
  (code >= 0x09 && code <= 0x0d) ||
  (code >= 0x2000 && code <= 0x200a && code !== 0x2007)
)

const combiningMark = /^\p{M}$/u
const isRegionalIndicator = (code: number): boolean => code >= 0x1f1e6 && code <= 0x1f1ff

/** Code points that extend the previous grapheme in the fallback segmenter. */
const extendsCluster = (character: string, code: number): boolean => (
  code === 0x200d ||
  (code >= 0xfe00 && code <= 0xfe0f) ||
  (code >= 0x1f3fb && code <= 0x1f3ff) ||
  (code >= 0xe0020 && code <= 0xe007f) ||
  (code >= 0xe0100 && code <= 0xe01ef) ||
  combiningMark.test(character)
)

/** Linear fallback for runtimes without Intl.Segmenter; keeps common emoji and marks intact. */
const fallbackGraphemes = (value: string): string[] => {
  const clusters: string[] = []
  let current = ''
  let joinNext = false
  let pendingRegional = false

  for (const character of value) {
    const code = character.codePointAt(0) ?? 0
    const regional = isRegionalIndicator(code)

    if (current !== '' && (joinNext || extendsCluster(character, code) || (regional && pendingRegional))) {
      current += character

      pendingRegional = false
    } else {
      if (current !== '') clusters.push(current)

      current = character

      pendingRegional = regional
    }

    joinNext = code === 0x200d
  }

  if (current !== '') clusters.push(current)

  return clusters
}

const createGraphemeSplitter = (): ((value: string) => string[]) => {
  // Older engines (and some embedded runtimes) do not implement Intl.Segmenter.
  if (typeof Reflect.get(Intl, 'Segmenter') !== 'function') return fallbackGraphemes

  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

  return value => Array.from(segmenter.segment(value), entry => entry.segment)
}

/** Accept strings and primitive numbers; anything else renders no text rather than "[object Object]". */
const toLumenSplitTextValue = (text: unknown): string => {
  if (typeof text === 'string') return text

  return typeof text === 'number' || typeof text === 'bigint' ? text.toString() : ''
}

/**
 * Split uncontrolled text into words and whitespace with one linear scan. Character
 * splitting uses grapheme clusters so emoji, flags and combining marks are never broken.
 */
export const splitLumenText = (text: unknown, options: LumenSplitTextOptions = {}): LumenSplitTextResult => {
  const value = toLumenSplitTextValue(text)
  const by = normalizeLumenSplitTextBy(options.by)
  const offset = normalizeLumenSplitTextCount(options.offset)
  const graphemes = by === 'char' ? createGraphemeSplitter() : undefined
  const parts: LumenSplitTextPart[] = []
  let count = 0
  let start = 0

  const push = (end: number, space: boolean): void => {
    if (end <= start) return

    const run = value.slice(start, end)

    if (space) {
      parts.push({ kind: 'space', value: run })
    } else {
      const pieces = graphemes ? graphemes(run) : [run]

      parts.push({
        items: pieces.map(piece => ({ index: offset + count++, value: piece })),
        kind: 'word',
        value: run
      })
    }

    start = end
  }

  for (let index = 0; index < value.length; index += 1) {
    const space = isBreakingSpace(value.charCodeAt(index))
    const previousSpace = index > 0 && isBreakingSpace(value.charCodeAt(index - 1))

    if (index > 0 && space !== previousSpace) push(index, previousSpace)
  }

  push(value.length, value.length > 0 && isBreakingSpace(value.charCodeAt(value.length - 1)))

  return { count, parts }
}
