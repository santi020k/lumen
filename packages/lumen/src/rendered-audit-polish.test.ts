// cspell:ignore acces sibility
import { runInNewContext, Script } from 'node:vm'

import { describe, expect, test as it } from 'vitest'

import { parseRenderedAuditArguments, RenderedAuditConfigurationError } from './rendered-audit-options.js'
import {
  formatPolishPass,
  limitList,
  normalizePolishMeasurement,
  type PolishMeasure,
  polishChecksFor,
  polishLimits,
  polishPassHasFindings,
  polishScript,
  type RenderedPolishPass,
  themeScript
} from './rendered-audit-polish.js'
import { createPolishKit, type PolishColor, type PolishKit } from './rendered-audit-polish-kit.js'

const kit = createPolishKit()

const color = (value: string): PolishColor => {
  const parsed = kit.parseColor(value)

  if (!parsed) throw new Error(`Expected ${value} to parse`)

  return parsed
}

const rgb = (value: PolishColor): number[] =>
  [value.r, value.g, value.b, value.a].map(channel => Math.round(channel * 100) / 100)

const rect = (top: number, height = 20, width = 40) => ({ top, bottom: top + height, width, height })

const measure = (values: [string, number, string?][], distinct = values.length): PolishMeasure => ({
  distinct,
  values: values.map(([value, count, token]) => ({ value, count, ...(token ? { token } : {}) }))
})

describe('polish color parsing', () => {
  it.each([
    ['rgb(255, 0, 0)', [255, 0, 0, 1]],
    ['rgba(0, 0, 0, 0.5)', [0, 0, 0, 0.5]],
    ['rgb(10 20 30 / 25%)', [10, 20, 30, 0.25]],
    ['rgb(100%, 0%, 50%)', [255, 0, 127.5, 1]],
    ['RGB(300, -4, 12)', [255, 0, 12, 1]],
    ['hsl(0, 100%, 50%)', [255, 0, 0, 1]],
    ['hsl(240 100% 50% / 0.3)', [0, 0, 255, 0.3]],
    ['hsla(120deg, 100%, 25%, 1)', [0, 127.5, 0, 1]],
    ['hsl(0.5turn 100% 50%)', [0, 255, 255, 1]],
    ['hsl(none 0% 100%)', [255, 255, 255, 1]],
    ['#fff', [255, 255, 255, 1]],
    ['#0000ff80', [0, 0, 255, 0.5]],
    ['#abcd', [170, 187, 204, 0.87]],
    ['transparent', [0, 0, 0, 0]],
    ['oklab(1 0 0)', [255, 255, 255, 1]],
    ['oklch(0.628 0.2577 29.23)', [255, 0, 0.07, 1]],
    ['oklch(0% 0 0 / 50%)', [0, 0, 0, 0.5]],
    ['color(srgb 1 0.5 0 / 0.5)', [255, 127.5, 0, 0.5]],
    ['color(srgb-linear 1 1 1)', [255, 255, 255, 1]],
    ['color(display-p3 1 0 0)', [255, 0, 0, 1]]
  ])('parses %s', (value, expected) => {
    expect(rgb(color(value))).toEqual(expected)
  })

  it.each([
    '',
    'red',
    'rgb(1, 2)',
    'rgb(1 2 3 / 0.5 / 1)',
    'rgb(0x10, 0, 0)',
    'rgb(1e999, 0, 0)',
    'hsl(red)',
    'lab(50 0 0)',
    'color(rec2020 1 0 0)',
    'var(--ink)',
    '#ggg',
    '#12345',
    `rgb(${'1 '.repeat(200)})`
  ])('returns null for unsupported or malformed %j', value => {
    expect(kit.parseColor(value)).toBeNull()
  })

  it('rejects adversarial lengths without scanning them', () => {
    const started = performance.now()

    expect(kit.parseColor(`rgb(${'('.repeat(1_000_000)}`)).toBeNull()

    expect(kit.parseColor(`hsl(${'1,'.repeat(1_000_000)})`)).toBeNull()

    expect(performance.now() - started).toBeLessThan(1000)
  })
})

describe('polish contrast', () => {
  it('computes WCAG 2 ratios and rounds them down', () => {
    expect(kit.contrastRatio(color('#000'), color('#fff'))).toBeCloseTo(21, 5)

    expect(kit.contrastRatio(color('#fff'), color('#fff'))).toBe(1)

    expect(kit.contrastRatio(color('#767676'), color('#fff'))).toBeCloseTo(4.54, 2)

    expect(kit.floorRatio(kit.contrastRatio(color('#777'), color('#fff')))).toBe(4.47)

    expect(kit.floorRatio(4.4999)).toBe(4.49)
  })

  it.each([
    [16, 400, 4.5],
    [23.9, 400, 4.5],
    [24, 400, 3],
    [18.66, 700, 3],
    [18.66, 600, 4.5],
    [18.6, 700, 4.5],
    [32, 300, 3]
  ])('requires the right ratio for %ipx text at weight %i', (size, weight, required) => {
    expect(kit.requiredContrast(size, weight)).toBe(required)

    expect(kit.isLargeText(size, weight)).toBe(required === 3)
  })

  it('composites alpha with source-over blending', () => {
    expect(rgb(kit.over(color('rgb(0 0 0 / 0.5)'), color('#fff')))).toEqual([127.5, 127.5, 127.5, 1])

    expect(rgb(kit.over(color('transparent'), color('#00f')))).toEqual([0, 0, 255, 1])

    expect(rgb(kit.over(color('transparent'), color('transparent')))).toEqual([0, 0, 0, 0])

    expect(rgb(kit.withAlpha(color('#000'), 0.25))).toEqual([0, 0, 0, 0.25])
  })

  it('resolves text over semi-transparent layers, the canvas and group opacity', () => {
    const white = color('#fff')
    const black = color('#000')
    const half = kit.resolveContrast({ text: black, layers: [], canvas: white, textOpacity: 0.5, groupOpacity: 1 })

    expect(rgb(half.foreground)).toEqual([127.5, 127.5, 127.5, 1])

    expect(half.ratio).toBeCloseTo(3.98, 2)

    const layered = kit.resolveContrast({
      text: white,
      layers: [color('rgb(0 0 0 / 0.5)'), color('#00f')],
      canvas: white,
      textOpacity: 1,
      groupOpacity: 1
    })

    expect(rgb(layered.background)).toEqual([0, 0, 127.5, 1])

    const faded = kit.resolveContrast({
      text: black,
      layers: [white],
      canvas: black,
      textOpacity: 1,
      groupOpacity: 0.5
    })

    expect(rgb(faded.background)).toEqual([127.5, 127.5, 127.5, 1])

    expect(faded.ratio).toBeCloseTo(5.28, 2)
  })
})

describe('polish token matching', () => {
  const tokens = [
    { name: 'surface', color: color('#fff') },
    { name: 'ink', color: color('hsl(240 16% 12%)') },
    { name: 'on-brand', color: color('#fff') }
  ]

  it('matches within rounding and by RGB for alpha variants', () => {
    expect(kit.matchToken(color('rgb(27 25 36)'), tokens)).toBe('ink')

    expect(kit.matchToken(color('rgb(26 26 35 / 0.4)'), tokens)).toBe('ink')

    expect(kit.matchToken(color('rgb(30 26 35)'), tokens)).toBeUndefined()

    expect(kit.matchToken(color('transparent'), tokens)).toBeUndefined()
  })

  it('prefers the token whose role matches the usage', () => {
    expect(kit.matchToken(color('#fff'), kit.orderTokens(tokens, 'text'))).toBe('on-brand')

    expect(kit.matchToken(color('#fff'), kit.orderTokens(tokens, 'background'))).toBe('surface')
  })

  it('formats colors, pixels and radii compactly', () => {
    expect(kit.formatColor(color('rgb(255 0 0)'))).toBe('rgb(255 0 0)')

    expect(kit.formatColor({ r: 254.6, g: 0.2, b: 10, a: 0.456 })).toBe('rgb(255 0 10 / 0.46)')

    expect(kit.formatPixels('14.44px')).toBe('14.4px')

    expect(kit.formatPixels(16)).toBe('16px')

    expect(kit.formatPixels('normal')).toBe('unknown')

    expect(kit.formatRadius(['8px', '8px', '8px', '8px'])).toBe('8px')

    expect(kit.formatRadius(['0px', '0px', '0px', '0px'])).toBeNull()

    expect(kit.formatRadius(Array.from({ length: 4 }, () => '3.40282e+38px'))).toBe('pill')

    expect(kit.formatRadius(['50%', '50%', '50%', '50%'])).toBe('50%')

    expect(kit.formatRadius(['8px', '8px', '0px', '0px'])).toBe('8px 8px 0px 0px')
  })
})

describe('polish element paths', () => {
  it('formats tag, id, up to two classes with Lumen classes first, and a data-ui hint', () => {
    expect(
      kit.formatPath([
        { tag: 'MAIN', id: 'app', classes: [], hint: null },
        {
          tag: 'section',
          id: '',
          classes: ['card', 'ui-card', 'extra'],
          hint: { name: 'data-ui-variant', value: 'feature' }
        },
        { tag: 'h2', id: '', classes: ['md:text-[14px]'], hint: { name: 'data-ui-title', value: 'has space' } }
      ])
    ).toBe('main#app > section.ui-card.card[data-ui-variant="feature"] > h2.md\\:text-\\[14px\\][data-ui-title]')
  })

  it('escapes identifiers and drops unsafe or oversized parts', () => {
    expect(kit.formatPathSegment({ tag: 'div', id: '1st', classes: [], hint: null })).toBe('div#\\31 st')

    expect(
      kit.formatPathSegment({
        tag: 'my-widget',
        id: 'x'.repeat(65),
        classes: ['y'.repeat(49), 'ok\u0007'],
        hint: { name: 'data-ui-"x', value: 'v' }
      })
    ).toBe('my-widget.ok')

    expect(kit.formatPath([])).toBe('body')
  })

  it('keeps only short safe tokens', () => {
    expect(kit.safeToken('compact')).toBe('compact')

    expect(kit.safeToken('a b')).toBeNull()

    expect(kit.safeToken('x'.repeat(41))).toBeNull()

    expect(kit.safeToken(null)).toBeNull()
  })
})

describe('polish word scanning', () => {
  const words = (text: string): string[] => kit.wordCandidates(text).map(word => text.slice(word.start, word.end))

  it('returns word ranges and letter counts', () => {
    expect(kit.wordCandidates('Hello world')).toEqual([
      { start: 0, end: 5, length: 5 },
      { start: 6, end: 11, length: 5 }
    ])

    expect(words('a I x')).toEqual([])
  })

  it('splits at hyphens, dashes, slashes and soft hyphens, where a break is legitimate', () => {
    expect(words('state-of-the-art and/or acces­sibility')).toEqual([
      'state',
      'of',
      'the',
      'art',
      'and',
      'or',
      'acces',
      'sibility'
    ])
  })

  it('keeps no-break spaces inside a value', () => {
    expect(words('10 000 items')).toEqual(['10 000', 'items'])
  })

  it.each([
    'https://example.com/path',
    'www.example.com',
    'user@example.com',
    'src/components/Button.tsx',
    'a'.repeat(31),
    '日本語のテキスト',
    'Tokyo東京'
  ])('skips URL-like, long and no-space-script tokens: %s', text => {
    expect(words(text)).toEqual([])
  })

  it('counts astral letters once and accepts a 30-character token', () => {
    expect(kit.wordCandidates('𝐀𝐁𝐂 word')[0]).toEqual({ start: 0, end: 6, length: 3 })

    expect(words('a'.repeat(30))).toHaveLength(1)
  })

  it('stays linear on adversarial lengths', () => {
    const started = performance.now()

    expect(kit.wordCandidates('x'.repeat(1_000_000))).toEqual([])

    expect(kit.wordCandidates('ab '.repeat(100_000))).toHaveLength(100_000)

    expect(performance.now() - started).toBeLessThan(2000)
  })

  it('detects line boxes from client rectangles', () => {
    expect(kit.spansLines([rect(0), rect(0, 20, 30)])).toBe(false)

    expect(kit.spansLines([rect(0), rect(20)])).toBe(true)

    expect(kit.spansLines([rect(0), rect(20, 20, 0)])).toBe(false)

    expect(kit.spansLines([rect(0, 20), rect(4, 20)])).toBe(false)

    expect(kit.spansLines([])).toBe(false)
  })
})

describe('polish summaries', () => {
  it('keeps the most frequent values and orders pixel values by size', () => {
    const counts = new Map<string, number>()

    for (const [value, count] of [
      ['16px', 9],
      ['12px', 1],
      ['14px', 5],
      ['pill', 2],
      ['13px', 1]
    ] as const) {
      kit.increment(counts, value, count)
    }

    expect(kit.summarizeCounts(counts, 4, false)).toEqual({
      distinct: 5,
      values: [
        { value: '16px', count: 9 },
        { value: '14px', count: 5 },
        { value: 'pill', count: 2 },
        { value: '12px', count: 1 }
      ]
    })

    expect(kit.summarizeCounts(counts, 4, true).values.map(entry => entry.value)).toEqual([
      '12px',
      '14px',
      '16px',
      'pill'
    ])
  })

  it('appends a +N more entry past the limit', () => {
    expect(limitList(['a', 'b', 'c'], 5, 2, hidden => `+${String(hidden)} more`)).toEqual(['a', 'b', '+3 more'])

    expect(limitList(['a'], 1, 2, () => 'unused')).toEqual(['a'])
  })

  it('keeps a suffixed theme family and replaces anything else', () => {
    expect(kit.nextThemeAttribute(null, 'dark')).toBe('dark')

    expect(kit.nextThemeAttribute('light', 'dark')).toBe('dark')

    expect(kit.nextThemeAttribute('santi020k-light', 'dark')).toBe('santi020k-dark')

    expect(kit.nextThemeAttribute('santi020k-mono-dark', 'dark')).toBe('santi020k-mono-dark')

    expect(kit.nextThemeAttribute('lumen-dark', 'light')).toBe('lumen-light')

    expect(kit.nextThemeAttribute('-dark', 'light')).toBe('light')

    expect(kit.nextThemeAttribute('paper', 'dark')).toBe('dark')
  })
})

describe('polish options', () => {
  it('defaults to light and dark passes with every check', () => {
    const options = parseRenderedAuditArguments(['http://localhost:4321/'], '/project')

    expect(options.themes).toEqual(['light', 'dark'])

    expect(options.skip).toEqual([])

    expect(polishChecksFor(options.skip)).toEqual({ words: true, contrast: true, consistency: true })
  })

  it('parses repeatable themes and comma-separated skips without duplicates', () => {
    const options = parseRenderedAuditArguments(
      [
        'http://localhost:4321/',
        '--theme',
        'dark',
        '--theme',
        'dark',
        '--theme',
        'light',
        '--skip',
        'contrast, words',
        '--skip',
        'words'
      ],
      '/project'
    )

    expect(options.themes).toEqual(['dark', 'light'])

    expect(options.skip).toEqual(['contrast', 'words'])

    expect(polishChecksFor(options.skip)).toEqual({ words: false, contrast: false, consistency: true })
  })

  it.each([
    ['--theme', 'sepia'],
    ['--theme'],
    ['--theme', '--json'],
    ['--skip', 'colors'],
    ['--skip', 'contrast,,words'],
    ['--skip']
  ])('rejects %j', (...args) => {
    expect(() => parseRenderedAuditArguments(['http://localhost/', ...args], '/project')).toThrow(
      RenderedAuditConfigurationError
    )
  })
})

const pass = (overrides: Partial<RenderedPolishPass> = {}): RenderedPolishPass => ({
  theme: 'dark',
  themeAttribute: 'dark',
  midWordBreaks: { total: 0, findings: [] },
  contrast: { measured: 0, unmeasured: 0, total: 0, findings: [] },
  consistency: null,
  scanLimitReached: false,
  ...overrides
})

describe('polish text output', () => {
  it('lists findings first, caps each kind and counts the rest', () => {
    const findings = Array.from({ length: 25 }, (_, index) => ({
      path: `p.item-${String(index)}`,
      wordLength: 12,
      count: 1
    }))
    const lines = formatPolishPass(
      pass({
        midWordBreaks: { total: 30, findings },
        contrast: {
          measured: 12,
          unmeasured: 2,
          total: 1,
          findings: [
            {
              path: 'footer > p.note',
              ratio: 3.12,
              requiredRatio: 4.5,
              color: 'rgb(120 120 130)',
              background: 'rgb(25 25 31)',
              colorToken: 'ink-muted',
              backgroundToken: 'surface',
              fontSize: '14px',
              fontWeight: 400,
              count: 2
            }
          ]
        },
        consistency: {
          density: 'compact',
          tokensResolved: 17,
          textColors: measure([
            ['rgb(240 240 245)', 4, 'ink'],
            ['rgb(240 240 245 / 0.6)', 1, 'ink'],
            ['rgb(17 24 39)', 2]
          ]),
          backgroundColors: measure([['rgb(25 25 31)', 3, 'surface']]),
          fontSizes: measure(
            Array.from({ length: 10 }, (_, index): [string, number] => [`${String(12 + index)}px`, 1]),
            12
          ),
          borderRadii: measure([]),
          buttonHeights: measure([
            ['36px', 5],
            ['44px', 1]
          ]),
          inputHeights: measure([['40px', 2]]),
          offTokenColors: [{ color: 'rgb(17 24 39)', usage: 'text', count: 2 }]
        }
      })
    )

    expect(lines[0]).toBe(
      'Theme dark (data-theme=dark, density compact): 30 mid-word breaks; 1 low-contrast text (12 measured, 2 unmeasured)'
    )

    expect(lines[1]).toBe('  Mid-word break: p.item-0 (12-letter word)')

    expect(lines[21]).toBe('  +10 more mid-word breaks')

    expect(lines[22]).toBe(
      '  Low contrast: footer > p.note 3.12:1 (needs 4.5:1), text ink-muted rgb(120 120 130), background surface rgb(25 25 31), 14px 400 x2'
    )

    expect(lines.slice(23)).toEqual([
      '  Text colors: 3 distinct: ink x4, ink/0.6, rgb(17 24 39) x2',
      '  Background colors: 1 distinct: surface x3',
      '  Font sizes: 12 distinct: 12px, 13px, 14px, 15px, 16px, 17px, 18px, 19px, +4 more',
      '  Border radii: 0 distinct',
      '  Button heights: 2 distinct: 36px x5, 44px',
      '  Input heights: 1 distinct: 40px x2',
      '  Off-token colors: 1: text rgb(17 24 39) x2'
    ])
  })

  it('says when checks are skipped or tokens are missing', () => {
    expect(formatPolishPass(pass({ midWordBreaks: null, contrast: null, themeAttribute: null }))).toEqual([
      'Theme dark: checks skipped'
    ])

    const lines = formatPolishPass(
      pass({
        scanLimitReached: true,
        consistency: {
          density: null,
          tokensResolved: 0,
          textColors: measure([]),
          backgroundColors: measure([]),
          fontSizes: measure([]),
          borderRadii: measure([]),
          buttonHeights: measure([]),
          inputHeights: measure([]),
          offTokenColors: []
        }
      })
    )

    expect(lines[0]).toBe(
      'Theme dark (data-theme=dark): 0 mid-word breaks; 0 low-contrast texts (0 measured, 0 unmeasured); scan limit reached'
    )

    expect(lines.at(-1)).toBe('  Off-token colors: not checked; no Lumen color tokens resolved on the page')
  })

  it('treats mid-word breaks and low contrast as findings', () => {
    expect(polishPassHasFindings(pass())).toBe(false)

    expect(polishPassHasFindings(pass({ midWordBreaks: { total: 1, findings: [] } }))).toBe(true)

    expect(polishPassHasFindings(pass({ contrast: { measured: 1, unmeasured: 0, total: 1, findings: [] } }))).toBe(true)

    expect(polishPassHasFindings(pass({ midWordBreaks: null, contrast: null }))).toBe(false)
  })
})

describe('polish page results', () => {
  it('bounds and type-checks untrusted page data', () => {
    const normalized = normalizePolishMeasurement(
      {
        midWordBreaks: {
          total: 'many',
          findings: [
            ...Array.from({ length: polishLimits.findings + 5 }, () => ({ path: 'p', wordLength: 9, count: 1 })),
            'not a record'
          ]
        },
        contrast: {
          measured: Number.NaN,
          findings: [{ path: 'x'.repeat(1000), ratio: 2, colorToken: 7, backgroundToken: 'surface', count: 1 }]
        },
        consistency: {
          density: 'compact',
          textColors: { distinct: 1, values: [{ value: 'rgb(0 0 0)', count: 1, token: '' }] },
          offTokenColors: [{ color: 'rgb(0 0 0)', usage: 'border', count: 1 }]
        },
        scanLimitReached: 'yes'
      },
      polishLimits
    )

    expect(normalized.midWordBreaks?.total).toBe(0)

    expect(normalized.midWordBreaks?.findings).toHaveLength(polishLimits.findings)

    expect(normalized.contrast?.measured).toBe(0)

    expect(normalized.contrast?.findings[0]?.path).toHaveLength(300)

    expect(normalized.contrast?.findings[0]).not.toHaveProperty('colorToken')

    expect(normalized.contrast?.findings[0]?.backgroundToken).toBe('surface')

    expect(normalized.consistency?.textColors.values[0]).toEqual({ value: 'rgb(0 0 0)', count: 1 })

    expect(normalized.consistency?.offTokenColors[0]?.usage).toBe('text')

    expect(normalized.consistency?.fontSizes).toEqual({ distinct: 0, values: [] })

    expect(normalized.scanLimitReached).toBe(false)

    expect(normalizePolishMeasurement('garbage')).toEqual({
      midWordBreaks: null,
      contrast: null,
      consistency: null,
      scanLimitReached: false
    })
  })
})

describe('polish serialization', () => {
  it('runs the kit from its source alone, without module scope', () => {
    const isolated = runInNewContext(`(${createPolishKit.toString()})()`) as PolishKit

    expect(rgb(color('hsl(240 100% 50%)'))).toEqual(rgb(isolated.parseColor('hsl(240 100% 50%)') ?? color('#000')))

    expect(isolated.wordCandidates('Hello world')).toHaveLength(2)
  })

  it('builds page expressions that compile', () => {
    const input = { checks: polishChecksFor([]), tokenNames: ['ink'], limits: polishLimits }

    expect(() => new Script(polishScript(input))).not.toThrow()

    expect(() => new Script(themeScript('dark'))).not.toThrow()

    expect(themeScript('dark').endsWith(', "dark")')).toBe(true)
  })
})
