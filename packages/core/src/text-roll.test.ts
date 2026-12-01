import { describe, expect, test as it } from 'vitest'

import {
  countLumenTextRollGlyphs,
  lumenTextRollDefaultStagger,
  lumenTextRollMaxGlyphs,
  normalizeLumenTextRollMode,
  normalizeLumenTextRollStagger,
  resolveLumenTextRoll,
  segmentLumenTextRoll,
  splitLumenTextRollGraphemes
} from './text-roll.js'

const hasSegmenter = typeof Intl.Segmenter === 'function'

describe('splitLumenTextRollGraphemes', () => {
  it.runIf(hasSegmenter)('keeps emoji sequences and combining marks whole', () => {
    const combining = `e${String.fromCodePoint(0x301)}`
    const composed = String.fromCodePoint(0xe9)

    expect(splitLumenTextRollGraphemes(`${combining}x${composed}`)).toEqual([combining, 'x', composed])
    expect(splitLumenTextRollGraphemes('a👩‍👩‍👧b')).toEqual(['a', '👩‍👩‍👧', 'b'])
    expect(splitLumenTextRollGraphemes('🇨🇴!')).toEqual(['🇨🇴', '!'])
  })

  it('falls back to code points without a segmenter', () => {
    expect(splitLumenTextRollGraphemes('a😀b', null)).toEqual(['a', '😀', 'b'])
  })

  it('uses a supplied segmenter', () => {
    const segmenter = { segment: (input: string) => [{ segment: input }] }

    expect(splitLumenTextRollGraphemes('whole', segmenter)).toEqual(['whole'])
  })
})

describe('segmentLumenTextRoll', () => {
  it('groups words, preserves whitespace, and indexes glyphs across words', () => {
    const tokens = segmentLumenTextRoll('  Hi  there ')

    expect(tokens).toEqual([
      { kind: 'space', text: '  ' },
      {
        glyphs: [
          { character: 'H', index: 0 },
          { character: 'i', index: 1 }
        ],
        kind: 'word'
      },
      { kind: 'space', text: '  ' },
      {
        glyphs: ['t', 'h', 'e', 'r', 'e'].map((character, offset) => ({ character, index: 2 + offset })),
        kind: 'word'
      },
      { kind: 'space', text: ' ' }
    ])
    expect(countLumenTextRollGlyphs(tokens)).toBe(7)
  })

  it('returns nothing for empty text', () => {
    expect(segmentLumenTextRoll('')).toEqual([])
  })

  it('handles adversarial-length input linearly', () => {
    const text = 'ab cd́ '.repeat(15_000)
    const started = performance.now()
    const tokens = segmentLumenTextRoll(text)

    expect(performance.now() - started).toBeLessThan(2000)
    expect(text.length).toBeGreaterThan(100_000)
    expect(countLumenTextRollGlyphs(tokens)).toBeGreaterThan(50_000)
  })
})

describe('normalizers', () => {
  it('mode defaults to line', () => {
    expect(normalizeLumenTextRollMode('chars')).toBe('chars')
    expect(normalizeLumenTextRollMode('line')).toBe('line')
    expect(normalizeLumenTextRollMode('letters')).toBe('line')
    expect(normalizeLumenTextRollMode(undefined)).toBe('line')
  })

  it('stagger clamps to 0..60 and falls back to 18', () => {
    expect(normalizeLumenTextRollStagger(undefined)).toBe(lumenTextRollDefaultStagger)
    expect(normalizeLumenTextRollStagger('')).toBe(lumenTextRollDefaultStagger)
    expect(normalizeLumenTextRollStagger('abc')).toBe(lumenTextRollDefaultStagger)
    expect(normalizeLumenTextRollStagger(Number.NaN)).toBe(lumenTextRollDefaultStagger)
    expect(normalizeLumenTextRollStagger(Number.POSITIVE_INFINITY)).toBe(lumenTextRollDefaultStagger)
    expect(normalizeLumenTextRollStagger(-5)).toBe(0)
    expect(normalizeLumenTextRollStagger(400)).toBe(60)
    expect(normalizeLumenTextRollStagger('24')).toBe(24)
    expect(normalizeLumenTextRollStagger(12.6)).toBe(13)
  })
})

describe('resolveLumenTextRoll', () => {
  it('line mode carries no tokens', () => {
    expect(resolveLumenTextRoll({ text: 'Send' })).toEqual({ mode: 'line', stagger: 18, text: 'Send', tokens: [] })
  })

  it('chars mode segments the label', () => {
    const model = resolveLumenTextRoll({ mode: 'chars', stagger: 30, text: 'Go now' })

    expect(model.mode).toBe('chars')
    expect(model.stagger).toBe(30)
    expect(countLumenTextRollGlyphs(model.tokens)).toBe(5)
  })

  it('chars mode degrades to line for blank or oversized labels', () => {
    expect(resolveLumenTextRoll({ mode: 'chars', text: '   ' }).mode).toBe('line')

    const long = 'x'.repeat(lumenTextRollMaxGlyphs + 1)

    expect(resolveLumenTextRoll({ mode: 'chars', text: long })).toEqual({
      mode: 'line',
      stagger: 18,
      text: long,
      tokens: []
    })
    expect(resolveLumenTextRoll({ mode: 'chars', text: 'x'.repeat(lumenTextRollMaxGlyphs) }).mode).toBe('chars')
  })
})
