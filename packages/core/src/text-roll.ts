/**
 * Pure helpers for the TextRoll label: grapheme splitting, word grouping, and prop
 * normalization shared by the Astro, React, and Web Component adapters.
 */

export type LumenTextRollMode = 'chars' | 'line'

export interface LumenTextRollGlyph {
  /** One user-perceived character (grapheme cluster). */
  character: string
  /** Position across the whole label, so the stagger travels through every word. */
  index: number
}

export type LumenTextRollToken = { glyphs: LumenTextRollGlyph[]; kind: 'word' } | { kind: 'space'; text: string }

export interface LumenTextRollSegmenter {
  segment: (input: string) => Iterable<{ segment: string }>
}

export const lumenTextRollDefaultStagger = 18
export const lumenTextRollMaxStagger = 60

/**
 * Labels with more glyphs than this render in line mode even when `chars` is requested, so
 * untrusted input cannot produce an unbounded number of nodes or an unbounded delay.
 */
export const lumenTextRollMaxGlyphs = 160

let cachedSegmenter: LumenTextRollSegmenter | null | undefined

const defaultSegmenter = (): LumenTextRollSegmenter | null => {
  if (cachedSegmenter !== undefined) return cachedSegmenter

  cachedSegmenter =
    typeof Intl === 'object' && typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
      : null

  return cachedSegmenter
}

/**
 * Splits text into grapheme clusters with `Intl.Segmenter`, falling back to code points when
 * the platform has no segmenter. Linear in the input length.
 */
export const splitLumenTextRollGraphemes = (
  text: string,
  segmenter: LumenTextRollSegmenter | null = defaultSegmenter()
): string[] => {
  if (!segmenter) return Array.from(text)

  const graphemes: string[] = []

  for (const { segment } of segmenter.segment(text)) graphemes.push(segment)

  return graphemes
}

const isWhitespace = (grapheme: string): boolean => grapheme.trim() === ''

/**
 * Groups a label into words of indexed glyphs and the whitespace runs between them. Whitespace
 * is kept verbatim and never receives an index.
 */
export const segmentLumenTextRoll = (
  text: string,
  segmenter: LumenTextRollSegmenter | null = defaultSegmenter()
): LumenTextRollToken[] => {
  const tokens: LumenTextRollToken[] = []
  let word: LumenTextRollGlyph[] = []
  let space = ''
  let index = 0

  const flushWord = () => {
    if (word.length > 0) tokens.push({ glyphs: word, kind: 'word' })

    word = []
  }

  const flushSpace = () => {
    if (space) tokens.push({ kind: 'space', text: space })

    space = ''
  }

  for (const grapheme of splitLumenTextRollGraphemes(text, segmenter)) {
    if (isWhitespace(grapheme)) {
      flushWord()

      space += grapheme
    } else {
      flushSpace()

      word.push({ character: grapheme, index })

      index += 1
    }
  }

  flushWord()

  flushSpace()

  return tokens
}

/** Counts the glyphs a segmented label will render. */
export const countLumenTextRollGlyphs = (tokens: readonly LumenTextRollToken[]): number =>
  tokens.reduce((total, token) => total + (token.kind === 'word' ? token.glyphs.length : 0), 0)

export const normalizeLumenTextRollMode = (value: unknown): LumenTextRollMode => (value === 'chars' ? 'chars' : 'line')

/** Clamps the per-glyph stagger to 0–60 ms; anything non-numeric falls back to 18 ms. */
export const normalizeLumenTextRollStagger = (value: unknown): number => {
  const parsed = typeof value === 'string' && value.trim() !== '' ? Number(value) : value

  if (typeof parsed !== 'number' || !Number.isFinite(parsed)) return lumenTextRollDefaultStagger

  return Math.min(lumenTextRollMaxStagger, Math.max(0, Math.round(parsed)))
}

export interface LumenTextRollModel {
  mode: LumenTextRollMode
  stagger: number
  text: string
  /** Present only in chars mode. */
  tokens: LumenTextRollToken[]
}

/**
 * Resolves what an adapter should render. Chars mode degrades to line mode for empty labels
 * and labels longer than `lumenTextRollMaxGlyphs`.
 */
export const resolveLumenTextRoll = (
  options: { mode?: unknown; stagger?: unknown; text: string },
  segmenter: LumenTextRollSegmenter | null = defaultSegmenter()
): LumenTextRollModel => {
  const text = options.text
  const stagger = normalizeLumenTextRollStagger(options.stagger)
  const requested = normalizeLumenTextRollMode(options.mode)

  if (requested === 'line' || text.trim() === '') return { mode: 'line', stagger, text, tokens: [] }

  const tokens = segmentLumenTextRoll(text, segmenter)

  if (countLumenTextRollGlyphs(tokens) > lumenTextRollMaxGlyphs) return { mode: 'line', stagger, text, tokens: [] }

  return { mode: 'chars', stagger, text, tokens }
}
