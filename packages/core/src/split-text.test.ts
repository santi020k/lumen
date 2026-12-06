import { afterEach, describe, expect, test as it, vi } from 'vitest'

import {
  type LumenSplitTextPart,
  lumenSplitTextStyleProperties,
  normalizeLumenSplitTextBy,
  normalizeLumenSplitTextCount,
  normalizeLumenSplitTextMaxDelay,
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
    expect(normalizeLumenSplitTextBy('paragraph')).toBe('word')
    expect(normalizeLumenSplitTextTrigger('load')).toBe('load')
    expect(normalizeLumenSplitTextTrigger('none')).toBe('none')
    expect(normalizeLumenSplitTextTrigger('hover')).toBe('visible')
    expect(normalizeLumenSplitTextCount('3.7')).toBe(3)
    expect(normalizeLumenSplitTextCount(-2)).toBe(0)
    expect(normalizeLumenSplitTextCount(Number.NaN, 40)).toBe(40)
    expect(normalizeLumenSplitTextCount(Number.POSITIVE_INFINITY, 40)).toBe(40)
  })
})

describe('line mode and maxDelay', () => {
  it('accepts line mode and renders words for it', () => {
    expect(normalizeLumenSplitTextBy('line')).toBe('line')
    expect(normalizeLumenSplitTextBy('lines')).toBe('word')

    const { count, parts } = splitLumenText('Ship calm interfaces', { by: 'line', offset: 2 })

    expect(items(parts)).toEqual(['Ship', 'calm', 'interfaces'])
    expect(count).toBe(3)
  })

  it.each([
    [500, 500],
    ['250', 250],
    [12.9, 12],
    [0, 0]
  ])('keeps a usable maxDelay %s', (value, expected) => {
    expect(normalizeLumenSplitTextMaxDelay(value)).toBe(expected)
  })

  it.each([undefined, null, '', -1, 'soon', Number.NaN, Number.POSITIVE_INFINITY, '9'.repeat(5_000)])(
    'ignores an unusable maxDelay %s',
    value => {
      expect(normalizeLumenSplitTextMaxDelay(value)).toBeUndefined()
    }
  )

  it('writes the stagger, the last stagger index and an optional maxDelay', () => {
    expect(lumenSplitTextStyleProperties({ count: 25, maxDelay: 500, offset: 0, stagger: 20 })).toEqual({
      '--ui-split-last': '24',
      '--ui-split-max-delay': '500ms',
      '--ui-split-stagger': '20ms'
    })
    expect(lumenSplitTextStyleProperties({ count: 3, offset: 4 })).toEqual({
      '--ui-split-last': '6',
      '--ui-split-stagger': '40ms'
    })
  })

  it('never writes a last index below one, so the CSS division stays defined', () => {
    expect(lumenSplitTextStyleProperties({ count: 0 })['--ui-split-last']).toBe('1')
    expect(lumenSplitTextStyleProperties({ count: 1 })['--ui-split-last']).toBe('1')
    expect(lumenSplitTextStyleProperties({ count: Number.NaN })['--ui-split-last']).toBe('1')
  })
})
