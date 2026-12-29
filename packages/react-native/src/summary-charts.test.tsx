import { isValidElement, type ReactElement } from 'react'

import { describe, expect, it, vi } from 'vitest'

import {
  LumenColorScale,
  LumenDataLegend,
  LumenGaugeChart,
  LumenMetricComparisonCard,
  LumenProgressRing,
  LumenRadarChart,
  LumenSlopeChart,
  LumenTreemap,
  LumenWaffleChart
} from './summary-charts.js'

// Host components are strings, so the tree helper below can expand only Lumen function components.
vi.mock('react-native', () => ({ Platform: { OS: 'ios' }, Text: 'Text', View: 'View' }))

vi.mock('react-native-svg', () => ({
  Circle: 'Circle',
  Defs: 'Defs',
  Line: 'Line',
  LinearGradient: 'LinearGradient',
  Path: 'Path',
  Polygon: 'Polygon',
  Rect: 'Rect',
  Stop: 'Stop',
  Svg: 'Svg',
  Text: 'SvgText'
}))

vi.mock('./chart-layout.js', () => ({ useLumenChartId: (prefix: string) => `${prefix}-test` }))

vi.mock('./structured-components.js', () => ({ LumenStat: 'LumenStat' }))

const colors = {
  accent: '#854dff',
  brand: '#2463eb',
  danger: '#dc2626',
  ink: '#111827',
  inkMuted: '#6b7280',
  inkSoft: '#374151',
  line: '#d1d5db',
  success: '#06a77d',
  surface: '#ffffff',
  surfaceMuted: '#f3f4f6',
  surfaceStrong: '#e5e7eb',
  warning: '#d97706'
}

const series = ['#2463eb', '#854dff', '#06a77d', '#d97706', '#dc2626', '#0891b2', '#9333ea', '#64748b']

vi.mock('./theme-context.js', () => ({
  useLumenTheme: () => ({
    chartColors: Object.fromEntries(series.map((color, index) => [`series${index + 1}`, color])),
    colors,
    fontFamilies: { sans: ['sans-serif'] },
    fontSizes: { lg: 18, md: 16, sm: 14, xs: 12 },
    fontWeights: { bold: 700, medium: 500, regular: 400, semibold: 600 },
    radii: { full: 9999, lg: 12, md: 10, sm: 6 },
    spacing: { lg: 16, md: 12, sm: 8, xs: 4 }
  })
}))

type Props = Record<string, unknown>

function propsOf(element: ReactElement | undefined): Props {
  if (!isValidElement<Props>(element)) throw new Error('Expected an element')
  return element.props
}

function isView(value: unknown): value is (props: Props) => unknown {
  return typeof value === 'function'
}

/** Expand the mocked function components and collect their host elements in document order. */
const hosts = (node: unknown): ReactElement[] => {
  if (Array.isArray(node)) return node.flatMap(hosts)
  if (!isValidElement<Props>(node)) return []
  const { type, props } = node
  if (isView(type)) return hosts(type(props))
  const own = typeof type === 'string' ? [node] : []
  return [...own, ...hosts(props.children)]
}

const textOf = (node: unknown): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  return isValidElement<Props>(node) ? textOf(node.props.children) : ''
}

const ofType = (tree: readonly ReactElement[], type: string): ReactElement[] =>
  tree.filter(element => element.type === type)

const texts = (tree: readonly ReactElement[]): string[] => ofType(tree, 'Text').map(element => textOf(element))

const labelsOf = (tree: readonly ReactElement[]): string[] =>
  tree.flatMap(element => {
    const label = propsOf(element).accessibilityLabel

    return typeof label === 'string' ? [label] : []
  })

const channels = [
  { label: 'Search', value: 48 },
  { label: 'Direct', value: 32 },
  { label: 'Referral', value: 20 }
]

describe('LumenWaffleChart', () => {
  it('assigns one hundred cells by share and lists exact values', () => {
    const tree = hosts(<LumenWaffleChart data={channels} label="Visits per 100" />)
    const cells = ofType(tree, 'Rect')
    const count = (color: string) => cells.filter(cell => propsOf(cell).fill === color).length

    expect(cells).toHaveLength(100)
    expect([count(series[0] ?? ''), count(series[1] ?? ''), count(series[2] ?? '')]).toEqual([48, 32, 20])
    expect(labelsOf(tree)).toContain('Visits per 100. Search: 48 (48%); Direct: 32 (32%); Referral: 20 (20%)')
    expect(texts(tree)).toEqual(expect.arrayContaining(['Search', '48 (48%)', 'Referral', '20 (20%)']))
  })

  it('leaves unfilled cells and a remainder entry when the total exceeds the sum', () => {
    const tree = hosts(<LumenWaffleChart data={[{ label: 'Done', value: 30 }]} label="Tasks" total={120} />)
    const unfilled = ofType(tree, 'Rect').filter(cell => propsOf(cell).fill === colors.surfaceMuted)

    expect(unfilled).toHaveLength(75)
    expect(labelsOf(tree)).toContain('Remaining: 90 (75%)')
  })

  it.each([
    { data: [{ label: 'Bad', value: -1 }], expected: 'Chart data is invalid. Check the supplied values.' },
    { data: [{ label: 'Bad', value: Number.NaN }], expected: 'Chart data is invalid. Check the supplied values.' },
    { data: [], expected: 'No chart data available.' },
    { data: [{ label: 'Zero', value: 0 }], expected: 'No chart data available.' }
  ])('shows a status for $data', ({ data, expected }) => {
    const tree = hosts(<LumenWaffleChart data={data} label="Visits" />)

    expect(ofType(tree, 'Rect')).toHaveLength(0)
    expect(texts(tree)).toContain(expected)
  })

  it('rejects a total smaller than the values', () => {
    const tree = hosts(<LumenWaffleChart data={channels} label="Visits" total={50} />)

    expect(texts(tree)).toContain('Chart data is invalid. Check the supplied values.')
  })
})

describe('LumenSlopeChart', () => {
  it('places both columns on one domain and skips lines with a missing endpoint', () => {
    const tree = hosts(
      <LumenSlopeChart
        data={[
          { label: 'Search', before: 10, after: 20 },
          { label: 'Direct', before: 20, after: null }
        ]}
        label="Weekly visits"
      />
    )
    const lines = ofType(tree, 'Line').filter(line => propsOf(line).strokeWidth === 2)
    const dots = ofType(tree, 'Circle')

    expect(lines).toHaveLength(1)
    expect(propsOf(lines[0])).toMatchObject({ y1: 168, y2: 28 })
    expect(dots).toHaveLength(3)
    expect(labelsOf(tree)).toContain('Direct: 20 → Not available')
    expect(labelsOf(tree)).toContain(
      'Weekly visits. Search: Before 10, After 20; Direct: Before 20, After Not available'
    )
  })

  it('rejects non-finite values and a domain that clips data', () => {
    const invalid = 'Chart data is invalid. Check the supplied values.'

    expect(
      texts(hosts(<LumenSlopeChart data={[{ label: 'A', before: Number.NaN, after: 1 }]} label="Slope" />))
    ).toContain(invalid)
    expect(
      texts(hosts(<LumenSlopeChart data={[{ label: 'A', before: 1, after: 50 }]} domain={{ max: 10 }} label="Slope" />))
    ).toContain(invalid)
    expect(
      texts(hosts(<LumenSlopeChart data={[{ label: 'A', before: null, after: null }]} label="Slope" />))
    ).toContain('No chart data available.')
  })
})

describe('LumenDataLegend', () => {
  it('formats numbers, keeps strings and marks missing values', () => {
    const tree = hosts(
      <LumenDataLegend
        data={[
          { label: 'Visits', value: 1200 },
          { label: 'Plan', value: 'Pro' },
          { label: 'Missing', value: null },
          { label: 'Rest', value: Number.POSITIVE_INFINITY, muted: true }
        ]}
        formatValue={value => `${value} pts`}
        label="Legend"
      />
    )

    expect(labelsOf(tree)).toEqual([
      'Legend',
      'Visits: 1200 pts',
      'Plan: Pro',
      'Missing: Not available',
      'Rest: Not available'
    ])
  })

  it('renders nothing without labeled entries', () => {
    expect(LumenDataLegend({ data: [], label: 'Legend' })).toBeNull()
  })
})

describe('LumenRadarChart', () => {
  it('lists every exact value while clamping the plotted area', () => {
    const tree = hosts(
      <LumenRadarChart
        data={[
          { label: 'Speed', value: 4 },
          { label: 'Quality', value: 7 },
          { label: 'Cost', value: 0 }
        ]}
        label="Review scores"
        max={5}
      />
    )

    expect(ofType(tree, 'Polygon')).toHaveLength(5)
    expect(labelsOf(tree)).toEqual(['Review scores', '1. Speed: 4 / 5', '2. Quality: 7 / 5', '3. Cost: 0 / 5'])
    // The clamped point for Quality sits on the outer ring: 68 units above the center.
    expect(propsOf(ofType(tree, 'Circle')[1]).cx).toBeCloseTo(100 + Math.cos(Math.PI / 6) * 68, 2)
  })

  it.each([
    { data: [{ label: 'A', value: 1 }] },
    {
      data: [
        { label: 'A', value: 1 },
        { label: 'B', value: 2 },
        { label: 'C', value: Number.NaN }
      ]
    },
    { data: [] }
  ])('shows the empty label for $data', ({ data }) => {
    const tree = hosts(<LumenRadarChart data={data} label="Scores" />)

    expect(ofType(tree, 'Polygon')).toHaveLength(0)
    expect(texts(tree)).toContain('Not enough data to draw this chart.')
  })
})

describe('LumenTreemap', () => {
  it('sizes tiles by share and drops zero values', () => {
    const tree = hosts(<LumenTreemap data={[...channels, { label: 'Social', value: 0 }]} label="Traffic sources" />)
    const tiles = ofType(tree, 'View').filter(view => {
      const style = propsOf(view).style
      return typeof style === 'object' && style !== null && 'position' in style && style.position === 'absolute'
    })
    const area = (tile: ReactElement): number => {
      const style = propsOf(tile).style
      if (typeof style !== 'object' || !style || !('width' in style) || !('height' in style))
        throw new Error('Expected tile dimensions')

      return (Number.parseFloat(String(style.width)) * Number.parseFloat(String(style.height))) / 10_000
    }

    expect(tiles.map(area).map(value => Number(value.toFixed(3)))).toEqual([0.48, 0.32, 0.2])
    expect(labelsOf(tree)).toEqual([
      'Traffic sources',
      '1. Search: 48 (48%)',
      '2. Direct: 32 (32%)',
      '3. Referral: 20 (20%)'
    ])
  })

  it.each([
    { data: [{ label: 'A', value: 0 }] },
    { data: [{ label: 'A', value: -2 }] },
    { data: [{ label: 'A', value: Number.POSITIVE_INFINITY }] },
    { data: [] }
  ])('shows the empty label for $data', ({ data }) => {
    expect(texts(hosts(<LumenTreemap data={data} label="Traffic" />))).toContain('No data to show.')
  })
})

describe('LumenColorScale', () => {
  it('spreads stops evenly across the gradient', () => {
    const tree = hosts(
      <LumenColorScale
        label="Load"
        stops={[
          { label: 'Low', color: colors.success },
          { label: 'Mid', color: colors.warning },
          { label: 'High', color: colors.danger }
        ]}
      />
    )

    expect(ofType(tree, 'Stop').map(stop => propsOf(stop).offset)).toEqual(['0%', '50%', '100%'])
    expect(propsOf(ofType(tree, 'Rect')[0]).fill).toBe('url(#lumen-color-scale-test)')
    expect(texts(tree)).toEqual(expect.arrayContaining(['Low', 'Mid', 'High']))
  })

  it.each([
    { stops: [{ label: 'Only', color: '#fff' }] },
    {
      stops: [
        { label: 'A', color: '#fff' },
        { label: 'B', color: 'url(evil)' }
      ]
    },
    {
      stops: [
        { label: 'A', color: '#fff' },
        { label: 'B', color: 'red; x: y' }
      ]
    }
  ])('rejects $stops', ({ stops }) => {
    const tree = hosts(<LumenColorScale label="Load" stops={stops} />)

    expect(ofType(tree, 'Stop')).toHaveLength(0)
    expect(texts(tree)).toContain('This scale needs two or more valid colors.')
  })
})

describe('LumenGaugeChart and LumenProgressRing', () => {
  const dial = (tree: readonly ReactElement[]): Props =>
    propsOf(tree.find(element => propsOf(element).accessible === true))

  it('announces the clamped reading and fills the arc proportionally', () => {
    const tree = hosts(<LumenGaugeChart label="Storage used" value={64} />)
    const arcs = ofType(tree, 'Path')

    expect(dial(tree)).toMatchObject({
      accessibilityLabel: 'Storage used',
      accessibilityRole: 'progressbar',
      accessibilityValue: { max: 100, min: 0, now: 64, text: '64%' }
    })
    expect(arcs).toHaveLength(2)
    expect(Number.parseFloat(String(propsOf(arcs[1]).strokeDasharray))).toBeCloseTo(0.64 * Math.PI * 46, 3)
    expect(texts(tree)).toContain('64%')
  })

  it('clamps overflow and shows a custom unit reading', () => {
    const tree = hosts(<LumenProgressRing formatValue={value => `${value} of 24`} label="Done" max={24} value={30} />)

    expect(dial(tree).accessibilityValue).toEqual({ max: 24, min: 0, now: 24, text: '24 of 24' })
    expect(texts(tree)).toContain('24 of 24')
  })

  it('draws no filled arc at zero and an unavailable reading for invalid input', () => {
    expect(ofType(hosts(<LumenProgressRing label="Done" value={0} />), 'Circle')).toHaveLength(1)

    for (const props of [{ value: Number.NaN }, { max: 0, value: 1 }]) {
      const tree = hosts(<LumenGaugeChart label="Storage" {...props} />)

      expect(dial(tree)).toMatchObject({ accessibilityLabel: 'Storage, Not available', accessibilityRole: 'image' })
      expect(dial(tree).accessibilityValue).toBeUndefined()
      expect(ofType(tree, 'Path')).toHaveLength(1)
      expect(texts(tree)).toContain('—')
    }
  })

  it('announces fractional readings by text only', () => {
    const tree = hosts(<LumenProgressRing label="Done" max={3} value={1.5} />)

    expect(dial(tree).accessibilityValue).toEqual({ text: '50%' })
  })
})

describe('LumenMetricComparisonCard', () => {
  const stat = (element: ReactElement): Props => propsOf(hosts(element)[0])

  it('shows the signed difference with the better direction tone', () => {
    expect(
      stat(
        <LumenMetricComparisonCard better="higher" label="Reviews" previous={14} previousLabel="Last week" value={18} />
      )
    ).toMatchObject({
      detail: 'Last week 14',
      label: 'Reviews',
      trend: { direction: 'up', label: '+4', tone: 'success' },
      value: '18'
    })
    expect(
      stat(<LumenMetricComparisonCard better="lower" label="Errors" previous={14} previousLabel="Before" value={18} />)
        .trend
    ).toEqual({ direction: 'up', label: '+4', tone: 'danger' })
  })

  it('keeps zero and missing values neutral', () => {
    expect(stat(<LumenMetricComparisonCard label="Same" previous={5} previousLabel="Before" value={5} />).detail).toBe(
      'No change · Before 5'
    )
    expect(
      stat(<LumenMetricComparisonCard label="Same" previous={5} previousLabel="Before" value={5} />).trend
    ).toBeUndefined()
    expect(
      stat(<LumenMetricComparisonCard label="Missing" previous={Number.NaN} previousLabel="Before" value={5} />)
    ).toMatchObject({ detail: 'Before —', value: '5' })
    expect(
      stat(<LumenMetricComparisonCard label="Drop" previous={5} previousLabel="Before" value={3} />).trend
    ).toEqual({ direction: 'down', label: '-2', tone: 'neutral' })
    expect(
      stat(
        <LumenMetricComparisonCard
          better="higher"
          label="None"
          previous={5}
          previousLabel="Before"
          value={Number.NaN}
        />
      )
    ).toMatchObject({ value: '—' })
  })
})
