import { describe, expect, test as it, test } from 'vitest'

import {
  createLumenHeatmapModel,
  createLumenHistogramGeometry,
  createLumenLineChartModel,
  createLumenWaterfallGeometry,
  getLumenHeatmapColor,
  getLumenHeatmapColorMix
} from './chart-models.js'
import { createLumenHeatmapGeometry, normalizeLumenHeatmapData } from './charts.js'

test.each([
  null,
  {},
  1,
  [null],
  [undefined],
  new Array<unknown>(1),
  [{ id: 'a', label: 'A', data: [null] }],
  [{ id: 'a', label: 'A', data: new Array<unknown>(1) }],
  [{ id: 'a', label: 'A', data: [{ x: 'A', y: '1' }] }],
  [{ id: 'a', label: 'A', data: [{ x: 'A', y: 1, label: null }] }],
  [{ id: 'a', label: 'A', data: [{ x: 'A', y: 1 }], tone: 'invalid' }]
])('line chart models fail closed before reading malformed decoded series: %j', input => {
  const model: unknown = Reflect.apply(createLumenLineChartModel, undefined, [input])

  expect(model).toMatchObject({ categories: [], series: [], geometries: [] })
})

test('line series preserve non-finite numeric gaps alongside usable data', () => {
  const model = createLumenLineChartModel([
    {
      id: 'a',
      label: 'A',
      data: [
        { x: 'A', y: 1 },
        { x: 'B', y: Number.POSITIVE_INFINITY }
      ]
    }
  ])

  expect(model.categories).toEqual(['A', 'B'])
  expect(model.series).toHaveLength(1)
})

test.each([
  null,
  1,
  'annotation',
  [],
  {},
  { id: 'a', label: 'A', value: 1, axis: 'z' },
  { id: 'a', label: null, value: 1 },
  { id: 'a', label: 'A', value: Number.POSITIVE_INFINITY },
  { id: 'a', label: 'A', value: 1, tone: 'invalid' }
])('line charts ignore malformed decoded annotations: %j', annotation => {
  const valid = { id: 'target', label: 'Target', value: 5 }
  const model: unknown = Reflect.apply(createLumenLineChartModel, undefined, [
    [
      {
        id: 'a',
        label: 'A',
        data: [
          { x: 'A', y: 0 },
          { x: 'B', y: 10 }
        ]
      }
    ],
    { annotations: [annotation, valid] }
  ])
  expect(model).toMatchObject({ annotationMarks: [{ ...valid, axis: 'y' }] })
})

test.each([null, 1, {}])('line charts ignore malformed annotation containers: %j', annotations => {
  const model: unknown = Reflect.apply(createLumenLineChartModel, undefined, [[], { annotations }])
  expect(model).toMatchObject({ annotationMarks: [] })
})

test.each([
  null,
  undefined,
  1,
  'cell',
  [],
  {},
  { x: null, y: 'Y', value: 1 },
  { x: 'X', y: Number.POSITIVE_INFINITY, value: 1 },
  { x: 'X', y: 'Y', value: '1' },
  { x: 'X', y: 'Y', value: 1, label: null },
  { x: 'X', y: 'Y', value: 1, id: 1 },
  { x: 'X', y: 'Y', value: 1, tone: 'other' },
  { x: 'X', y: 'Y', value: 1, xLabel: 1 },
  { x: 'X', y: 'Y', value: 1, yLabel: [] }
])('heatmap rejects malformed decoded cells before any coordinate access: %j', cell => {
  const data = [{ x: 'Valid', y: 'Row', value: 2 }, cell]
  expect(normalizeLumenHeatmapData(data)).toEqual([])
  expect(createLumenHeatmapGeometry(data)).toMatchObject({ cells: [], xCategories: [], yCategories: [] })
  expect(createLumenHeatmapModel(data)).toMatchObject({ cells: [], xTicks: [], yTicks: [] })
})

describe('continuous line chart model', () => {
  for (const width of [240, 320]) {
    for (const xScale of ['categorical', 'linear'] as const) {
      it(`keeps a positive ${xScale} plot at ${width}px with verbose value labels`, () => {
        const model = createLumenLineChartModel(
          [
            {
              id: 'amount',
              label: 'Amount',
              data: [
                { x: 0, y: 10 },
                { x: 10, y: 20 }
              ]
            }
          ],
          { width, xScale, formatValue: value => `$${value.toFixed(2)} Colombian pesos` }
        )

        expect(model.width - model.paddingRight - model.paddingLeft).toBeGreaterThanOrEqual(40)
        expect(model.positions[1]).toBeGreaterThan(model.positions[0] ?? 0)
        expect(model.geometries[0]?.points.map(point => point.xCoordinate)).toEqual(model.positions)
        expect(model.categoryTicks.length).toBeGreaterThan(0)
      })
    }
  }

  it('shares the actual elapsed-time domain across sparse series and sorts coordinates', () => {
    const model = createLumenLineChartModel(
      [
        {
          id: 'a',
          label: 'A',
          data: [
            { x: 100, y: 8 },
            { x: 0, y: 2 }
          ]
        },
        { id: 'b', label: 'B', data: [{ x: 10, y: 4 }] }
      ],
      { xScale: 'linear' }
    )
    expect(model.categories).toEqual([0, 10, 100])
    const [start = 0, middle = 0, end = 0] = model.positions
    expect((middle - start) / (end - start)).toBeCloseTo(0.1)
    expect(model.geometries[1]?.points[0]?.xCoordinate).toBe(middle)
    expect(model.series[0]?.data[1]?.y).toBeNull()
  })

  it('preserves missing observations and rejects invalid time coordinates', () => {
    const model = createLumenLineChartModel(
      [
        {
          id: 'a',
          label: 'A',
          data: [
            { x: '2026-10-01T00:00:00Z', y: 3 },
            { x: '2026-10-02T00:00:00Z', y: null },
            { x: '2026-10-04T00:00:00Z', y: 6 },
            { x: 'invalid', y: 99 }
          ]
        }
      ],
      { xScale: 'time' }
    )
    expect(model.categories).toHaveLength(3)
    expect(model.geometries[0]?.path.match(/M/gu)).toHaveLength(2)
    expect(model.domain.max).toBeLessThan(99)
  })

  it('positions annotations in data space and omits out-of-domain annotations', () => {
    const model = createLumenLineChartModel(
      [
        {
          id: 'a',
          label: 'A',
          data: [
            { x: 0, y: 1 },
            { x: 10, y: 9 }
          ]
        }
      ],
      {
        annotations: [
          { axis: 'x', id: 'event', label: 'Launch', value: 5 },
          { id: 'target', label: 'Goal', value: 6 },
          { id: 'outside', label: 'Outside', value: 50 }
        ],
        xScale: 'linear'
      }
    )
    expect(model.annotationMarks.map(mark => mark.id)).toEqual(['event', 'target'])
    expect(model.annotationMarks[0]?.coordinate).toBe((model.paddingLeft + model.width - model.paddingRight) / 2)
    // An x annotation label needs room above the plot.
    expect(model.paddingTop).toBe(32)
  })

  it('keeps source observations while limiting ticks to an explicit viewport', () => {
    const model = createLumenLineChartModel(
      [
        {
          id: 'a',
          label: 'A',
          data: [
            { x: 0, y: 0 },
            { x: 50, y: 50 },
            { x: 100, y: 100 }
          ]
        }
      ],
      {
        xScale: 'linear',
        xDomain: { min: 25, max: 75 },
        domain: { min: 25, max: 75 }
      }
    )
    expect(model.categories).toEqual([0, 50, 100])
    expect(
      model.categoryTicks.every(
        tick => tick.position >= model.paddingLeft && tick.position <= model.width - model.paddingRight
      )
    ).toBe(true)
    expect(model.domain).toEqual({ min: 25, max: 75 })
  })
})

describe('waterfall geometry', () => {
  it.each([
    null,
    undefined,
    1,
    'row',
    [],
    {},
    { id: 1, label: 'A', value: 2 },
    { id: 'a', label: null, value: 2 },
    { id: 'a', label: 'A', value: '2' },
    { id: 'a', label: 'A', value: 2, kind: 'other' },
    { id: 'a', label: 'A', value: 2, tone: 'other' }
  ])('rejects malformed decoded waterfall rows: %j', row => {
    const model = createLumenWaterfallGeometry([{ id: 'valid', label: 'Valid', value: 3 }, row])
    expect(model).toMatchObject({ marks: [], connectors: [], categoryTicks: [], valid: false })
  })

  it('reserves axis space using the renderer font size and keeps a positive plotting width', () => {
    const data = [{ id: 'value', label: 'Value', value: 120 }]
    const native = createLumenWaterfallGeometry(data, { width: 266, axisFontSize: 12 })
    const web = createLumenWaterfallGeometry(data, { width: 266 })
    expect(native.left).toBe(web.left / 2)
    const large = createLumenWaterfallGeometry(data, {
      width: 266,
      axisFontSize: 48,
      formatValue: value => `${value} very long units`
    })
    expect(large.marks[0]?.width).toBeGreaterThan(0)
    expect(large.right - large.left).toBeGreaterThanOrEqual(40)
    expect(createLumenWaterfallGeometry(data, { axisFontSize: Number.NaN }).left).toBe(
      createLumenWaterfallGeometry(data).left
    )
  })

  it('colors totals, increases, and decreases with distinct default tones', () => {
    const model = createLumenWaterfallGeometry([
      { id: 'start', label: 'Start', value: 100, kind: 'total' },
      { id: 'gain', label: 'Gain', value: 30 },
      { id: 'loss', label: 'Loss', value: -12 },
      { id: 'pinned', label: 'Pinned', value: -5, tone: 'accent' }
    ])

    expect(model.marks.map(mark => mark.tone)).toEqual(['series-1', 'series-2', 'series-5', 'accent'])
  })

  it('uses signed changes and explicit totals without mutating input', () => {
    const data = [
      { id: 'opening', label: 'Opening', kind: 'total' as const, value: 100 },
      { id: 'income', label: 'Income', value: 40 },
      { id: 'costs', label: 'Costs', value: -180 },
      { id: 'closing', label: 'Closing', kind: 'total' as const, value: -40 }
    ]
    const model = createLumenWaterfallGeometry(data)
    expect(model.marks.map(({ start, end }) => [start, end])).toEqual([
      [0, 100],
      [100, 140],
      [140, -40],
      [0, -40]
    ])
    expect(model.marks.every(mark => mark.height >= 0 && Number.isFinite(mark.y))).toBe(true)
    expect(model.connectors).toHaveLength(3)
    expect(data[1]).not.toHaveProperty('start')
  })

  it('fails closed for non-finite changes, overflowing totals and duplicate identities', () => {
    for (const data of [
      [{ id: 'a', label: 'A', value: Number.NaN }],
      [
        { id: 'a', label: 'A', value: Number.MAX_VALUE },
        { id: 'b', label: 'B', value: Number.MAX_VALUE }
      ],
      [
        { id: 'a', label: 'A', value: 1 },
        { id: 'a', label: 'B', value: 2 }
      ]
    ]) {
      expect(createLumenWaterfallGeometry(data)).toMatchObject({ marks: [], valid: false })
    }
  })
})

describe('histogram geometry', () => {
  it.each([
    null,
    undefined,
    1,
    'bin',
    [],
    {},
    { start: '0', end: 10, count: 1 },
    { start: 0, end: null, count: 1 },
    { start: 0, end: 10, count: '1' },
    { start: 0, end: 10, count: 1, label: null }
  ])('rejects malformed decoded histogram bins before sorting: %j', bin => {
    const model = createLumenHistogramGeometry([{ start: 10, end: 20, count: 3 }, bin])
    expect(model).toMatchObject({ bins: [], marks: [], categoryTicks: [], valid: false, xDomain: { min: 0, max: 1 } })
  })

  it('keeps gaps and zero bins, and sorts without mutating the input', () => {
    const bins = [
      { start: 20, end: 30, count: 0 },
      { start: 0, end: 10, count: 4 }
    ]
    const model = createLumenHistogramGeometry(bins)
    expect(model.marks.map(mark => mark.start)).toEqual([0, 20])
    expect(model.marks[1]?.height).toBe(0)
    expect(bins[0]?.start).toBe(20)
    expect(model.valid).toBe(true)
  })

  it('requires density for unequal-width bins and preserves area proportional to frequency', () => {
    const bins = [
      { start: 0, end: 10, count: 20 },
      { start: 10, end: 30, count: 20 }
    ]
    expect(createLumenHistogramGeometry(bins).valid).toBe(false)
    const model = createLumenHistogramGeometry(bins, { frequency: 'density' })
    expect(model.marks.map(mark => mark.value)).toEqual([2, 1])
    expect(model.marks[1]?.width).toBeCloseTo(2 * ((model.marks[0]?.width ?? 0) + 1) - 1)
  })

  it('rejects overlapping, reversed, negative and non-finite bins', () => {
    for (const bins of [
      [
        { start: 0, end: 10, count: 1 },
        { start: 5, end: 15, count: 2 }
      ],
      [{ start: 10, end: 0, count: 1 }],
      [{ start: 0, end: 10, count: -1 }],
      [{ start: 0, end: Number.POSITIVE_INFINITY, count: 1 }]
    ])
      expect(createLumenHistogramGeometry(bins)).toMatchObject({ marks: [], valid: false })
  })
})

test('heatmaps keep missing cells distinct from zero and use the same first cell for each coordinate', () => {
  const model = createLumenHeatmapModel(
    [
      { x: 'A', y: 'Day', value: null },
      { x: 'B', y: 'Day', value: 0 },
      { x: 'B', y: 'Day', value: 100 },
      { x: 'C', y: 'Day', value: -2 }
    ],
    { colorScale: 'diverging' }
  )
  expect(model.cells.map(cell => cell.value)).toEqual([null, 0, -2])
  expect(model.xTicks.length).toBeGreaterThan(0)
  expect(model.yTicks[0]?.label).toBe('Day')
  expect(getLumenHeatmapColor(null, model.domain)).not.toBe(getLumenHeatmapColor(0, model.domain))
  expect(getLumenHeatmapColor(-2, model.domain, 'diverging')).toContain('diverging-negative')
})

test('diverging color domains and legends agree at their neutral midpoint', () => {
  const data = [
    { x: 'A', y: 'Day', value: -2 },
    { x: 'B', y: 'Day', value: 6 }
  ]
  const automatic = createLumenHeatmapModel(data, { colorScale: 'diverging' })
  expect(automatic.domain.min).toBe(-automatic.domain.max)
  expect(automatic.midpointPercent).toBe(50)
  const custom = createLumenHeatmapModel(data, { colorScale: 'diverging', domain: { min: -2, max: 6 } })
  expect(custom.midpointPercent).toBe(25)
  const invalid = createLumenHeatmapModel(data, { colorScale: 'diverging', domain: { min: 1, max: 5 } })
  expect(invalid.domain).toEqual(automatic.domain)
})

test('native and web heatmap weights preserve zero, signs, clamping, and extreme domains', () => {
  const domain = { min: -10, max: 20 }
  expect(getLumenHeatmapColorMix(null, domain)).toBeNull()
  expect(getLumenHeatmapColorMix(Number.NaN, domain)).toBeNull()
  expect(getLumenHeatmapColorMix(0, domain, 'diverging')).toEqual({
    base: 'divergingMid',
    overlay: 'divergingPositive',
    ratio: 0
  })
  expect(getLumenHeatmapColorMix(-5, domain, 'diverging')).toMatchObject({ overlay: 'divergingNegative', ratio: 0.5 })
  expect(getLumenHeatmapColorMix(10, domain, 'diverging')).toMatchObject({ overlay: 'divergingPositive', ratio: 0.5 })
  expect(getLumenHeatmapColorMix(30, domain, 'diverging')?.ratio).toBe(1)
  expect(getLumenHeatmapColorMix(-30, domain, 'diverging')?.ratio).toBe(1)
  expect(getLumenHeatmapColorMix(0, { min: -Number.MAX_VALUE, max: Number.MAX_VALUE })?.ratio).toBe(0.5)
  const extreme = createLumenHeatmapModel([{ x: 'X', y: 'Y', value: Number.MAX_VALUE }], { colorScale: 'diverging' })
  expect(extreme.midpointPercent).toBe(50)
})

test('line charts keep the first valid annotation for each ID across updates', () => {
  const series = [
    {
      id: 'a',
      label: 'A',
      data: [
        { x: 'A', y: 0 },
        { x: 'B', y: 10 }
      ]
    }
  ]
  const first = { id: 'target', label: 'First', value: 2 }
  const duplicate = { id: 'target', label: 'Duplicate', value: 8 }
  const other = { id: 'other', label: 'Other', value: 5 }
  for (const [annotations, labels] of [
    [
      [first, duplicate, other],
      ['First', 'Other']
    ],
    [
      [other, duplicate, first],
      ['Other', 'Duplicate']
    ],
    [[first], ['First']]
  ] as const) {
    const model = createLumenLineChartModel(series, { annotations })
    expect(model.annotationMarks.map(mark => mark.label)).toEqual(labels)
    expect(new Set(model.annotationMarks.map(mark => mark.id)).size).toBe(model.annotationMarks.length)
  }
})

test('heatmaps retain finite sibling cells when measurements are unavailable', () => {
  const data = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, null, 0, 2].map((value, x) => ({
    x,
    y: 'Row',
    value
  }))
  expect(normalizeLumenHeatmapData(data)).toEqual(data)
  for (const model of [createLumenHeatmapGeometry(data), createLumenHeatmapModel(data)]) {
    expect(model.cells.map(cell => cell.value)).toEqual([
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      null,
      0,
      2
    ])
    expect(model.domain).toEqual({ min: 0, max: 2 })
    expect(model.cells.map(cell => getLumenHeatmapColorMix(cell.value, model.domain))).toEqual([
      null,
      null,
      null,
      null,
      { base: 'sequentialLow', overlay: 'sequentialHigh', ratio: 0 },
      { base: 'sequentialLow', overlay: 'sequentialHigh', ratio: 1 }
    ])
  }
})

test.each([null, undefined, {}, 42, 'bins'])('interval charts reject non-array data %s', data => {
  const waterfall: unknown = Reflect.apply(createLumenWaterfallGeometry, undefined, [data])
  const histogram: unknown = Reflect.apply(createLumenHistogramGeometry, undefined, [data])

  expect(waterfall).toMatchObject({ valid: false, marks: [] })
  expect(histogram).toMatchObject({ valid: false, marks: [] })
})

describe('dashboard axis layout', () => {
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']

  const traffic = [
    {
      id: 'views',
      label: 'Page views',
      data: [120, 168, 154, 201, 238].map((y, index) => ({ x: weekdays[index] ?? '', y }))
    },
    {
      id: 'visits',
      label: 'Visits',
      data: [82, 104, 97, 128, 146].map((y, index) => ({ x: weekdays[index] ?? '', y }))
    }
  ]

  it('ends the line value axis on a tick above the data and labels it', () => {
    const model = createLumenLineChartModel(traffic)

    expect(model.domain).toEqual({ min: 50, max: 250 })
    expect(model.ticks).toEqual([50, 100, 150, 200, 250])
    expect(model.tickLabels).toEqual(['50', '100', '150', '200', '250'])
    expect(createLumenLineChartModel(traffic, { formatValue: value => `${value} views` }).tickLabels[0]).toBe(
      '50 views'
    )
  })

  it('keeps explicit and invalid requested line domains safe', () => {
    expect(createLumenLineChartModel(traffic, { domain: { min: 0 } }).domain).toEqual({ min: 0, max: 250 })
    expect(createLumenLineChartModel(traffic, { domain: { min: 0, max: 240 } }).domain).toEqual({ min: 0, max: 240 })
    expect(createLumenLineChartModel(traffic, { domain: { min: 300, max: 10 } }).domain).toEqual({ min: 50, max: 250 })
  })

  it('keeps end markers inside the plot and centres every category label on its point', () => {
    const model = createLumenLineChartModel(traffic)
    const plotRight = model.width - model.paddingRight

    expect(model.paddingTop).toBe(16)
    expect(model.inset).toBe(8)
    expect(model.positions[0]).toBe(model.paddingLeft + model.inset)
    expect(model.positions.at(-1)).toBe(plotRight - model.inset)
    expect(model.categoryTicks.map(tick => tick.label)).toEqual(weekdays)
    expect(model.categoryTicks.map(tick => tick.position)).toEqual(model.positions)
    expect(model.categoryTicks.every(tick => tick.textAnchor === 'middle')).toBe(true)

    for (const point of model.geometries.flatMap(geometry => geometry.points)) {
      // A 3-unit marker with a 2-unit stroke reaches 4 units from its centre.
      expect(point.xCoordinate - 4).toBeGreaterThanOrEqual(model.clip.x)
      expect(point.xCoordinate + 4).toBeLessThanOrEqual(model.clip.x + model.clip.width)
      expect(point.yCoordinate - 4).toBeGreaterThanOrEqual(model.clip.y)
      expect(point.yCoordinate + 4).toBeLessThanOrEqual(model.clip.y + model.clip.height)
    }
  })

  it('keeps markers that sit on the top gridline inside the clip', () => {
    const model = createLumenLineChartModel([
      { id: 'done', label: 'Done', data: [12, 18, 16].map((y, index) => ({ x: weekdays[index] ?? '', y })) }
    ])
    const top = model.geometries[0]?.points[1]

    expect(model.domain).toEqual({ min: 12, max: 18 })
    expect(top?.yCoordinate).toBe(model.paddingTop)
    expect((top?.yCoordinate ?? 0) - 4).toBeGreaterThanOrEqual(model.clip.y)
  })

  it('reserves less space above intervals and labels every waterfall step that fits', () => {
    const model = createLumenWaterfallGeometry([
      { id: 'opening', label: 'Opening', kind: 'total', value: 120 },
      { id: 'new-sales', label: 'New sales', value: 85 },
      { id: 'expansion', label: 'Expansion', value: 32 },
      { id: 'refunds', label: 'Refunds', value: -20 },
      { id: 'operating', label: 'Operating', value: -55 },
      { id: 'fees', label: 'Fees', value: -14 },
      { id: 'closing', label: 'Closing', kind: 'total', value: 148 }
    ])

    expect(model.top).toBe(16)
    expect(model.domain).toEqual({ min: 0, max: 250 })
    expect(model.ticks.at(-1)).toBe(250)
    expect(model.categoryTicks).toHaveLength(7)
    expect(model.categoryTicks.map(tick => tick.position)).toEqual(model.marks.map(mark => mark.x + mark.width / 2))
  })

  it('labels every histogram boundary with grouped numbers', () => {
    const bins = [18, 96, 218, 302, 244, 146, 82, 42, 21, 11].map((count, index) => ({
      start: index * 100,
      end: (index + 1) * 100,
      count
    }))
    const model = createLumenHistogramGeometry(bins)

    expect(model.domain).toEqual({ min: 0, max: 400 })
    expect(model.categoryTicks.map(tick => tick.label)).toEqual([
      '0',
      '100',
      '200',
      '300',
      '400',
      '500',
      '600',
      '700',
      '800',
      '900',
      '1,000'
    ])
    expect(model.formatBoundary(1_000)).toBe('1,000')
    expect(createLumenHistogramGeometry(bins, { formatBoundary: value => `${value} ms` }).formatBoundary(1_000)).toBe(
      '1000 ms'
    )
  })

  it('formats large interval ticks compactly unless a formatter is supplied', () => {
    const data = [{ id: 'revenue', label: 'Revenue', value: 18_420 }]

    expect(createLumenWaterfallGeometry(data).tickLabels).toEqual(['0', '5K', '10K', '15K', '20K'])
    expect(createLumenWaterfallGeometry(data, { formatValue: value => `$${value}` }).tickLabels.at(-1)).toBe('$20000')
    expect(createLumenWaterfallGeometry(data, { locale: 'fr-FR' }).tickLabels.at(-1)).toMatch(/^20\s?k$/u)
  })
})
