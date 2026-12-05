import { isValidElement, type ReactElement, type ReactNode } from 'react'

import { describe, expect, test as it, test, vi } from 'vitest'

import {
  LumenBarChart,
  LumenBoxPlot,
  LumenBulletChart,
  LumenCalendarHeatmap,
  LumenComboChart,
  LumenDumbbellChart,
  LumenFunnelChart,
  LumenHeatmap,
  LumenHistogram,
  LumenLineChart,
  LumenLollipopChart,
  LumenPieChart,
  LumenRangeChart,
  LumenScatterChart,
  LumenSparkline,
  LumenWaterfallChart
} from './chart-components.js'
import { lumenBoxPlotInset, lumenCalendarHeatmapRamp } from './chart-recipes.js'
import { lumenChartOpacities } from './tokens.generated.js'

vi.mock('./chart-layout.js', () => ({
  useLumenChartId: (prefix: string) => `${prefix}-test`,
  useLumenChartLayout: () => ({ width: 640, height: 320, onLayout: () => undefined })
}))

// Components are called as plain functions here, so local state keeps its initial value.
vi.mock('react', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useState: (initial: unknown) => [initial, () => undefined]
}))

vi.mock('react-native-svg', () => ({
  Circle: () => null,
  Defs: () => null,
  G: () => null,
  Line: () => null,
  LinearGradient: () => null,
  Path: () => null,
  Rect: () => null,
  Stop: () => null,
  Svg: () => null,
  Text: () => null
}))

vi.mock('react-native', () => ({
  Platform: { OS: 'ios' },
  Pressable: () => null,
  ScrollView: () => null,
  Text: () => null,
  View: () => null
}))

vi.mock('./theme-context.js', () => ({
  useLumenTheme: () => ({
    chartColors: {
      grid: '#e5e7eb',
      sequentialHigh: '#2463eb',
      series1: '#2463eb',
      series2: '#854dff',
      series3: '#06a77d',
      series4: '#d97706',
      series5: '#dc2626',
      series6: '#0891b2',
      series7: '#9333ea',
      series8: '#64748b'
    },
    colors: {
      accent: '#854dff',
      brand: '#2463eb',
      brandSoft: '#dbeafe',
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
    },
    fontFamilies: { sans: ['sans-serif'] },
    fontSizes: { lg: 18, sm: 14, xs: 12 },
    radii: { full: 9999, lg: 16, sm: 8 },
    spacing: { lg: 16, md: 12, sm: 8, xs: 4 }
  })
}))

// Default chart values follow the runtime locale; the expectations use the same grouping rule.
const localeValue = (value: number): string =>
  new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value)

interface ChartFrameOutputProps {
  children: ReactNode
  onSelectionChange?: unknown
  selectedSeriesId?: unknown
  selectedX?: unknown
  summary?: string
}

interface ChartDataOutputProps {
  includeSize?: boolean
  onSelect?: unknown
  rows?: readonly { id: string; label: string }[]
  selectedSeriesId?: string
  selectedX?: number | string
  series?: readonly { data: readonly { id?: string; x?: number | string }[] }[]
}

type Props = Record<string, unknown>

const isProps = (value: unknown): value is Props => typeof value === 'object' && value !== null && !Array.isArray(value)

const isReactNodeList = (value: ReactNode): value is ReactNode[] => Array.isArray(value)
const propsOf = (element: ReactElement | undefined): Props => (element?.props ?? {}) as Props
const descendantsOf = (node: ReactNode): ReactElement[] => {
  if (Array.isArray(node)) return node.flatMap(descendantsOf)
  if (!isValidElement(node)) return []

  const element = node as ReactElement

  return [element, ...descendantsOf(propsOf(element).children as ReactNode)]
}

const dataOutputElement = (element: ReactElement<ChartFrameOutputProps>): ReactElement<ChartDataOutputProps> => {
  if (!isReactNodeList(element.props.children)) {
    throw new Error('Expected chart frame children')
  }

  const children = element.props.children
  const candidate = children.at(-1)

  if (!isValidElement<ChartDataOutputProps>(candidate)) {
    throw new Error('Expected chart fallback data output')
  }

  return candidate
}

const dataOutput = (element: ReactElement<ChartFrameOutputProps>): ChartDataOutputProps =>
  dataOutputElement(element).props

const isChartDataRenderer = (value: unknown): value is (props: ChartDataOutputProps) => ReactNode =>
  typeof value === 'function'

const renderDataOutput = (element: ReactElement<ChartFrameOutputProps>): ReactNode => {
  const output = dataOutputElement(element)
  if (!isChartDataRenderer(output.type)) throw new Error('Expected chart fallback component')

  return output.type(output.props)
}

describe('Lumen React Native chart components', () => {
  it.each([[0, 5, 10], [-10, -5, 0], [-5, 0, 5], [7]].map(values => ({ values })))(
    'aligns combo lines and areas with bar value endpoints for $values',
    ({ values }) => {
      const data = values.map((y, x) => ({ x, y }))

      for (const mark of ['line', 'area'] as const) {
        const chart = LumenComboChart({
          label: 'Planned and actual',
          series: [
            { data, id: 'bars', label: 'Bars', mark: 'bar' },
            { data, id: 'trend', label: 'Trend', mark }
          ]
        })
        const descendants = descendantsOf(chart)
        const rectangles = descendants.filter(element => propsOf(element).rx === 4)
        const endpoints = rectangles.map((element, index) => {
          const coordinates = /translate\(([-\d.]+) ([-\d.]+)\)/u.exec(String(propsOf(element).transform))

          return [
            Number((Number(coordinates?.[1]) + Number(propsOf(element).width) / 2).toFixed(3)),
            Number(
              (Number(coordinates?.[2]) + ((values[index] ?? 0) < 0 ? Number(propsOf(element).height) : 0)).toFixed(3)
            )
          ]
        })
        const line = descendants.find(
          element => propsOf(element).fill === 'none' && typeof propsOf(element).d === 'string'
        )
        const points = [...String(propsOf(line).d).matchAll(/[LM]\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/gu)].map(
          match => [Number(match[1]), Number(match[2])]
        )

        expect(endpoints).toHaveLength(values.length)
        expect(points).toEqual(endpoints)
      }
    }
  )

  it('keeps bar category and formatted value labels visible when readable data is hidden', () => {
    const chart = LumenBarChart({
      formatValue: value => `${value} pts`,
      label: 'Final scores',
      labels: { chartData: 'Datos del gráfico' },
      series: [
        {
          data: [
            { x: 'id-1', xLabel: 'Ana', y: -4 },
            { x: 'id-2', xLabel: 'Ben', y: 8 }
          ],
          id: 'scores',
          label: 'Score'
        }
      ],
      showData: false,
      summary: 'Ana has minus four points; Ben has eight.'
    }) as ReactElement<ChartFrameOutputProps>
    const descendants = descendantsOf(chart)
    const text = descendants.map(element => propsOf(element).children)

    expect(text).toContain('Ana')
    expect(text).toContain('Ben')
    expect(text).toContain('0 pts')
    expect(descendants.some(element => propsOf(element).accessibilityLabel === 'Datos del gráfico')).toBe(true)
    // The zero baseline is the full-opacity `line` color, slightly stronger than the gridlines.
    expect(
      descendants.some(element => propsOf(element).stroke === '#d1d5db' && propsOf(element).strokeOpacity === 1)
    ).toBe(true)
    expect(chart.props.summary).toBe('Ana has minus four points; Ben has eight.')
  })

  it('uses full detail formatters without replacing short axis labels', () => {
    const chart = LumenBarChart({
      formatCategory: value => `Passenger ${value}`,
      label: 'Final scores',
      series: [{ data: [{ x: 'id-1', xLabel: 'Ana', y: 8 }], id: 'scores', label: 'Score' }]
    }) as ReactElement<ChartFrameOutputProps>

    expect(descendantsOf(chart).some(element => propsOf(element).children === 'Ana')).toBe(true)
    expect(
      descendantsOf(renderDataOutput(chart)).some(element => propsOf(element).children === 'Passenger id-1, Score: 8')
    ).toBe(true)
  })

  it('allocates bounded native chart margins for long formatted values', () => {
    const chart = (formatValue: (value: number) => string) =>
      LumenBarChart({
        formatValue,
        label: 'Revenue',
        series: [{ data: [{ x: 'A', y: 400000 }], id: 'revenue', label: 'Revenue' }]
      }) as ReactElement<ChartFrameOutputProps>
    const margin = (element: ReactElement<ChartFrameOutputProps>) =>
      propsOf(descendantsOf(element).find(child => propsOf(child).x1 !== undefined)).x1
    const plain = margin(chart(String))
    const formatted = margin(chart(value => `COP ${value.toLocaleString('en-US')} million`))

    expect(Number(formatted)).toBeGreaterThan(Number(plain))
    expect(Number(formatted)).toBeLessThanOrEqual(240)
  })

  it('centers a singleton line axis label on its plotted point', () => {
    const chart = LumenLineChart({
      label: 'Score',
      series: [{ data: [{ tone: 'success', x: 'id-1', xLabel: 'Ana', y: 8 }], id: 'scores', label: 'Score' }],
      showData: false
    }) as ReactElement<ChartFrameOutputProps>
    const descendants = descendantsOf(chart)
    const label = descendants.find(element => propsOf(element).children === 'Ana')
    const point = descendants.find(element => propsOf(element).r === 3)
    const position = Number(/translate\(([-\d.]+)/u.exec(String(propsOf(label).transform))?.[1])

    expect(propsOf(label).textAnchor).toBe('middle')
    expect(position).toBe(propsOf(point).cx)
  })

  it('retains every bar while selecting readable dense category labels', () => {
    const chart = LumenBarChart({
      label: 'Passengers',
      series: [
        {
          data: Array.from({ length: 30 }, (_, index) => ({ x: index, xLabel: `Passenger ${index + 1}`, y: index })),
          id: 'scores',
          label: 'Score'
        }
      ],
      showData: false
    }) as ReactElement<ChartFrameOutputProps>
    const descendants = descendantsOf(chart)
    const categoryLabels = descendants.filter(
      element =>
        typeof propsOf(element).children === 'string' && String(propsOf(element).children).startsWith('Passenger ')
    )

    expect(descendants.filter(element => propsOf(element).rx === 4)).toHaveLength(30)
    expect(categoryLabels.length).toBeGreaterThan(1)
    expect(categoryLabels.length).toBeLessThan(30)
    expect(categoryLabels.map(element => propsOf(element).children)).toContain('Passenger 30')
  })

  it('matches pie data markers to rendered slice colors after filtering unavailable data', () => {
    const chart = LumenPieChart({
      label: 'Round mix',
      series: {
        data: [
          { x: 'Skipped', y: 0 },
          { x: 'Trivia', y: 4 },
          { tone: 'success', x: 'Spotting', y: 8 }
        ],
        id: 'rounds',
        label: 'Rounds'
      }
    }) as ReactElement<ChartFrameOutputProps>
    const slices = descendantsOf(chart).filter(element => propsOf(element).fillRule === 'evenodd')
    const markers = descendantsOf(renderDataOutput(chart)).filter(
      element => propsOf(element).importantForAccessibility === 'no-hide-descendants'
    )

    expect(
      markers.map(element => {
        const style = propsOf(element).style

        return isProps(style) ? style.backgroundColor : undefined
      })
    ).toEqual(slices.map(element => propsOf(element).fill))
    expect(
      descendantsOf(renderDataOutput(chart)).some(element => propsOf(element).children === 'Trivia, Rounds: 4')
    ).toBe(true)
  })

  it.each([
    ['scatter', LumenScatterChart],
    ['combo', LumenComboChart]
  ] as const)('keeps controlled %s selection on fallback controls', (_name, Chart) => {
    const onSelectionChange = vi.fn()
    const x = _name === 'scatter' ? 8 : 'August'
    const element = Chart({
      label: 'Quality',
      onSelectionChange,
      selectedSeriesId: 'quality',
      selectedX: x,
      series: [
        {
          data: [{ x, y: 98 }],
          id: 'quality',
          label: 'Quality',
          mark: 'line'
        }
      ]
    }) as ReactElement<ChartFrameOutputProps>
    const fallback = dataOutput(element)

    expect(element.props.onSelectionChange).toBeUndefined()
    expect(element.props.selectedSeriesId).toBeUndefined()
    expect(element.props.selectedX).toBeUndefined()
    expect(fallback.onSelect).toBe(onSelectionChange)
    expect(fallback.selectedSeriesId).toBe('quality')
    expect(fallback.selectedX).toBe(x)
  })

  it.each([null, { x: 'X', y: 'Y', value: 1, xLabel: null }])(
    'heatmap rejects decoded rows before native formatting: %j',
    datum => {
      const formatCategory = vi.fn((value: number | string) => String(value))
      const heatmap = LumenHeatmap({
        data: [{ x: 'Valid', y: 'Row', value: 2 }, datum],
        label: 'Activity',
        formatCategory
      }) as ReactElement<ChartFrameOutputProps>
      expect(formatCategory).not.toHaveBeenCalled()
      expect(heatmap.props.summary).toBe('No chart data available.')
      expect(dataOutput(heatmap).rows).toEqual([])
    }
  )

  it('exposes missing heatmap and range values through readable rows', () => {
    const heatmap = LumenHeatmap({
      data: [{ value: null, x: 'Monday', y: 'Morning' }],
      label: 'Activity'
    }) as ReactElement<ChartFrameOutputProps>
    const range = LumenRangeChart({
      data: [{ high: 18, low: null, x: 'Monday' }],
      label: 'Forecast'
    }) as ReactElement<ChartFrameOutputProps>

    expect(dataOutput(heatmap).rows?.[0]?.label).toBe('Monday, Morning: Not available')
    expect(dataOutput(range).rows?.[0]?.label).toBe('Monday: Not available to 18')
  })

  it('preserves missing cells and the first measurement at each coordinate', () => {
    const heatmap = LumenHeatmap({
      data: [
        { value: 8, x: 'Monday', y: 'Morning' },
        { value: 80, x: 'Monday', y: 'Morning' },
        { value: null, x: 'Tuesday', y: 'Morning' },
        { value: Number.POSITIVE_INFINITY, x: 'Wednesday', y: 'Morning' }
      ],
      label: 'Activity'
    }) as ReactElement<ChartFrameOutputProps>
    expect(heatmap.props.summary).toBe('1 available heatmap cell.')
    expect(dataOutput(heatmap).rows?.map(row => row.label)).toEqual([
      'Monday, Morning: 8',
      'Tuesday, Morning: Not available',
      'Wednesday, Morning: Not available'
    ])
  })

  it('shows the native heatmap empty state when every cell is unavailable', () => {
    const heatmap = LumenHeatmap({
      data: [
        { value: null, x: 'Monday', y: 'Morning' },
        { value: Number.POSITIVE_INFINITY, x: 'Tuesday', y: 'Morning' }
      ],
      label: 'Activity'
    }) as ReactElement<ChartFrameOutputProps>

    const descendants = descendantsOf(heatmap)

    expect(heatmap.props.summary).toBe('No chart data available.')
    expect(descendants.some(element => propsOf(element).children === 'No chart data available.')).toBe(true)
    expect(descendants.filter(element => propsOf(element).fillOpacity !== undefined)).toHaveLength(0)
  })

  it('summarizes only rendered pie slices', () => {
    const pie = LumenPieChart({
      label: 'Share',
      series: {
        data: [
          { x: 'Available', y: 8 },
          { x: 'Zero', y: 0 },
          { x: 'Negative', y: -2 }
        ],
        id: 'share',
        label: 'Share'
      }
    }) as ReactElement<ChartFrameOutputProps>

    expect(pie.props.summary).toContain('1 point')
    expect(pie.props.summary).toContain('8 to 8')
    expect(dataOutput(pie).series?.[0]?.data.map(datum => datum.x)).toEqual(['Available'])
  })

  it('localizes every library-owned chart support phrase', () => {
    const labels = {
      chartData: 'Datos del gráfico',
      empty: 'No hay datos.',
      formatHeatmapSummary: (count: number) => `${count} celdas disponibles.`,
      notAvailable: 'No disponible',
      size: 'Tamaño'
    }
    const heatmap = LumenHeatmap({
      data: [{ value: null, x: 'Lunes', y: 'Mañana' }],
      label: 'Actividad',
      labels
    }) as ReactElement<ChartFrameOutputProps>
    const scatter = LumenScatterChart({
      label: 'Calidad',
      labels,
      series: [
        {
          data: [{ size: null, x: 1, y: 4 }],
          id: 'quality',
          label: 'Calidad'
        }
      ]
    }) as ReactElement<ChartFrameOutputProps>

    expect(heatmap.props.summary).toBe('0 celdas disponibles.')
    expect(dataOutput(heatmap).rows?.[0]?.label).toBe('Lunes, Mañana: No disponible')
    expect(
      descendantsOf(renderDataOutput(scatter)).some(
        element => propsOf(element).children === '1, Calidad: 4, Tamaño: No disponible'
      )
    ).toBe(true)
  })

  it('exposes scatter bubble sizes and omits points with invalid coordinates', () => {
    const scatter = LumenScatterChart({
      label: 'Quality',
      series: [
        {
          data: [
            { id: 'valid', size: 64, x: 1, y: 98 },
            { id: 'negative-size', size: -64, x: 2, y: 96 },
            { id: 'invalid', size: 36, x: 'January', y: 95 }
          ],
          id: 'quality',
          label: 'Quality'
        }
      ]
    }) as ReactElement<ChartFrameOutputProps>
    const fallback = dataOutput(scatter)

    expect(scatter.props.summary).toContain('2 points')
    expect(fallback.includeSize).toBe(true)
    expect(fallback.series?.[0]?.data.map(datum => datum.id)).toEqual(['valid', 'negative-size'])
    expect(
      descendantsOf(renderDataOutput(scatter)).some(
        element => propsOf(element).children === '2, Quality: 96, Size: Not available'
      )
    ).toBe(true)
  })

  it('shows empty states for invalid scatter coordinates and unavailable ranges', () => {
    const scatter = LumenScatterChart({
      label: 'Quality',
      series: [{ data: [{ x: 'January', y: 95 }], id: 'quality', label: 'Quality' }]
    }) as ReactElement<ChartFrameOutputProps>
    const range = LumenRangeChart({
      data: [{ high: 18, low: null, x: 'Monday' }],
      label: 'Forecast'
    }) as ReactElement<ChartFrameOutputProps>

    expect(scatter.props.summary).toBe('No chart data available.')
    expect(range.props.summary).toBe('No chart data available.')
    for (const chart of [scatter, range]) {
      expect(descendantsOf(chart).some(element => propsOf(element).children === 'No chart data available.')).toBe(true)
    }
  })

  it('omits non-finite native bar marks', () => {
    const bars = LumenBarChart({
      label: 'Quality',
      series: [
        {
          data: [
            { x: 'Finite', y: 98 },
            { x: 'NaN', y: Number.NaN },
            { x: 'Infinite', y: Number.POSITIVE_INFINITY }
          ],
          id: 'quality',
          label: 'Quality'
        }
      ]
    }) as ReactElement<ChartFrameOutputProps>

    expect(descendantsOf(bars).filter(element => propsOf(element).rx === 4)).toHaveLength(1)
  })

  it('keeps repeated native scatter coordinates as distinct marks', () => {
    const scatter = LumenScatterChart({
      label: 'Quality',
      series: [
        {
          data: [
            { x: 1, y: 95 },
            { x: 1, y: 98 }
          ],
          id: 'quality',
          label: 'Quality'
        }
      ]
    }) as ReactElement<ChartFrameOutputProps>
    const keys = descendantsOf(scatter)
      .filter(element => propsOf(element).r !== undefined)
      .map(element => element.key)

    expect(new Set(keys).size).toBe(2)
  })

  it('aligns native combo line points with bar category centers', () => {
    const data = [
      { x: 'Mon', y: 4 },
      { x: 'Tue', y: 8 },
      { x: 'Wed', y: 6 }
    ]
    const combo = LumenComboChart({
      label: 'Activity',
      series: [
        { data, id: 'bars', label: 'Bars', mark: 'bar' },
        { data, id: 'line', label: 'Line', mark: 'line' }
      ]
    }) as ReactElement<ChartFrameOutputProps>
    const descendants = descendantsOf(combo)
    const categoryCenters = descendants
      .filter(element => propsOf(element).rx === 4)
      .map(element => {
        const transform = String(propsOf(element).transform)
        const x = Number(/translate\(([-\d.]+)/u.exec(transform)?.[1])

        return Number((x + Number(propsOf(element).width) / 2).toFixed(3))
      })
    const line = descendants.find(element => propsOf(element).fill === 'none')
    const lineXCoordinates = [...String(propsOf(line).d).matchAll(/[LM]\s+(-?\d+(?:\.\d+)?)/gu)].map(match =>
      Number(match[1])
    )

    expect(categoryCenters).toHaveLength(3)
    expect(lineXCoordinates).toEqual(categoryCenters)
  })
})

const isIntervalModelFactory = (value: unknown): value is (width: number) => unknown => typeof value === 'function'
const intervalModelOf = (chart: ReactElement): unknown => {
  const createModel = propsOf(chart).createModel

  if (!isIntervalModelFactory(createModel)) throw new Error('Expected native interval geometry factory')

  return createModel(320)
}

describe('native interval chart adapters', () => {
  it('waterfall preserves signed balances and rejects partial invalid input', () => {
    const chart = LumenWaterfallChart({
      label: 'Revenue',
      data: [
        { id: 'opening', label: 'Balance', kind: 'total', value: 100 },
        { id: 'income', label: 'Income', value: 40 },
        { id: 'costs', label: 'Costs', value: -180 },
        { id: 'closing', label: 'Balance', kind: 'total', value: -40 }
      ]
    })
    expect(intervalModelOf(chart)).toMatchObject({
      valid: true,
      marks: [
        { start: 0, end: 100, value: 100 },
        { start: 100, end: 140, value: 40 },
        { start: 140, end: -40, value: -180 },
        { start: 0, end: -40, value: -40 }
      ]
    })
    const invalid = LumenWaterfallChart({
      label: 'Revenue',
      data: [{ id: 'invalid', label: 'Invalid', value: Number.NaN }]
    })
    expect(intervalModelOf(invalid)).toMatchObject({ valid: false, marks: [] })
  })

  it('histogram requires density for unequal bin widths and retains original counts', () => {
    const data = [
      { start: 20, end: 40, count: 10 },
      { start: 0, end: 10, count: 5 }
    ]
    expect(intervalModelOf(LumenHistogram({ data, label: 'Distribution' }))).toMatchObject({ valid: false, marks: [] })
    expect(
      intervalModelOf(
        LumenHistogram({ data, label: 'Distribution', frequency: 'density', formatBoundary: value => `${value} ms` })
      )
    ).toMatchObject({
      valid: true,
      marks: [
        { start: 0, end: 10, value: 0.5, label: '0 ms–10 ms' },
        { start: 20, end: 40, value: 0.5 }
      ],
      bins: [{ count: 5 }, { count: 10 }]
    })
    expect(data[0]?.start).toBe(20)
  })
})

test.each([
  { value: Number.NaN, target: 20 },
  { value: Number.POSITIVE_INFINITY, target: 20 },
  { value: 10, target: Number.POSITIVE_INFINITY }
])('does not format invalid native bullet measurements %#', input => {
  const formatValue = vi.fn(() => {
    throw new Error('Invalid bullet model must not invoke application formatters')
  })
  const chart = LumenBulletChart({ ...input, formatValue, label: 'Bullet' })
  if (typeof chart.type !== 'function') throw new Error('Expected native bullet content')
  const rendered: unknown = Reflect.apply(chart.type, undefined, [chart.props])
  if (!isValidElement<ChartFrameOutputProps>(rendered)) throw new Error('Expected native chart frame')
  expect(formatValue).not.toHaveBeenCalled()
  expect(rendered.props.summary).toContain('invalid')
})

describe('expanded native chart adapters', () => {
  it('calendar disclosure keeps missing dates and localized exact values', () => {
    const chart = LumenCalendarHeatmap({
      label: 'Daily',
      startDate: '2024-02-28',
      endDate: '2024-03-01',
      data: [{ date: '2024-02-29', value: 0 }],
      formatDate: date => `Day ${date}`,
      formatValue: value => `${value} events`,
      labels: { notAvailable: 'Unavailable' }
    })
    const disclosure = descendantsOf(chart).find(element => Array.isArray(propsOf(element).rows))
    expect(propsOf(disclosure).rows).toEqual([
      { id: '2024-02-28', label: 'Day 2024-02-28: Unavailable.' },
      { id: '2024-02-29', label: 'Day 2024-02-29: 0 events.' },
      { id: '2024-03-01', label: 'Day 2024-03-01: Unavailable.' }
    ])
  })
  it('funnel preserves stage order and exact values without inferred percentages', () => {
    const chart = LumenFunnelChart({
      label: 'Stages',
      data: [
        { id: 'one', label: 'One', value: 0 },
        { id: 'two', label: 'Two', value: 10 },
        { id: 'three', label: 'Three', value: null }
      ]
    })
    const disclosure = descendantsOf(chart).find(element => Array.isArray(propsOf(element).rows))
    expect(propsOf(disclosure).rows).toEqual([
      { id: 'one', label: 'One: 0.' },
      { id: 'two', label: 'Two: 10.' },
      { id: 'three', label: 'Three: Not available.' }
    ])
  })
  it('box plot preserves every supplied statistic and outlier in localized disclosure', () => {
    const chart = LumenBoxPlot({
      label: 'Distribution',
      statisticLabels: { median: 'Middle value' },
      formatValue: value => `${value} ms`,
      data: [{ id: 'a', label: 'A', min: 1, q1: 2, median: 3, q3: 4, max: 5, outliers: [8, 9] }]
    })
    const disclosure = descendantsOf(chart).find(element => Array.isArray(propsOf(element).rows))
    expect(propsOf(disclosure).rows).toEqual([
      {
        id: 'a',
        label:
          'A. Lower whisker: 1 ms. First quartile: 2 ms. Middle value: 3 ms. Third quartile: 4 ms. Upper whisker: 5 ms. Outliers: 8 ms, 9 ms.'
      }
    ])
  })
  it('invalid charts never call value or date formatters', () => {
    const formatter = vi.fn(() => {
      throw new Error('Invalid inputs must not reach formatters')
    })
    const charts = [
      LumenCalendarHeatmap({
        label: 'Daily',
        data: [],
        startDate: '2024-02-30',
        endDate: '2024-03-01',
        formatDate: formatter,
        formatValue: formatter
      }),
      LumenFunnelChart({ label: 'Stages', data: [{ id: 'a', label: 'A', value: -1 }], formatValue: formatter }),
      LumenBoxPlot({
        label: 'Distribution',
        data: [{ id: 'a', label: 'A', min: 5, q1: 2, median: 3, q3: 4, max: 5 }],
        formatValue: formatter
      })
    ]
    expect(formatter).not.toHaveBeenCalled()
    charts.forEach(chart => {
      expect(propsOf(chart).summary).toBe('Chart data is invalid. Check the supplied values.')
    })
  })
})

test('calendar keeps every exact date accessible when the visible data list is disabled', () => {
  const chart = LumenCalendarHeatmap({
    label: 'Daily',
    startDate: '2024-02-28',
    endDate: '2024-02-29',
    data: [{ date: '2024-02-29', value: 7 }],
    showData: false,
    formatDate: date => date
  })
  const accessiblePlot = descendantsOf(chart).find(element => propsOf(element).accessible === true)
  expect(propsOf(accessiblePlot).accessibilityLabel).toBe('2024-02-28: Not available. 2024-02-29: 7.')
  expect(propsOf(accessiblePlot).accessibilityElementsHidden).toBe(false)
})

test('box plot keeps all statistics accessible with the data list disabled', () => {
  const chart = LumenBoxPlot({
    label: 'Distribution',
    showData: false,
    data: [{ id: 'a', label: 'A', min: 1, q1: 2, median: 3, q3: 4, max: 5, outliers: [8] }]
  })
  const row = descendantsOf(chart).find(element => propsOf(element).accessible === true)
  expect(propsOf(row).accessibilityLabel).toBe(
    'A. Lower whisker: 1. First quartile: 2. Median: 3. Third quartile: 4. Upper whisker: 5. Outliers: 8.'
  )
})

const isChartList = (value: unknown): value is readonly unknown[] => Array.isArray(value)

const textsOf = (node: ReactNode): unknown[] => descendantsOf(node).map(element => propsOf(element).children)

const gridLinesOf = (node: ReactNode): Props[] =>
  descendantsOf(node)
    .map(propsOf)
    .filter(props => props.y1 !== undefined && props.y1 === props.y2)

const stylesOf = (node: ReactNode): Props[] =>
  descendantsOf(node)
    .map(element => propsOf(element).style)
    .filter(isProps)

const renderChartContent = (chart: ReactElement): ReactElement => {
  if (typeof chart.type !== 'function') throw new Error('Expected native chart content')

  const rendered: unknown = Reflect.apply(chart.type, undefined, [chart.props])

  if (!isValidElement(rendered)) throw new Error('Expected native chart frame')

  return rendered
}

/** Renders the first descendant component matching `predicate`, for parts that measure or keep state. */
const renderDescendant = (node: ReactNode, predicate: (props: Props) => boolean): ReactNode => {
  const element = descendantsOf(node).find(candidate => predicate(propsOf(candidate)))

  if (!element || typeof element.type !== 'function') throw new Error('Expected a native chart part')

  const rendered: unknown = Reflect.apply(element.type, undefined, [element.props])

  if (!isValidElement(rendered)) throw new Error('Expected a rendered native chart part')

  return rendered
}

const axisTicksOf = (node: ReactNode): Props[] => {
  const ticks = propsOf(descendantsOf(node).find(element => isChartList(propsOf(element).ticks))).ticks

  return isChartList(ticks) ? ticks.filter(isProps) : []
}

describe('native value axes', () => {
  it('rounds bar domains to nice ticks with compact default labels and exact readable values', () => {
    const chart = LumenBarChart({
      label: 'Revenue',
      series: [
        {
          data: [
            { x: 'Q1', y: 12_000 },
            { x: 'Q2', y: 18_000 }
          ],
          id: 'revenue',
          label: 'Revenue'
        }
      ]
    }) as ReactElement<ChartFrameOutputProps>
    const texts = textsOf(chart)

    for (const label of ['0', '5K', '10K', '15K', '20K']) expect(texts).toContain(label)
    expect(texts).not.toContain('5000')
    // Every tick gets a hairline, including 20K on the plot's top edge; zero is the full-opacity baseline.
    expect(gridLinesOf(chart).map(line => [line.stroke, line.strokeOpacity])).toEqual([
      ['#d1d5db', 1],
      ['#d1d5db', lumenChartOpacities.grid],
      ['#d1d5db', lumenChartOpacities.grid],
      ['#d1d5db', lumenChartOpacities.grid],
      ['#d1d5db', lumenChartOpacities.grid]
    ])
    expect(textsOf(renderDataOutput(chart))).toContain(`Q1, Revenue: ${localeValue(12_000)}`)
  })

  it('labels line axes on the nice domain with a gridline at every tick', () => {
    const chart = LumenLineChart({
      label: 'Temperature',
      series: [
        {
          data: [
            { x: 'Mon', y: 12 },
            { x: 'Tue', y: 18 }
          ],
          id: 'temperature',
          label: 'Temperature'
        }
      ],
      showData: false
    }) as ReactElement<ChartFrameOutputProps>
    const texts = textsOf(chart)

    for (const label of ['12', '14', '16', '18']) expect(texts).toContain(label)
    // No zero in the domain, so all four ticks, edges included, are hairlines.
    expect(gridLinesOf(chart).map(line => line.strokeOpacity)).toEqual([
      lumenChartOpacities.grid,
      lumenChartOpacities.grid,
      lumenChartOpacities.grid,
      lumenChartOpacities.grid
    ])
  })

  it('keeps a consumer value formatter on every tick instead of compact labels', () => {
    const chart = LumenLineChart({
      formatValue: value => `${value} pts`,
      label: 'Score',
      series: [
        {
          data: [
            { x: 'Mon', y: 0 },
            { x: 'Tue', y: 15_000 }
          ],
          id: 'score',
          label: 'Score'
        }
      ],
      showData: false
    }) as ReactElement<ChartFrameOutputProps>
    const texts = textsOf(chart)

    expect(texts).toContain('5000 pts')
    expect(texts).not.toContain('5K')
  })

  it('draws the combo value axis, gridlines, and category labels', () => {
    const data = [
      { x: 'Mon', y: 4 },
      { x: 'Tue', y: 8 },
      { x: 'Wed', y: 6 }
    ]
    const chart = LumenComboChart({
      label: 'Activity',
      series: [
        { data, id: 'bars', label: 'Bars', mark: 'bar' },
        { data, id: 'line', label: 'Line', mark: 'line' }
      ],
      showData: false
    }) as ReactElement<ChartFrameOutputProps>
    const texts = textsOf(chart)

    for (const label of ['0', '2', '4', '6', '8', 'Mon', 'Tue', 'Wed']) expect(texts).toContain(label)
    expect(gridLinesOf(chart).map(line => line.strokeOpacity)).toEqual([
      1,
      lumenChartOpacities.grid,
      lumenChartOpacities.grid,
      lumenChartOpacities.grid,
      lumenChartOpacities.grid
    ])
  })

  it('formats waterfall and histogram axes with the core compact rule by default', () => {
    const waterfall = LumenWaterfallChart({
      data: [
        { id: 'opening', kind: 'total', label: 'Balance', value: 100_000 },
        { id: 'income', label: 'Income', value: 40_000 }
      ],
      label: 'Revenue'
    })
    const histogram = LumenHistogram({
      data: [
        { count: 4, end: 10_000, start: 0 },
        { count: 9, end: 20_000, start: 10_000 }
      ],
      label: 'Distribution'
    })

    expect(intervalModelOf(waterfall)).toMatchObject({ tickLabels: ['0', '50K', '100K', '150K'] })
    expect(intervalModelOf(histogram)).toMatchObject({ marks: [{ label: '0–10K' }, { label: '10K–20K' }] })
  })
})

describe('native compact chart axes', () => {
  it('keeps core nice bullet ticks and formats them with the shared axis rule', () => {
    const percent = renderChartContent(
      LumenBulletChart({
        formatValue: value => `${value}%`,
        label: 'On-time delivery',
        ranges: [
          { end: 70, label: 'Developing' },
          { end: 90, label: 'Consistent' },
          { end: 100, label: 'Excellent' }
        ],
        target: 95,
        value: 86
      })
    )
    const plain = renderChartContent(LumenBulletChart({ label: 'Orders', target: 3_000, value: 2_400 }))

    expect(axisTicksOf(percent).map(tick => [tick.label, tick.align])).toEqual([
      ['0%', 'start'],
      ['25%', 'center'],
      ['50%', 'center'],
      ['75%', 'center'],
      ['100%', 'end']
    ])
    // The core axis preserves its nice steps; labels group thousands.
    expect(axisTicksOf(plain).map(tick => [tick.label, tick.ratio])).toEqual([
      ['0', 0],
      ['1,000', 1 / 3],
      ['2,000', 2 / 3],
      ['3,000', 1]
    ])
    // A 2px ink target marker over a fully rounded track that clips its bands.
    expect(stylesOf(percent).some(style => style.width === 2 && style.backgroundColor === '#111827')).toBe(true)
    expect(stylesOf(percent).some(style => style.borderRadius === 9999 && style.overflow === 'hidden')).toBe(true)
  })

  it('keeps core nice lollipop and dumbbell ticks with compact default labels', () => {
    const lollipop = renderChartContent(
      LumenLollipopChart({
        data: [
          { id: 'north', label: 'North', value: 12_000 },
          { id: 'south', label: 'South', value: 18_500 }
        ],
        label: 'Revenue'
      })
    )
    const dumbbell = renderChartContent(
      LumenDumbbellChart({
        data: [
          { id: 'north', label: 'North', reference: 30, value: 42 },
          { id: 'south', label: 'South', reference: 64, value: 87 }
        ],
        label: 'Satisfaction'
      })
    )

    expect(axisTicksOf(lollipop).map(tick => tick.label)).toEqual(['0', '5K', '10K', '15K', '20K'])
    expect(axisTicksOf(dumbbell).map(tick => [tick.label, tick.ratio, tick.align])).toEqual([
      ['0', 0, 'start'],
      ['25', 0.25, 'center'],
      ['50', 0.5, 'center'],
      ['75', 0.75, 'center'],
      ['100', 1, 'end']
    ])
  })

  it('keeps explicit bounds while positioning their interior ticks by value', () => {
    const chart = renderChartContent(
      LumenBulletChart({
        label: 'Progress',
        value: 64,
        target: 80,
        domain: { min: -13, max: 87 }
      })
    )
    const ticks = axisTicksOf(chart)

    expect(ticks.length).toBeGreaterThan(3)
    expect(ticks).toEqual(expect.arrayContaining([expect.objectContaining({ value: 0, ratio: 0.13 })]))
    expect(ticks.some(tick => tick.ratio === 0 || tick.ratio === 1)).toBe(false)
  })

  it('insets box plot whiskers from the plot edges on the shared nice axis', () => {
    const chart = LumenBoxPlot({
      data: [{ id: 'a', label: 'A', max: 10, median: 5, min: 0, q1: 2, q3: 8 }],
      label: 'Distribution'
    })
    const coordinates = descendantsOf(chart)
      .map(propsOf)
      .flatMap(props => [props.x1, props.x2, props.cx])
      .filter((value): value is number => typeof value === 'number')

    expect(Math.min(...coordinates)).toBe(lumenBoxPlotInset)
    expect(Math.max(...coordinates)).toBe(640 - lumenBoxPlotInset)
    // The shared axis targets five ticks but prefers six integer labels over needless decimals.
    expect(axisTicksOf(chart).map(tick => [tick.label, tick.ratio])).toEqual([
      ['0', 0],
      ['2', 0.2],
      ['4', 0.4],
      ['6', 0.6],
      ['8', 0.8],
      ['10', 1]
    ])
  })

  it('tints the box over the surface with a hairline series stroke and a 2px median', () => {
    const chart = LumenBoxPlot({
      data: [{ id: 'a', label: 'A', max: 5, median: 3, min: 1, outliers: [8, 9], q1: 2, q3: 4 }],
      label: 'Distribution'
    })
    const props = descendantsOf(chart).map(propsOf)
    const box = props.find(item => item.fillOpacity === 0.25)

    expect(box).toMatchObject({ fill: '#2463eb', rx: 3, stroke: '#2463eb', strokeWidth: 1.5 })
    expect(props.some(item => item.fill === '#ffffff' && item.rx === 3)).toBe(true)
    expect(props.find(item => item.stroke === '#111827')).toMatchObject({ strokeWidth: 2 })
    expect(axisTicksOf(chart).map(tick => tick.label)).toEqual(['0', '2', '4', '6', '8', '10'])
  })
})

describe('native calendar heatmap and funnel styling', () => {
  it('shades calendar cells on a continuous series ramp, steps the legend, and strokes only missing days', () => {
    const chart = LumenCalendarHeatmap({
      data: [
        { date: '2024-02-27', value: 2 },
        { date: '2024-02-28', value: 3 },
        { date: '2024-02-29', value: 8 }
      ],
      endDate: '2024-02-29',
      label: 'Daily',
      showData: false,
      startDate: '2024-02-26'
    })
    const cells = descendantsOf(renderDescendant(chart, props => props.model !== undefined))
      .map(propsOf)
      .filter(props => props.rx === 3)
    const swatches = stylesOf(chart).filter(style => style.width === 10 && style.height === 10)
    const opacities = cells.slice(1).map(cell => Number(cell.fillOpacity))

    expect(cells.map(cell => [cell.fill, cell.stroke])).toEqual([
      ['#f3f4f6', '#d1d5db'],
      ['#2463eb', undefined],
      ['#2463eb', undefined],
      ['#2463eb', undefined]
    ])
    expect(cells[0]?.fillOpacity).toBeUndefined()
    // 0.15 + ratio × 0.85, as on the web: 3 sits a sixth of the way from 2 to 8, between two legend steps.
    for (const [index, expected] of [0.15, 0.15 + 0.85 / 6, 1].entries()) {
      expect(opacities[index]).toBeCloseTo(expected, 10)
    }
    expect(cells.map(cell => cell.rx)).toEqual([3, 3, 3, 3])
    expect(swatches.map(style => style.opacity)).toEqual(lumenCalendarHeatmapRamp)
    expect(swatches.every(style => style.backgroundColor === '#2463eb')).toBe(true)
    expect(textsOf(chart)).toEqual(expect.arrayContaining(['Low: 2', 'High: 8', '× Not available']))
  })

  it('cycles funnel stages through the series palette with rounded bars', () => {
    const chart = LumenFunnelChart({
      data: [
        { id: 'visits', label: 'Visits', value: 1_200 },
        { id: 'started', label: 'Started', value: 720 },
        { id: 'completed', label: 'Completed', value: 360 }
      ],
      label: 'Sign-up stages'
    })
    const bars = stylesOf(chart).filter(style => style.height === 28 && typeof style.width === 'string')
    const value = descendantsOf(chart).find(element => propsOf(element).children === localeValue(1_200))
    const valueStyle = propsOf(value).style

    expect(bars.map(style => [style.backgroundColor, style.borderRadius])).toEqual([
      ['#2463eb', 4],
      ['#854dff', 4],
      ['#06a77d', 4]
    ])
    expect(isProps(valueStyle) ? valueStyle : {}).toMatchObject({
      color: '#111827',
      fontSize: 13,
      fontVariant: ['tabular-nums']
    })
    expect(
      descendantsOf(chart).some(element => propsOf(element).children === 'Visits' && isProps(propsOf(element).style))
    ).toBe(true)
  })
})

const legendItemsOf = (node: ReactNode): Props[] => {
  const items = propsOf(descendantsOf(node).find(element => isChartList(propsOf(element).items))).items

  return isChartList(items) ? items.filter(isProps) : []
}

const renderLegend = (node: ReactNode): unknown => {
  const legend = descendantsOf(node).find(element => isChartList(propsOf(element).items))

  if (!legend || typeof legend.type !== 'function') throw new Error('Expected a chart legend')

  return Reflect.apply(legend.type, undefined, [legend.props])
}

const xTickTextsOf = (node: ReactNode, height: number): unknown[] =>
  descendantsOf(node)
    .map(propsOf)
    .filter(item => String(item.transform).endsWith(` ${height - 16})`))
    .map(item => item.children)

describe('native chart parity details', () => {
  const visits = {
    data: [
      { x: 'Mon', y: 18 },
      { x: 'Tue', y: 26 }
    ],
    id: 'visits',
    label: 'Visits'
  }
  const registrations = {
    data: [
      { x: 'Mon', y: 12 },
      { x: 'Tue', y: 20 }
    ],
    id: 'registrations',
    label: 'Sign-ups'
  }

  it('shows a series legend only for two or more series', () => {
    const single = LumenLineChart({ label: 'Visits', series: [visits], showData: false })
    const multiple = LumenLineChart({ label: 'Traffic', series: [visits, registrations], showData: false })
    const rendered = renderLegend(multiple)

    expect(renderLegend(single)).toBeNull()
    expect(legendItemsOf(multiple).map(item => [item.label, item.color])).toEqual([
      ['Visits', '#2463eb'],
      ['Sign-ups', '#854dff']
    ])
    expect(isValidElement(rendered) ? textsOf(rendered) : []).toEqual(expect.arrayContaining(['Visits', 'Sign-ups']))
  })

  it('names pie slices in the legend and shows the supplied donut center', () => {
    const series = {
      data: [
        { label: 'Astro', x: 'astro', y: 46 },
        { x: 'React', y: 30 },
        { x: 'Skipped', y: 0 }
      ],
      id: 'share',
      label: 'Share'
    }
    const donut = LumenPieChart({ centerLabel: 'Projects', centerValue: '2,480', label: 'Share', series })
    const pie = LumenPieChart({ centerValue: '2,480', label: 'Share', series, variant: 'pie' })

    expect(legendItemsOf(donut).map(item => item.label)).toEqual(['Astro', 'React'])
    expect(textsOf(donut)).toEqual(expect.arrayContaining(['2,480', 'Projects']))
    expect(descendantsOf(donut).some(element => propsOf(element).accessibilityLabel === '2,480 Projects')).toBe(true)
    // A full pie has no center opening, so the center content stays off.
    expect(textsOf(pie)).not.toContain('2,480')
  })

  it.each([
    ['bar', () => LumenBarChart({ description: 'Weekly', heading: 'Traffic', label: 'Traffic', series: [visits] })],
    ['pie', () => LumenPieChart({ description: 'Weekly', heading: 'Traffic', label: 'Traffic', series: visits })],
    [
      'scatter',
      () =>
        LumenScatterChart({
          description: 'Weekly',
          heading: 'Traffic',
          label: 'Traffic',
          series: [{ data: [{ x: 1, y: 2 }], id: 'points', label: 'Points' }]
        })
    ],
    [
      'range',
      () =>
        LumenRangeChart({
          data: [{ high: 4, low: 2, x: 'Mon' }],
          description: 'Weekly',
          heading: 'Traffic',
          label: 'Traffic'
        })
    ],
    [
      'combo',
      () =>
        LumenComboChart({
          description: 'Weekly',
          heading: 'Traffic',
          label: 'Traffic',
          series: [{ ...visits, mark: 'bar' }]
        })
    ]
  ] as const)('passes the %s chart heading and description to the frame', (_name, render) => {
    const props = propsOf(render())

    expect(props.heading).toBe('Traffic')
    expect(props.description).toBe('Weekly')
  })

  it('marks line points as surface-filled rings, dashes later series and fades the area', () => {
    const chart = LumenLineChart({ area: true, label: 'Traffic', series: [visits, registrations], showData: false })
    const props = descendantsOf(chart).map(propsOf)
    const markers = props.filter(item => item.r === 3)
    const lines = props.filter(item => item.fill === 'none' && typeof item.d === 'string')
    const stops = props.filter(item => item.stopColor !== undefined)

    expect(markers).toHaveLength(4)
    expect(markers.every(item => item.fill === '#ffffff' && item.strokeWidth === 2)).toBe(true)
    expect(lines.map(item => item.strokeDasharray)).toEqual([undefined, '8 5'])
    expect(props.filter(item => String(item.fill).startsWith('url(#lumen-line-area-test-'))).toHaveLength(2)
    expect(stops.map(item => item.stopOpacity)).toEqual([lumenChartOpacities.area, 0, lumenChartOpacities.area, 0])
  })

  it('draws the combo overlay with the web line series styling and a legend', () => {
    const chart = LumenComboChart({
      label: 'Orders',
      series: [
        { ...visits, label: 'Orders', mark: 'bar' },
        { ...registrations, label: 'Plan', mark: 'line' }
      ],
      showData: false
    })
    const props = descendantsOf(chart).map(propsOf)
    const overlay = props.find(item => item.fill === 'none' && typeof item.d === 'string')

    expect(overlay?.strokeDasharray).toBe('8 5')
    expect(props.filter(item => item.r === 3.5 && item.stroke === '#854dff')).toHaveLength(2)
    expect(legendItemsOf(chart).map(item => [item.label, item.color])).toEqual([
      ['Orders', '#2463eb'],
      ['Plan', '#854dff']
    ])
  })

  it('draws scatter value gridlines, numeric x ticks and translucent bubbles', () => {
    const chart = LumenScatterChart({
      label: 'Bundle size and render time',
      series: [
        {
          data: [
            { size: 12, x: 12, y: 28 },
            { size: 28, x: 31, y: 54 }
          ],
          id: 'releases',
          label: 'Releases'
        }
      ],
      showData: false
    })
    const bubbles = descendantsOf(chart)
      .map(propsOf)
      .filter(item => item.r !== undefined)

    expect(gridLinesOf(chart).length).toBeGreaterThanOrEqual(3)
    expect(xTickTextsOf(chart, 320).length).toBeGreaterThanOrEqual(2)
    expect(xTickTextsOf(chart, 320)).toContain('20')
    expect(bubbles.every(item => item.fillOpacity === 0.72 && item.stroke === item.fill)).toBe(true)
  })

  it('draws range gridlines, interval guides and a label for every day, including unavailable ones', () => {
    const chart = LumenRangeChart({
      data: [
        { high: 28, low: 16, x: 'Mon' },
        { high: null, low: 21, x: 'Tue' },
        { high: 42, low: 27, x: 'Wed' }
      ],
      label: 'Daily forecast range',
      showData: false
    })
    const guides = descendantsOf(chart)
      .map(propsOf)
      .filter(item => item.strokeDasharray === '2 3' && item.x1 === item.x2)

    expect(gridLinesOf(chart).length).toBeGreaterThanOrEqual(3)
    expect(xTickTextsOf(chart, 320)).toEqual(['Mon', 'Tue', 'Wed'])
    expect(guides).toHaveLength(2)
  })

  it('formats default exact values with grouping and at most two decimals', () => {
    const chart = LumenBarChart({
      label: 'Revenue',
      series: [
        {
          data: [
            { x: 'Q1', y: 1_200 },
            { x: 'Q2', y: 35.456 }
          ],
          id: 'revenue',
          label: 'Revenue'
        }
      ]
    }) as ReactElement<ChartFrameOutputProps>

    expect(textsOf(renderDataOutput(chart))).toEqual(
      expect.arrayContaining([`Q1, Revenue: ${localeValue(1_200)}`, `Q2, Revenue: ${localeValue(35.46)}`])
    )
  })

  it('opens chart data from a quiet inline toggle instead of a nested card', () => {
    const chart = LumenLineChart({
      label: 'Traffic',
      series: [visits, registrations]
    }) as ReactElement<ChartFrameOutputProps>
    const disclosure = renderDescendant(renderDataOutput(chart), props => props.labels !== undefined)
    const toggle = descendantsOf(disclosure).find(element => propsOf(element).accessibilityRole === 'button')
    const container = isValidElement(disclosure) ? propsOf(disclosure).style : undefined

    expect(propsOf(toggle).accessibilityState).toEqual({ expanded: false })
    expect(textsOf(toggle)).toContain('View chart data')
    expect(isProps(container) ? container : {}).toMatchObject({ borderTopColor: '#d1d5db', borderTopWidth: 1 })
    // Collapsed, the exact values are not mounted.
    expect(descendantsOf(disclosure).some(element => propsOf(element).accessibilityRole === 'list')).toBe(false)
  })

  it('squares histogram bins so neighboring bins nearly touch', () => {
    const histogram = LumenHistogram({
      data: [
        { count: 4, end: 10, start: 0 },
        { count: 9, end: 20, start: 10 }
      ],
      label: 'Distribution'
    })
    const content = renderDescendant(histogram, props => props.createModel !== undefined)
    const plot = renderDescendant(content, props => props.model !== undefined)
    const bins = descendantsOf(plot)
      .map(propsOf)
      .filter(item => item.fill === '#2463eb')

    expect(bins).toHaveLength(2)
    expect(bins.every(item => item.rx === 0)).toBe(true)
  })

  it('sizes calendar heatmap cells from the measured width and names each month once', () => {
    const chart = LumenCalendarHeatmap({
      data: [],
      endDate: '2026-03-31',
      label: 'Daily',
      locale: 'en-US',
      showData: false,
      startDate: '2026-01-01'
    })
    const grid = renderDescendant(chart, props => props.model !== undefined)
    const plot = descendantsOf(grid).find(element => typeof propsOf(element).height === 'number')
    const cells = descendantsOf(grid)
      .map(propsOf)
      .filter(item => item.rx === 3)
    const months = textsOf(grid).filter(text => ['Jan', 'Feb', 'Mar'].includes(String(text)))

    expect(Number(propsOf(plot).width)).toBeLessThanOrEqual(320)
    expect(descendantsOf(grid).some(element => propsOf(element).horizontal === true)).toBe(false)
    expect(cells).toHaveLength(90)
    expect(months).toEqual(['Jan', 'Feb', 'Mar'])
  })

  it('stretches the sparkline to its container and rings the latest value', () => {
    const sparkline = LumenSparkline({ label: 'Weekly adoption trend', values: [12, 18, 16, 27, 35] })
    const style = propsOf(sparkline).style
    const endpoint = descendantsOf(sparkline)
      .map(propsOf)
      .find(item => item.r !== undefined)

    expect(isChartList(style) && isProps(style[0]) ? style[0] : {}).toMatchObject({ width: '100%' })
    expect(endpoint).toMatchObject({ fill: '#ffffff', stroke: '#2463eb', strokeWidth: 2 })
  })
})
