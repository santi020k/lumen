import { afterEach, describe, expect, test as it, vi } from 'vitest'

import {
  type LumenSplitTextPart,
  normalizeLumenSplitTextBy,
  normalizeLumenSplitTextCount,
  normalizeLumenSplitTextTrigger,
  splitLumenText
} from './split-text.js'

const items = (parts: LumenSplitTextPart[]): string[] =>
  parts.flatMap(part => (part.kind === 'word' ? part.items.map(item => item.value) : []))

const joined = (parts: LumenSplitTextPart[]): string => parts.map(part => part.value).join('')

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('splitLumenText', () => {
  it('splits words and keeps whitespace runs outside the masked items', () => {
    const { count, parts } = splitLumenText('  Ship  calm\ninterfaces ')

    expect(parts.map(part => [part.kind, part.value])).toEqual([
      ['space', '  '],
      ['word', 'Ship'],
      ['space', '  '],
      ['word', 'calm'],
      ['space', '\n'],
      ['word', 'interfaces'],
      ['space', ' ']
    ])
    expect(count).toBe(3)
    expect(joined(parts)).toBe('  Ship  calm\ninterfaces ')
  })

  it('numbers items continuously from the offset', () => {
    const first = splitLumenText('Build faster', { offset: 0 })
    const second = splitLumenText('with Lumen', { offset: first.count })

    expect(second.parts.flatMap(part => (part.kind === 'word' ? part.items.map(item => item.index) : []))).toEqual([
      2, 3
    ])
  })

  it('splits characters per word with a shared index sequence', () => {
    const { count, parts } = splitLumenText('ab cd', { by: 'char', offset: 4 })

    expect(items(parts)).toEqual(['a', 'b', 'c', 'd'])
    expect(parts.flatMap(part => (part.kind === 'word' ? part.items.map(item => item.index) : []))).toEqual([
      4, 5, 6, 7
    ])
    expect(count).toBe(4)
  })

  it('keeps no-break spaces inside words so they keep their no-wrap meaning', () => {
    const { parts } = splitLumenText('10 km away')

    expect(parts.filter(part => part.kind === 'word').map(part => part.value)).toEqual(['10 km', 'away'])
  })

  it.each([
    ['Intl.Segmenter', false],
    ['fallback segmenter', true]
  ])('never breaks grapheme clusters with the %s', (_label, removeSegmenter) => {
    if (removeSegmenter) vi.stubGlobal('Intl', { ...Intl, Segmenter: undefined })

    const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}'
    const flag = '\u{1F1E8}\u{1F1F4}'
    const thumb = '\u{1F44D}\u{1F3FD}'
    const accent = 'é'
    const { parts } = splitLumenText(`${family}${flag}${thumb}${accent}`, { by: 'char' })

    expect(items(parts)).toEqual([family, flag, thumb, accent])
  })

  it('treats empty and non-string input safely', () => {
    expect(splitLumenText('')).toEqual({ count: 0, parts: [] })
    expect(splitLumenText(undefined)).toEqual({ count: 0, parts: [] })
    expect(splitLumenText(42).parts).toEqual([{ items: [{ index: 0, value: '42' }], kind: 'word', value: '42' }])
    expect(splitLumenText('   ').parts).toEqual([{ kind: 'space', value: '   ' }])
  })

  it('scans adversarial-length input linearly', () => {
    const word = 'a'.repeat(200_000)
    const spaced = `${' \t'.repeat(100_000)}x`
    const alternating = 'a '.repeat(100_000)
    const started = performance.now()

    expect(splitLumenText(word).count).toBe(1)
    expect(splitLumenText(spaced).parts).toHaveLength(2)
    expect(splitLumenText(alternating).count).toBe(100_000)
    expect(splitLumenText('ab'.repeat(50_000), { by: 'char' }).count).toBe(100_000)
    expect(performance.now() - started).toBeLessThan(2_000)
  })
})

describe('split text option normalization', () => {
  it('falls back to documented defaults for uncontrolled values', () => {
    expect(normalizeLumenSplitTextBy('char')).toBe('char')
    expect(normalizeLumenSplitTextBy('line')).toBe('word')
    expect(normalizeLumenSplitTextTrigger('load')).toBe('load')
    expect(normalizeLumenSplitTextTrigger('none')).toBe('none')
    expect(normalizeLumenSplitTextTrigger('hover')).toBe('visible')
    expect(normalizeLumenSplitTextCount('3.7')).toBe(3)
    expect(normalizeLumenSplitTextCount(-2)).toBe(0)
    expect(normalizeLumenSplitTextCount(Number.NaN, 40)).toBe(40)
    expect(normalizeLumenSplitTextCount(Number.POSITIVE_INFINITY, 40)).toBe(40)
  })
})
