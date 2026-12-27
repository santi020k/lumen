// @vitest-environment jsdom
import { describe, expect, test as it } from 'vitest'

import { lumenDotSnapshotLimits, renderLumenDotSnapshot } from './dot-snapshot.js'

const parse = (svg: string): Document => new DOMParser().parseFromString(svg, 'image/svg+xml')

const expectWellFormed = (svg: string): Document => {
  const doc = parse(svg)

  expect(doc.documentElement.namespaceURI).toBe('http://www.w3.org/2000/svg')
  expect(doc.documentElement.localName).toBe('svg')
  return doc
}

const allowed = new Set([
  'circle',
  'defs',
  'g',
  'linearGradient',
  'mask',
  'pattern',
  'radialGradient',
  'rect',
  'stop',
  'svg',
  'text',
  'title'
])

const expectSafe = (svg: string): void => {
  const doc = expectWellFormed(svg)

  for (const element of Array.from(doc.getElementsByTagName('*'))) {
    expect(allowed.has(element.localName)).toBe(true)
    for (const attribute of Array.from(element.attributes)) {
      expect(attribute.name).not.toMatch(/^on|^style$|href$/iu)
      if (attribute.value.includes('url(')) expect(attribute.value).toMatch(/^url\(#lumen-dots-[0-9a-z]+-[a-z-]+\)$/u)
    }
  }
}

describe('renderLumenDotSnapshot', () => {
  it('renders a transparent 1200 × 630 spectrum by default', () => {
    const svg = renderLumenDotSnapshot({})
    const doc = expectWellFormed(svg)
    const root = doc.documentElement

    expect(root.getAttribute('xmlns')).toBe('http://www.w3.org/2000/svg')
    expect(root.getAttribute('viewBox')).toBe('0 0 1200 630')
    expect(root.getAttribute('role')).toBe('img')
    expect(doc.querySelector('title')?.textContent).toBe('Dot spectrum pattern')
    expect(doc.querySelectorAll('rect')).toHaveLength(0)
    expect(doc.querySelectorAll('circle')).toHaveLength(156 * 28)
  })

  it('is deterministic for every scene', () => {
    const scenes = [
      ...(['spectrum', 'knot', 'orbit', 'wave'] as const).map(pattern => ({ pattern })),
      { word: 'Lumen' },
      { cells: '0011zz' }
    ]

    for (const scene of scenes) {
      const options = { ...scene, background: true, tone: 'accent' as const }

      expect(renderLumenDotSnapshot(options)).toBe(renderLumenDotSnapshot(options))
      expectSafe(renderLumenDotSnapshot(options))
    }
    expect(renderLumenDotSnapshot({ pattern: 'knot' })).not.toBe(renderLumenDotSnapshot({ pattern: 'orbit' }))
    expect(renderLumenDotSnapshot({ tone: 'brand' })).not.toBe(renderLumenDotSnapshot({ tone: 'neutral' }))
  })

  it('paints the studio background only when asked', () => {
    const doc = expectWellFormed(renderLumenDotSnapshot({ background: true, pattern: 'wave' }))

    expect(doc.querySelector('svg > rect')?.getAttribute('fill')).toBe('#0a0a16')
    expect(doc.querySelectorAll('radialGradient')).toHaveLength(2)
  })

  it('escapes hostile words and labels into plain text', () => {
    const hostile = '<script>alert(1)</script>&"\'</svg><foreignObject/>'
    const svg = renderLumenDotSnapshot({ label: hostile, word: hostile })

    expectSafe(svg)
    expect(svg).not.toContain('<script')
    expect(svg).not.toContain('<foreignObject')
    const doc = parse(svg)

    expect(doc.querySelector('text')?.textContent).toBe(hostile.slice(0, lumenDotSnapshotLimits.word))
    expect(doc.querySelector('title')?.textContent).toBe(hostile)
  })

  it('serializes every markup character as an entity and keeps hostile labels out of ids', () => {
    const svg = renderLumenDotSnapshot({ label: `&<>"' x="1`, word: '&<>' })
    const id = /aria-labelledby="(lumen-dots-[0-9a-z]+)-title"/u.exec(svg)?.[1]

    expect(svg).toContain(`<title id="${id}-title">&amp;&lt;&gt;&quot;&apos; x=&quot;1</title>`)
    expect(svg).toContain('>&amp;&lt;&gt;</text>')
    expect(svg).not.toContain('&amp;amp;')
    expect(Array.from(parse(svg).querySelectorAll('[id]'), element => element.id)).toEqual([
      `${id}-title`,
      `${id}-word`
    ])
  })

  it('drops characters XML forbids and bidirectional overrides', () => {
    const svg = renderLumenDotSnapshot({ word: 'A\u0000\u0007\u202e\ud800B\uffff\u2066C' })

    expectWellFormed(svg)
    expect(parse(svg).querySelector('text')?.textContent).toBe('ABC')
  })

  it('fits any word to the canvas with textLength', () => {
    for (const word of ['Hi', 'Lumen', 'W'.repeat(40), '光の点', 'שלום', 'é́👩‍💻']) {
      const text = parse(renderLumenDotSnapshot({ word })).querySelector('text')
      const length = Number(text?.getAttribute('textLength'))

      expect(length).toBeGreaterThan(0)
      expect(length).toBeLessThanOrEqual(1008.01)
      expect(Number(text?.getAttribute('font-size'))).toBeLessThanOrEqual(289.81)
      expect(text?.getAttribute('lengthAdjust')).toBe('spacingAndGlyphs')
      expect(text?.getAttribute('fill')).toMatch(/^url\(#lumen-dots-/u)
    }
    expect(
      parse(renderLumenDotSnapshot({ word: 'שלום' }))
        .querySelector('text')
        ?.getAttribute('direction')
    ).toBe('rtl')
    expect(parse(renderLumenDotSnapshot({ word: 'W'.repeat(40) })).querySelector('text')?.textContent).toHaveLength(32)
  })

  it('keeps combining marks and emoji sequences with their base when shortening', () => {
    const word = `${'a'.repeat(31)}é and more`
    const text = parse(renderLumenDotSnapshot({ word })).querySelector('text')?.textContent

    expect(text).toBe(`${'a'.repeat(31)}é`)
  })

  it('draws validated cells on the 36 × 36 grid and ignores invalid pairs', () => {
    const doc = expectWellFormed(renderLumenDotSnapshot({ cells: '00zz"<AB!!0z', word: 'ignored' }))

    expect(doc.querySelector('text')).toBeNull()
    expect(doc.querySelectorAll('circle')).toHaveLength(3)
    expect(doc.querySelector('title')?.textContent).toBe('Dot drawing')
  })

  it('falls back for empty or invalid input', () => {
    const fallback = renderLumenDotSnapshot({})
    const invalid = {
      cells: '!!',
      height: Number.NaN,
      label: '   ',
      pattern: 'lattice',
      tone: 'danger',
      width: Number.POSITIVE_INFINITY,
      word: ' \u0000 '
    }
    const rendered: unknown = Reflect.apply(renderLumenDotSnapshot, undefined, [invalid])

    expect(rendered).toBe(fallback)
  })

  it('bounds size and dot count for adversarial input', () => {
    const huge = renderLumenDotSnapshot({ height: 1e9, pattern: 'wave', width: 1e9 })
    const root = parse(huge).documentElement

    expect(root.getAttribute('width')).toBe(String(lumenDotSnapshotLimits.maxSize))
    expect(parse(huge).querySelectorAll('circle').length).toBeLessThanOrEqual(192 * 32)
    expect(parse(renderLumenDotSnapshot({ height: -5, width: 1 })).documentElement.getAttribute('width')).toBe(
      String(lumenDotSnapshotLimits.minSize)
    )

    const started = performance.now()
    const long = renderLumenDotSnapshot({
      cells: 'zz'.repeat(500_000),
      label: 'x'.repeat(1_000_000),
      word: '́'.repeat(1_000_000)
    })

    expect(performance.now() - started).toBeLessThan(2000)
    expectSafe(long)
    expect(parse(long).querySelector('title')?.textContent).toHaveLength(lumenDotSnapshotLimits.label)
  })

  it('writes compact numbers without exponents or negative zero', () => {
    const svg = renderLumenDotSnapshot({ background: true, pattern: 'knot', width: 333, height: 211 })

    expect(svg).not.toMatch(/="-?\d+(?:\.\d+)?[eE]|"-0"|NaN|Infinity/u)
  })
})
