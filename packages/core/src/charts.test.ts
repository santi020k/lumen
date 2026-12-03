import { describe, expect, test as it, test } from 'vitest'

import chartConformance from '../../../charts/lumen.chart-conformance.json' with { type: 'json' }

import { countLumenCharacters } from './character-count.js'

import {
  alignLumenChartSeries,
  appendLumenChartDatum,
  createLumenBarGeometry,
  createLumenChartTickFormatter,
  createLumenHeatmapGeometry,
  createLumenLineGeometry,
  createLumenPieGeometry,
  createLumenRangeGeometry,
  createLumenScatterGeometry,
  createLumenScatterReferences,
  downsampleLumenChartData,
  formatLumenChartSummary,
  formatLumenChartTicks,
  getLumenChartAxisDomain,
  getLumenChartAxisPadding,
  getLumenChartCategories,
  getLumenChartCategoryLabel,
  getLumenChartCategoryTicks,
  getLumenChartDomain,
  getLumenChartNiceDomain,
  getLumenChartTicks,
  hasLumenChartData,
  hasLumenPieData,
  normalizeLumenHeatmapData,
  resolveLumenChartAxisDomain,
  resolveLumenChartTone,
  scaleLumenChartValue,
  validateLumenChartSeries
} from './charts.js'

// Mirrors the engine's 11px label estimate: narrow glyphs 4, wide glyphs 10, everything else 7.
const estimateWidth = (label: string): number => {
  let width = 0

  for (const character of label) {
    if (" .,:;!|'ijlI".includes(character)) width += 4
    else if ('MW@%&#'.includes(character)) width += 10
    else width += 7
  }

  return Math.max(countLumenCharacters(label) * 7, width)
}

describe('Lumen chart helpers', () => {
  it('matches the shared cross-platform conformance fixtures', () => {
    const categorical = createLumenLineGeometry(chartConformance.line.categorical.data)
    const linear = createLumenLineGeometry(chartConformance.line.linear.data, {
      height: 100,
      padding: 0,
      width: 100,
      xScale: 'linear'
    })
    const stacked = createLumenBarGeometry(chartConformance.stackedBar.series, {
      layout: 'stacked'
    })
    const heatmap = createLumenHeatmapGeometry(chartConformance.heatmap.data)

    expect(categorical.domain).toEqual(chartConformance.line.categorical.expected.domain)
    expect(categorical.points).toHaveLength(chartConformance.line.categorical.expected.pointCount)
    expect(categorical.areaPaths).toHaveLength(chartConformance.line.categorical.expected.segmentCount)
    expect(linear.xDomain).toEqual(chartConformance.line.linear.expected.xDomain)
    expect(linear.points.map(point => point.xCoordinate)).toEqual(chartConformance.line.linear.expected.xCoordinates)
    expect(stacked.domain).toEqual(chartConformance.stackedBar.expected.domain)
    expect(stacked.marks).toHaveLength(chartConformance.stackedBar.expected.markCount)
    expect(heatmap.cells).toHaveLength(chartConformance.heatmap.expected.cellCount)
    expect(heatmap.xCategories).toHaveLength(chartConformance.heatmap.expected.xCategoryCount)
    expect(heatmap.yCategories).toHaveLength(chartConformance.heatmap.expected.yCategoryCount)
  })

  it('detects usable chart data across empty and missing-value series', () => {
    expect(hasLumenChartData([])).toBe(false)
    expect(
      hasLumenChartData([
        {
          data: [],
          id: 'empty',
          label: 'Empty'
        }
      ])
    ).toBe(false)
    expect(
      hasLumenChartData([
        {
          data: [{ x: 'Mon', y: null }],
          id: 'missing',
          label: 'Missing'
        }
      ])
    ).toBe(false)
    expect(
      hasLumenChartData([
        {
          data: [{ x: 'Mon', y: 0 }],
          id: 'available',
          label: 'Available'
        }
      ])
    ).toBe(true)
  })

  it('creates safe domains for empty, flat, positive, and mixed values', () => {
    expect(getLumenChartDomain([])).toEqual({ max: 1, min: 0 })
    expect(getLumenChartDomain([5])).toEqual({ max: 5, min: 0 })
    expect(getLumenChartDomain([5], false)).toEqual({ max: 5.5, min: 4.5 })
    expect(getLumenChartDomain([-4, 8])).toEqual({ max: 8, min: -4 })
  })

  it('scales values and creates deterministic ticks', () => {
    const domain = { max: 10, min: 0 }

    expect(scaleLumenChartValue(5, domain, 0, 100)).toBe(50)
    expect(getLumenChartTicks(domain, 3)).toEqual([0, 5, 10])
    expect(getLumenChartTicks({ max: 100, min: 0 }, 101)).toHaveLength(101)
  })

  it('bounds tick generation to finite, strictly monotonic, distinct values', () => {
    expect(getLumenChartTicks({ max: 1e16 + 2, min: 1e16 })).toEqual([1e16, 1e16 + 2])
    expect(getLumenChartTicks({ max: 2.0000000000000004, min: 2 })).toEqual([2, 2.0000000000000004])
    expect(getLumenChartTicks({ max: Number.MIN_VALUE * 2, min: 0 })).toEqual([0, Number.MIN_VALUE * 2])
    expect(getLumenChartTicks({ max: 10, min: 0 }, Number.NaN)).toEqual([0, 2, 4, 6, 8, 10])
    expect(getLumenChartTicks({ max: 10, min: 0 }, Number.POSITIVE_INFINITY)).toEqual([0, 2, 4, 6, 8, 10])

    const cappedTicks = getLumenChartTicks({ max: 10, min: 0 }, 1_000_000_000)

    expect(cappedTicks.length).toBeGreaterThanOrEqual(2)
    expect(cappedTicks.length).toBeLessThanOrEqual(4_096 * 2)
    expect(
      cappedTicks.every((tick, index) => Number.isFinite(tick) && (index === 0 || tick > (cappedTicks[index - 1] ?? 0)))
    ).toBe(true)

    const timestampTicks = getLumenChartTicks(
      {
        max: 1_794_835_801_020,
        min: 1_794_835_801_010
      },
      5
    )

    expect(timestampTicks).toEqual([
      1_794_835_801_010, 1_794_835_801_012, 1_794_835_801_014, 1_794_835_801_016, 1_794_835_801_018, 1_794_835_801_020
    ])

    const extremeTicks = getLumenChartTicks({ max: 1.79e308, min: 1.5e308 }, 5)

    expect(extremeTicks.every(Number.isFinite)).toBe(true)
    expect(new Set(extremeTicks).size).toBe(extremeTicks.length)
  })

  it.each(chartConformance.tickBounds)(
    'keeps shared $name ticks inside exact bounds',
    ({ domain, count, expected }) => {
      const ticks = getLumenChartTicks(domain, count)

      expect(ticks).toEqual(expected)
      expect(resolveLumenChartAxisDomain([domain.min, domain.max], domain, false, count)).toEqual(domain)
      expect(ticks.length).toBeGreaterThanOrEqual(2)
      expect(ticks.slice(1).every((tick, index) => tick > (ticks[index] ?? tick))).toBe(true)

      for (const tick of ticks) {
        expect(Number.isFinite(tick)).toBe(true)
        expect(tick).toBeGreaterThanOrEqual(domain.min)
        expect(tick).toBeLessThanOrEqual(domain.max)
        expect(scaleLumenChartValue(tick, domain, 0, 1)).toBeGreaterThanOrEqual(0)
        expect(scaleLumenChartValue(tick, domain, 0, 1)).toBeLessThanOrEqual(1)
      }
    }
  )

  it('contains ticks across signed, narrow domains at the limits of numeric precision', () => {
    for (const magnitude of [1e-300, 1e-100, 1, 1e10, 1e14, 1e15, 1e16, 1e100, 1e300]) {
      for (const sign of [-1, 1]) {
        for (const width of [1, 3, 17, 100]) {
          const min = sign * magnitude
          const max = min + magnitude * Number.EPSILON * width
          const domain = { min, max }

          for (const count of [2, 5, 17]) {
            const ticks = getLumenChartTicks(domain, count)

            expect(ticks.length).toBeGreaterThanOrEqual(2)
            expect(ticks.every(tick => Number.isFinite(tick) && tick >= min && tick <= max)).toBe(true)
            expect(ticks.every((tick, index) => index === 0 || tick > (ticks[index - 1] ?? min))).toBe(true)
          }
        }
      }
    }
  })

  it('scales finite domains that span opposite numeric extremes', () => {
    const domain = { min: -Number.MAX_VALUE, max: Number.MAX_VALUE }
    expect(scaleLumenChartValue(0, domain, 0, 100)).toBe(50)
    expect(scaleLumenChartValue(domain.min, domain, 0, 100)).toBe(0)
    expect(scaleLumenChartValue(domain.max, domain, 0, 100)).toBe(100)
    expect(scaleLumenChartValue(1, { min: Number.NaN, max: 10 }, 4, 100)).toBe(4)
    const largestDomain = getLumenChartDomain([Number.MAX_VALUE], false)
    expect(largestDomain.max).toBe(Number.MAX_VALUE)
    expect(largestDomain.min).toBeGreaterThan(0)
    expect(largestDomain.min).toBeLessThan(largestDomain.max)
    expect(getLumenChartDomain([Number.MIN_VALUE], false)).toEqual({ min: 0, max: Number.MIN_VALUE * 2 })
  })

  it('reserves enough axis padding for long formatted values', () => {
    expect(getLumenChartAxisPadding(['$ 0', '$ 3.000.000'])).toBe(93)
    expect(getLumenChartAxisPadding(['0'], 60)).toBe(60)
    expect(getLumenChartAxisPadding(['x'.repeat(100)])).toBe(240)
  })

  it('reserves wider axis padding for wide glyphs', () => {
    expect(getLumenChartAxisPadding(['WWWW'], 0)).toBe(56)
    expect(getLumenChartAxisPadding(['iiii'], 0)).toBe(44)
    expect(getLumenChartAxisPadding(['界界界'], 0)).toBe(49)
  })

  it('builds line and area geometry while preserving missing-value gaps', () => {
    const geometry = createLumenLineGeometry(
      [
        { x: 'Mon', y: 4 },
        { x: 'Tue', y: null },
        { x: 'Wed', y: 8 },
        { x: 'Thu', y: 6 }
      ],
      { height: 100, padding: 0, width: 100 }
    )

    expect(geometry.path).toContain('M 0.000')
    expect(geometry.path).toContain('M 66.667')
    expect(geometry.areaPaths).toHaveLength(2)
    expect(geometry.points).toHaveLength(3)
  })

  it('places a singleton label at the same coordinate as its mark', () => {
    const geometry = createLumenLineGeometry([{ x: 'Only day', y: 4 }], { padding: 44, width: 640 })
    const ticks = getLumenChartCategoryTicks(['Only day'], { end: 596, start: 44 })

    expect(ticks).toEqual([
      { index: 0, label: 'Only day', position: geometry.points[0]?.xCoordinate, textAnchor: 'middle' }
    ])
  })

  it('keeps dense endpoint labels apart without removing source points', () => {
    const labels = Array.from({ length: 30 }, (_, index) => `Sep ${index + 1}`)
    const ticks = getLumenChartCategoryTicks(labels, { end: 596, start: 44 })

    expect(ticks[0]).toMatchObject({ index: 0, textAnchor: 'middle' })
    expect(ticks.at(-1)).toMatchObject({ index: 29, textAnchor: 'middle' })
    expect(ticks.some(tick => tick.index === 28)).toBe(false)
    expect(ticks.length).toBeLessThan(labels.length)

    for (const [index, tick] of ticks.entries()) {
      const previous = ticks[index - 1]

      if (!previous) continue

      const previousEnd = previous.position + estimateWidth(previous.label) / 2
      const currentStart = tick.position - estimateWidth(tick.label) / 2

      expect(currentStart - previousEnd).toBeGreaterThanOrEqual(8)
    }
  })

  it('selects compact bar labels using their rendered font size without dropping observations', () => {
    const labels = Array.from({ length: 7 }, (_, index) => `Week ${index + 1}`)
    const series = [{ id: 'sales', label: 'Sales', data: labels.map((x, index) => ({ x, y: index + 1 })) }]
    const geometry = createLumenBarGeometry(series, { height: 240, width: 480 })
    const options = {
      end: geometry.width - geometry.margin.right,
      positions: geometry.categories.map(category => category.x),
      start: geometry.margin.left
    }
    const regular = getLumenChartCategoryTicks(labels, options)
    const compact = getLumenChartCategoryTicks(labels, { ...options, fontSize: 18 })

    expect(regular).toHaveLength(7)
    expect(compact.length).toBeLessThan(regular.length)
    expect(compact[0]?.index).toBe(0)
    expect(compact.at(-1)?.index).toBe(6)
    expect(geometry.marks).toHaveLength(7)
    expect(geometry.categories).toHaveLength(7)

    for (const [index, tick] of compact.entries()) {
      const previous = compact[index - 1]

      if (!previous) continue

      const previousEnd = previous.position + (estimateWidth(previous.label) * 18) / 11 / 2
      const nextStart = tick.position - (estimateWidth(tick.label) * 18) / 11 / 2

      expect(nextStart - previousEnd).toBeGreaterThanOrEqual(8)
    }
  })

  // cspell:words Montag Dienstag Mittwoch
  it('bounds long localized compact labels and normalizes invalid font sizes', () => {
    const labels = ['Montag, 21. September', 'Dienstag, 22. September', 'Mittwoch, 23. September']
    const options = { end: 430, start: 70 }
    const compact = getLumenChartCategoryTicks(labels, { ...options, bounds: { end: 500, start: 0 }, fontSize: 18 })

    expect(compact.length).toBeGreaterThanOrEqual(2)
    expect(compact.every(tick => tick.label.endsWith('…'))).toBe(true)
    expect(labels[0]).toBe('Montag, 21. September')

    for (const tick of compact) {
      const half = (estimateWidth(tick.label) * 18) / 11 / 2

      expect(tick.position - half).toBeGreaterThanOrEqual(0)
      expect(tick.position + half).toBeLessThanOrEqual(500)
    }

    for (const fontSize of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(getLumenChartCategoryTicks(labels, { ...options, fontSize })).toEqual(
        getLumenChartCategoryTicks(labels, options)
      )
    }
  })

  it('bounds verbose category labels and rejects invalid plot bounds', () => {
    const ticks = getLumenChartCategoryTicks(['W'.repeat(500), 'W'.repeat(500)], { end: 300, start: 0 })

    expect(ticks).toHaveLength(2)
    expect(ticks.every(tick => tick.label.endsWith('…') && tick.label.length < 20)).toBe(true)
    expect(getLumenChartCategoryTicks([], { end: 300, start: 0 })).toEqual([])
    expect(getLumenChartCategoryTicks(['A'], { end: 0, start: 100 })).toEqual([])
  })

  it('fits labels to bar centers and normalizes invalid custom positions', () => {
    const labels = ['W'.repeat(500), 'W'.repeat(500)]
    const ticks = getLumenChartCategoryTicks(labels, { end: 600, positions: [180, 460], start: 40 })

    expect(ticks.map(tick => tick.position)).toEqual([180, 460])
    expect(ticks.every(tick => tick.label.length < 15)).toBe(true)
    expect(getLumenChartCategoryTicks(['A', 'B'], { end: 600, positions: [Number.NaN, 460], start: 40 })).toEqual(
      getLumenChartCategoryTicks(['A', 'B'], { end: 600, start: 40 })
    )
  })

  it('separates concise labels from full category descriptions', () => {
    const series = [{ data: [{ x: '2026-09-01', xLabel: 'Sep 1', y: 4 }], id: 'daily', label: 'Daily' }]
    const formatCategory = () => 'September 1, 2026'

    expect(getLumenChartCategoryLabel(series, '2026-09-01', formatCategory)).toBe('Sep 1')
    expect(getLumenChartCategoryLabel(series, '2026-09-01', formatCategory, 'detail')).toBe('September 1, 2026')
    expect(getLumenChartCategoryLabel(series, '2026-09-01', undefined, 'detail')).toBe('Sep 1')
  })

  it('diagnoses duplicate categories and consistently retains the last observation', () => {
    const item = {
      data: [
        { x: 'A', y: 100 },
        { x: 'A', y: 160 },
        { x: 'B', y: 220 }
      ],
      id: 'daily',
      label: 'Daily'
    }
    const series = [item]
    const categories = getLumenChartCategories(series)

    expect(validateLumenChartSeries(series)).toEqual([
      {
        code: 'duplicate-category',
        message: 'Category x values must be unique within a series. Use xLabel for repeated display labels.',
        path: 'series[0].data[1].x'
      }
    ])
    expect(alignLumenChartSeries(item, categories).data.map(datum => datum.y)).toEqual([160, 220])
    expect(createLumenBarGeometry(series).marks.map(mark => mark.value)).toEqual([160, 220])
  })

  it('preserves distinct stable keys with repeated display labels and repeated continuous coordinates', () => {
    const series = [
      {
        data: [
          { x: 1, xLabel: 'Sep 1', y: 4 },
          { x: '1', xLabel: 'Sep 1', y: 8 }
        ],
        id: 'daily',
        label: 'Daily'
      }
    ]

    expect(validateLumenChartSeries(series)).toEqual([])
    expect(createLumenBarGeometry(series).categories.map(category => category.label)).toEqual(['Sep 1', 'Sep 1'])
    expect(
      validateLumenChartSeries(
        [
          {
            data: [
              { x: 1, y: 4 },
              { x: 1, y: 8 }
            ],
            id: 'continuous',
            label: 'Continuous'
          }
        ],
        'linear'
      )
    ).toEqual([])
  })

  it('shares bounded bar margins with formatted numeric axes and category labels', () => {
    const series = [
      {
        data: [
          { x: 'A', y: -3_000_000 },
          { x: 'B', y: 4_000_000 }
        ],
        id: 'money',
        label: 'Money'
      }
    ]
    const vertical = createLumenBarGeometry(series, { formatValue: value => `$ ${value.toLocaleString('en')}` })
    const horizontal = createLumenBarGeometry(series, {
      formatCategory: () => 'W'.repeat(100),
      orientation: 'horizontal'
    })

    expect(vertical.margin.left).toBeGreaterThan(52)
    expect(vertical.marks.every(mark => mark.x >= vertical.margin.left && Number.isFinite(mark.height))).toBe(true)
    expect(horizontal.margin.left).toBe(240)
    expect(horizontal.marks.every(mark => mark.x >= horizontal.margin.left && Number.isFinite(mark.width))).toBe(true)
    expect(horizontal.categories[0]?.label).toBe('W'.repeat(100))
  })

  it('centers a single line-chart point', () => {
    const geometry = createLumenLineGeometry([{ x: 'Only', y: 4 }], { height: 100, padding: 10, width: 100 })

    expect(geometry.points[0]?.xCoordinate).toBe(50)
  })

  it('supports an expanded left axis without changing vertical padding', () => {
    const geometry = createLumenLineGeometry(
      [
        { x: 'First', y: 0 },
        { x: 'Last', y: 10 }
      ],
      { height: 100, padding: 10, paddingLeft: 30, width: 100 }
    )

    expect(geometry.points.map(point => point.xCoordinate)).toEqual([30, 90])
    expect(geometry.points.map(point => point.yCoordinate)).toEqual([90, 10])
  })

  it.each([[0, 5, 10], [-10, -5, 0], [-5, 0, 5], [7]].map(values => ({ values })))(
    'shares vertical bar and line geometry for equal values $values',
    ({ values }) => {
      const data = values.map((y, x) => ({ x, y }))
      const bars = createLumenBarGeometry([{ data, id: 'bars', label: 'Bars' }], { height: 320 })
      const line = createLumenLineGeometry(data, {
        domain: bars.domain,
        height: bars.height,
        paddingBottom: bars.margin.bottom,
        paddingTop: bars.margin.top
      })
      const barEndpoints = bars.marks.map(mark => mark.y + (mark.value < 0 ? mark.height : 0))

      expect(line.points.map(point => point.yCoordinate)).toEqual(barEndpoints)
      expect(line.areaPaths[0]).toContain(
        scaleLumenChartValue(0, bars.domain, bars.height - bars.margin.bottom, bars.margin.top).toFixed(3)
      )
    }
  )

  it('aligns differently shaped series to their shared category domain', () => {
    const first = {
      data: [{ x: 'Mon', y: 4 }],
      id: 'first',
      label: 'First'
    }
    const second = {
      data: [{ x: 'Tue', y: 8 }],
      id: 'second',
      label: 'Second'
    }
    const categories = getLumenChartCategories([first, second])

    expect(categories).toEqual(['Mon', 'Tue'])
    expect(alignLumenChartSeries(first, categories).data).toEqual([
      { x: 'Mon', y: 4 },
      { x: 'Tue', y: null }
    ])
  })

  it('cycles categorical tones without using status semantics by default', () => {
    expect(resolveLumenChartTone(undefined, 0)).toBe('series-1')
    expect(resolveLumenChartTone(undefined, 8)).toBe('series-1')
    expect(resolveLumenChartTone('danger', 0)).toBe('danger')
  })

  it('builds pie and donut slices from positive finite values', () => {
    const data = [
      { label: 'Core', tone: 'brand' as const, x: 'core', y: 60 },
      { label: 'Astro', x: 'astro', y: 30 },
      { label: 'Ignored', x: 'ignored', y: -10 },
      { label: 'Missing', x: 'missing', y: null }
    ]
    const donut = createLumenPieGeometry(data)
    const pie = createLumenPieGeometry(data, { variant: 'pie' })

    expect(hasLumenPieData(data)).toBe(true)
    expect(donut.total).toBe(90)
    expect(donut.slices).toHaveLength(2)
    expect(donut.slices[0]).toMatchObject({
      label: 'Core',
      percentage: 2 / 3,
      tone: 'brand',
      value: 60
    })
    expect(donut.innerRadius).toBeGreaterThan(0)
    expect(pie.innerRadius).toBe(0)
    expect(pie.slices[0]?.path).toContain('M 160.000 160.000')
  })

  it('creates a valid full-circle path for one pie slice', () => {
    const geometry = createLumenPieGeometry([{ x: 'All', y: 100 }])

    expect(geometry.slices[0]?.path.match(/ A /g)).toHaveLength(4)
    expect(hasLumenPieData([{ x: 'Zero', y: 0 }])).toBe(false)
  })

  it('lays out grouped and stacked bars in both orientations', () => {
    const series = [
      {
        data: [
          { x: 'Alpha', y: 10 },
          { x: 'Beta', y: 20 }
        ],
        id: 'views',
        label: 'Views'
      },
      {
        data: [
          { x: 'Alpha', y: 5 },
          { x: 'Beta', y: 8 }
        ],
        id: 'visits',
        label: 'Visits'
      }
    ] as const
    const grouped = createLumenBarGeometry(series)
    const stacked = createLumenBarGeometry(series, {
      layout: 'stacked',
      orientation: 'horizontal'
    })

    expect(grouped.categories).toHaveLength(2)
    expect(grouped.marks).toHaveLength(4)
    expect(grouped.marks[0]?.height).toBeGreaterThan(0)
    // The stacked total of 28 rounds up to the next nice tick.
    expect(stacked.domain).toEqual({ max: 30, min: 0 })
    expect(stacked.ticks).toEqual([0, 10, 20, 30])
    expect(stacked.marks[0]?.width).toBeGreaterThan(0)
    expect(stacked.marks[1]?.x).toBeGreaterThan(stacked.marks[0]?.x ?? 0)
  })

  it('omits unavailable values from bar geometry', () => {
    const geometry = createLumenBarGeometry([
      {
        data: [
          { x: 'Finite', y: 8 },
          { x: 'Missing', y: null },
          { x: 'NaN', y: Number.NaN },
          { x: 'Infinite', y: Number.POSITIVE_INFINITY }
        ],
        id: 'values',
        label: 'Values'
      }
    ])

    expect(geometry.marks.map(mark => mark.category)).toEqual(['Finite'])
  })

  it('uses numeric and temporal x values instead of index spacing', () => {
    const linear = createLumenLineGeometry(
      [
        { x: 0, y: 2 },
        { x: 10, y: 4 },
        { x: 100, y: 8 }
      ],
      { height: 100, padding: 0, width: 100, xScale: 'linear' }
    )
    const temporal = createLumenLineGeometry(
      [
        { x: '2026-01-01T00:00:00Z', y: 1 },
        { x: '2026-01-03T00:00:00Z', y: 2 }
      ],
      { height: 100, padding: 0, width: 100, xScale: 'time' }
    )

    expect(linear.points.map(point => point.xCoordinate)).toEqual([0, 10, 100])
    expect(linear.xDomain).toEqual({ max: 100, min: 0 })
    expect(temporal.points.map(point => point.xCoordinate)).toEqual([0, 100])
  })

  it('excludes invalid x values from continuous line domains', () => {
    const linear = createLumenLineGeometry(
      [
        { x: 0, y: 1 },
        { x: 1, y: 2 },
        { x: 'invalid', y: 1000 }
      ],
      { includeZero: false, xScale: 'linear' }
    )
    const temporal = createLumenLineGeometry(
      [
        { x: '2026-01-01T00:00:00Z', y: 3 },
        { x: '2026-01-02T00:00:00Z', y: 4 },
        { x: 'not-a-date', y: -1000 }
      ],
      { includeZero: false, xScale: 'time' }
    )

    expect(linear.domain).toEqual({ max: 2, min: 1 })
    expect(linear.points.map(point => point.y)).toEqual([1, 2])
    expect(temporal.domain).toEqual({ max: 4, min: 3 })
    expect(temporal.points.map(point => point.y)).toEqual([3, 4])
  })

  it('rejects blank linear coordinates while preserving numeric strings and zero', () => {
    const geometry = createLumenLineGeometry(
      [
        { x: '', y: 1000 },
        { x: ' \t\n', y: -1000 },
        { x: ' 0 ', y: 2 },
        { x: '1', y: 3 }
      ],
      { includeZero: false, xScale: 'linear' }
    )

    expect(geometry.points.map(point => point.y)).toEqual([2, 3])
    expect(geometry.domain).toEqual({ max: 3, min: 2 })
    expect(geometry.xDomain).toEqual({ max: 1, min: 0 })
  })

  it('validates identifiers, values, sizes, and ordered continuous axes', () => {
    const issues = validateLumenChartSeries(
      [
        {
          data: [
            { id: 'point', size: -1, x: 2, y: Number.NaN },
            { id: 'point', x: 1, y: 4 }
          ],
          id: 'series',
          label: 'First'
        },
        { data: [], id: 'series', label: 'Second' }
      ],
      'linear'
    )

    expect(issues.map(issue => issue.code)).toEqual([
      'invalid-y',
      'invalid-size',
      'duplicate-datum-id',
      'unsorted-x',
      'duplicate-series-id'
    ])
  })

  it('summarizes available and missing values without subjective language', () => {
    const series = [
      {
        data: [
          { x: 'A', y: 2 },
          { x: 'B', y: null },
          { x: 'C', y: 8 }
        ],
        id: 'views',
        label: 'Views'
      }
    ]

    expect(formatLumenChartSummary(series)).toBe('1 series, 2 points. Values range from 2 to 8. 1 missing value.')
    expect(
      formatLumenChartSummary(series, String, {
        formatSummary: summary => `${summary.availablePointCount} puntos disponibles.`
      })
    ).toBe('2 puntos disponibles.')
  })

  it('reduces large datasets while preserving endpoints and missing gaps', () => {
    const data = Array.from({ length: 100 }, (_, index) => ({
      x: index,
      y: index === 50 ? null : Math.sin(index)
    }))
    const sampled = downsampleLumenChartData(data, 12)

    expect(sampled).toHaveLength(12)
    expect(sampled[0]).toEqual(data[0])
    expect(sampled.at(-1)).toEqual(data.at(-1))
    expect(sampled.some(datum => datum.y === null)).toBe(true)
  })

  it('keeps a bounded real-time series window', () => {
    const next = appendLumenChartDatum(
      {
        data: [
          { x: 1, y: 1 },
          { x: 2, y: 2 }
        ],
        id: 'live',
        label: 'Live'
      },
      { x: 3, y: 3 },
      2
    )

    expect(next.data).toEqual([
      { x: 2, y: 2 },
      { x: 3, y: 3 }
    ])
  })

  it('builds scatter, bubble, heatmap, and range geometry', () => {
    const scatter = createLumenScatterGeometry(
      [
        {
          data: [
            { size: 1, x: 0, y: 2 },
            { size: 9, x: 10, y: 8 }
          ],
          id: 'points',
          label: 'Points'
        }
      ],
      { height: 100, padding: 0, width: 100 }
    )
    const heatmap = createLumenHeatmapGeometry(
      [
        { value: 1, x: 'Mon', y: 'AM' },
        { value: 3, x: 'Tue', y: 'PM' }
      ],
      100,
      100
    )
    const range = createLumenRangeGeometry(
      [
        { high: 8, low: 2, x: 'Mon' },
        { high: 10, low: 4, x: 'Tue' }
      ],
      { height: 100, padding: 0, width: 100 }
    )

    expect(scatter.points).toHaveLength(2)
    expect(scatter.points[1]?.radius).toBeGreaterThan(scatter.points[0]?.radius ?? 0)
    expect(heatmap.cells).toHaveLength(2)
    expect(heatmap.xCategories).toEqual(['Mon', 'Tue'])
    expect(range.areaPath).toContain('Z')
    expect(range.points).toHaveLength(2)
  })

  it('derives scatter domains only from points that can be drawn', () => {
    const scatter = createLumenScatterGeometry(
      [
        {
          data: [
            { x: 0, y: 1 },
            { x: 'invalid', y: 1000 }
          ],
          id: 'points',
          label: 'Points'
        }
      ],
      { height: 100, padding: 0, width: 100 }
    )

    expect(scatter.points).toHaveLength(1)
    expect(scatter.domain).toEqual({ max: 1.1, min: 0.9 })
    expect(scatter.points[0]?.yCoordinate).toBeCloseTo(50)
  })

  it('excludes negative bubble sizes from radius scaling', () => {
    const scatter = createLumenScatterGeometry(
      [
        {
          data: [
            { id: 'invalid', size: -1_000, x: 0, y: 1 },
            { id: 'small', size: 1, x: 1, y: 2 },
            { id: 'large', size: 2, x: 2, y: 3 }
          ],
          id: 'points',
          label: 'Points'
        }
      ],
      { maximumRadius: 18, minimumRadius: 4 }
    )

    expect(scatter.points.find(point => point.id === 'invalid')?.radius).toBe(4)
    expect(scatter.points.find(point => point.id === 'small')?.radius).toBe(4)
    expect(scatter.points.find(point => point.id === 'large')?.radius).toBe(18)
  })

  it('splits range bands around missing intervals', () => {
    const range = createLumenRangeGeometry(
      [
        { high: 8, low: 2, x: 'Mon' },
        { high: null, low: null, x: 'Tue' },
        { high: 10, low: 4, x: 'Wed' }
      ],
      { height: 100, padding: 0, width: 100 }
    )

    expect(range.areaPath.match(/M /g)).toHaveLength(2)
    expect(range.areaPath.match(/Z/g)).toHaveLength(2)
    expect(range.points).toHaveLength(2)
  })

  it('derives range domains only from complete intervals', () => {
    const range = createLumenRangeGeometry(
      [
        { high: 2, low: 1, x: 'Available' },
        { high: 1000, low: null, x: 'Unavailable' }
      ],
      { height: 100, padding: 0, width: 100 }
    )

    expect(range.domain).toEqual({ max: 2, min: 1 })
    expect(range.points).toHaveLength(1)
    expect(range.points[0]?.highCoordinate).toBe(0)
    expect(range.points[0]?.lowCoordinate).toBe(100)
  })
})

test.each([null, undefined, {}, 'invalid', 42])('rejects malformed heatmap collections: %s', data => {
  expect(Reflect.apply(normalizeLumenHeatmapData, undefined, [data])).toEqual([])
  expect(Reflect.apply(createLumenHeatmapGeometry, undefined, [data])).toMatchObject({ cells: [] })
})

// A step derived by subtracting two ticks carries rounding error, so compare relative to it.
const isWholeStep = (value: number, step: number): boolean => Math.abs(value / step - Math.round(value / step)) < 1e-6

const tickStep = (ticks: readonly number[]): number => (ticks[1] ?? 0) - (ticks[0] ?? 0)

describe('nice value axes', () => {
  it.each([
    // Audited docs examples: the data maximum must never rise past the last labelled gridline.
    {
      name: 'line chart',
      values: [82, 104, 97, 128, 146, 120, 168, 154, 201, 238],
      includeZero: false,
      expected: { min: 50, max: 250 }
    },
    { name: 'waterfall', values: [0, 120, 205, 237, 217, 162, 148], includeZero: true, expected: { min: 0, max: 250 } },
    { name: 'range chart', values: [12, 13, 14, 24, 27, 31], includeZero: false, expected: { min: 10, max: 35 } },
    { name: 'combo chart', values: [128, 146, 274, 250], includeZero: true, expected: { min: 0, max: 300 } },
    { name: 'bar chart', values: [18_420, 9_870, 6_320, 4_210], includeZero: true, expected: { min: 0, max: 20_000 } },
    { name: 'histogram', values: [18, 96, 218, 302, 11], includeZero: true, expected: { min: 0, max: 400 } },
    { name: 'negative values', values: [-40, 120], includeZero: true, expected: { min: -50, max: 150 } },
    { name: 'all negative', values: [-238, -82], includeZero: false, expected: { min: -250, max: -50 } },
    { name: 'flat week', values: [12, 18, 16], includeZero: false, expected: { min: 12, max: 18 } }
  ])('rounds the $name domain out to ticks', ({ expected, includeZero, values }) => {
    const domain = getLumenChartAxisDomain(values, includeZero)
    const ticks = getLumenChartTicks(domain)

    expect(domain).toEqual(expected)
    expect(ticks[0]).toBe(domain.min)
    expect(ticks.at(-1)).toBe(domain.max)
    expect(ticks.length).toBeGreaterThanOrEqual(4)
    expect(ticks.length).toBeLessThanOrEqual(6)
  })

  it('prefers 1, 2, 2.5 and 5 steps and avoids fractional 2.5 steps when a whole step fits', () => {
    expect(getLumenChartTicks(getLumenChartAxisDomain([0, 95]))).toEqual([0, 25, 50, 75, 100])
    expect(getLumenChartTicks(getLumenChartAxisDomain([12, 18], false))).toEqual([12, 14, 16, 18])
    expect(getLumenChartTicks(getLumenChartAxisDomain([0, 0.93]))).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1])
    expect(getLumenChartTicks(getLumenChartAxisDomain([0.1, 0.3], false))).toEqual([0.1, 0.15, 0.2, 0.25, 0.3])
  })

  it('keeps generated domains and ticks consistent for many random extents', () => {
    let seed = 7

    const random = () => {
      seed = (seed * 16_807) % 2_147_483_647

      return seed / 2_147_483_647
    }

    for (let index = 0; index < 2_000; index += 1) {
      const scale = 10 ** Math.floor(random() * 16 - 8)
      const first = (random() - 0.3) * 1_000 * scale
      const second = first + random() * 1_000 * scale + Number.EPSILON * Math.abs(first) * 64
      const domain = getLumenChartAxisDomain([first, second], false)
      const ticks = getLumenChartTicks(domain)
      const step = tickStep(ticks)

      expect(domain.min).toBeLessThanOrEqual(first)
      expect(domain.max).toBeGreaterThanOrEqual(second)
      expect(ticks.length).toBeGreaterThanOrEqual(3)
      expect(ticks.length).toBeLessThanOrEqual(7)
      expect(Math.abs((ticks[0] ?? 0) - domain.min)).toBeLessThanOrEqual(Math.abs(step) * 1e-6)
      expect(Math.abs((ticks.at(-1) ?? 0) - domain.max)).toBeLessThanOrEqual(Math.abs(step) * 1e-6)
      expect(ticks.every(tick => isWholeStep(tick, step))).toBe(true)
    }
  })

  it('keeps explicit bounds exact and only rounds the automatic side', () => {
    expect(resolveLumenChartAxisDomain([82, 238], { min: 0 }, false)).toEqual({ min: 0, max: 250 })
    expect(resolveLumenChartAxisDomain([82, 238], { max: 240 }, false)).toEqual({ min: 50, max: 240 })
    expect(resolveLumenChartAxisDomain([82, 238], { min: 7, max: 237 }, false)).toEqual({ min: 7, max: 237 })
    expect(resolveLumenChartAxisDomain([82, 238], { min: Number.NaN, max: Number.POSITIVE_INFINITY }, false)).toEqual({
      min: 50,
      max: 250
    })
  })

  it.each([
    { name: 'empty data', values: [] },
    { name: 'missing values', values: [null, null] },
    { name: 'all zero', values: [0, 0, 0] },
    { name: 'non-finite values', values: [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY] }
  ])('uses a readable 0–1 axis for $name', ({ values }) => {
    const domain = getLumenChartAxisDomain(values)

    expect(domain).toEqual({ min: 0, max: 1 })
    expect(getLumenChartTicks(domain)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1])
  })

  it('handles single values, huge ranges and numeric extremes without non-finite output', () => {
    expect(getLumenChartAxisDomain([5])).toEqual({ min: 0, max: 5 })
    expect(getLumenChartAxisDomain([50], false)).toEqual({ min: 45, max: 55 })
    expect(getLumenChartAxisDomain([0, 9e15])).toEqual({ min: 0, max: 1e16 })

    for (const values of [
      [Number.MAX_VALUE],
      [-Number.MAX_VALUE, Number.MAX_VALUE],
      [Number.MIN_VALUE],
      [1e-300, 2e-300],
      [1e16, 1e16 + 2],
      [1.5e308, 1.79e308]
    ]) {
      const domain = getLumenChartAxisDomain(values, false)
      const ticks = getLumenChartTicks(domain)

      expect(Number.isFinite(domain.min) && Number.isFinite(domain.max)).toBe(true)
      expect(domain.min).toBeLessThanOrEqual(Math.min(...values))
      expect(domain.max).toBeGreaterThanOrEqual(Math.max(...values))
      expect(ticks.every(Number.isFinite)).toBe(true)
      expect(new Set(ticks).size).toBe(ticks.length)
    }
  })

  it('returns unusable domains unchanged', () => {
    for (const domain of [
      { min: Number.NaN, max: 1 },
      { min: 0, max: Number.POSITIVE_INFINITY },
      { min: 5, max: 5 },
      { min: 10, max: 1 },
      { min: -Number.MAX_VALUE, max: Number.MAX_VALUE }
    ]) {
      expect(getLumenChartNiceDomain(domain)).toEqual(domain)
    }

    expect(getLumenChartNiceDomain({ min: 0, max: 238 }, Number.NaN)).toEqual({ min: 0, max: 250 })
  })

  it('rounds automatic bar, range and scatter domains while keeping explicit ones', () => {
    const series = [{ data: [{ x: 'Lumen', y: 18_420 }], id: 'downloads', label: 'Downloads' }]
    const bars = createLumenBarGeometry(series, { orientation: 'horizontal' })

    expect(bars.domain).toEqual({ min: 0, max: 20_000 })
    expect(bars.ticks).toEqual([0, 5_000, 10_000, 15_000, 20_000])
    expect(bars.tickLabels).toEqual(['0', '5K', '10K', '15K', '20K'])
    expect(createLumenBarGeometry(series, { domain: { min: 0, max: 18_420 } }).domain).toEqual({ min: 0, max: 18_420 })

    const range = createLumenRangeGeometry([
      { high: 24, low: 14, x: 'Mon' },
      { high: 31, low: 19, x: 'Wed' },
      { high: 24, low: 12, x: 'Sun' }
    ])

    expect(range.domain).toEqual({ min: 10, max: 35 })
    expect(range.ticks).toEqual([10, 15, 20, 25, 30, 35])

    const scatter = createLumenScatterGeometry([
      {
        data: [
          { size: 44, x: 18, y: 12 },
          { size: 30, x: 91, y: 84 }
        ],
        id: 'cohorts',
        label: 'Cohorts'
      }
    ])
    const yTicks = getLumenChartTicks(scatter.domain)
    const xTicks = getLumenChartTicks(scatter.xDomain)

    expect(yTicks[0]).toBe(scatter.domain.min)
    expect(yTicks.at(-1)).toBe(scatter.domain.max)
    expect(xTicks[0]).toBe(scatter.xDomain.min)
    expect(xTicks.at(-1)).toBe(scatter.xDomain.max)
    expect(scatter.domain.max).toBeGreaterThanOrEqual(84)
  })
})

describe('chart plot frames', () => {
  it('insets range intervals from the plot edges and reports the plot frame', () => {
    const range = createLumenRangeGeometry(
      [
        { high: 24, low: 14, x: 'Mon' },
        { high: 24, low: 13, x: 'Sun' }
      ],
      { height: 320, padding: 44, paddingTop: 16, width: 640 }
    )

    expect(range.plot).toEqual({ bottom: 276, left: 44, right: 596, top: 16 })
    expect(range.points.map(point => point.xCoordinate)).toEqual([52, 588])
    expect(range.points[0]?.highCoordinate).toBeGreaterThanOrEqual(16)
    expect(
      createLumenRangeGeometry(
        [
          { high: 2, low: 1, x: 'A' },
          { high: 2, low: 1, x: 'B' }
        ],
        { inset: 0, padding: 0, width: 100 }
      ).points.map(point => point.xCoordinate)
    ).toEqual([0, 100])
  })

  it('caps insets so narrow line and range plots keep usable width', () => {
    const line = createLumenLineGeometry(
      [
        { x: 'A', y: 1 },
        { x: 'B', y: 2 }
      ],
      { inset: 1_000, padding: 0, width: 40 }
    )
    const invalid = createLumenLineGeometry(
      [
        { x: 'A', y: 1 },
        { x: 'B', y: 2 }
      ],
      { inset: Number.NaN, padding: 0, width: 40 }
    )

    expect(line.points.map(point => point.xCoordinate)).toEqual([10, 30])
    expect(invalid.points.map(point => point.xCoordinate)).toEqual([0, 40])
  })

  it('shares a per-side scatter plot frame with references', () => {
    const geometry = createLumenScatterGeometry(
      [
        {
          data: [
            { x: 0, y: 0 },
            { x: 100, y: 100 }
          ],
          id: 'a',
          label: 'A'
        }
      ],
      { domain: { min: 0, max: 100 }, paddingTop: 16, xDomain: { min: 0, max: 100 } }
    )
    const [reference] = createLumenScatterReferences([{ id: 'goal', label: 'Goal', y: 100 }], geometry)

    expect(geometry.plot).toEqual({ bottom: 276, left: 44, right: 596, top: 16 })
    expect(geometry.points.map(point => [point.xCoordinate, point.yCoordinate])).toEqual([
      [44, 276],
      [596, 16]
    ])
    expect(reference).toMatchObject({ x1: 44, x2: 596, y1: 16, y2: 16 })
  })
})

describe('category labels', () => {
  it('centres every label on its band and culls only real collisions', () => {
    const labels = ['Opening', 'New sales', 'Expansion', 'Refunds', 'Operating', 'Fees', 'Closing']
    const band = 528 / 7
    const positions = labels.map((_, index) => 88 + band * (index + 0.5))
    const ticks = getLumenChartCategoryTicks(labels, { bounds: { end: 640, start: 0 }, end: 616, positions, start: 88 })

    expect(ticks.map(tick => tick.label)).toEqual(labels)
    expect(ticks.map(tick => tick.position)).toEqual(positions)
    expect(ticks.every(tick => tick.textAnchor === 'middle')).toBe(true)
  })

  it('keeps every evenly spaced numeric boundary label that fits', () => {
    const labels = Array.from({ length: 11 }, (_, index) => String(index * 100))
    const ticks = getLumenChartCategoryTicks(labels, { bounds: { end: 640, start: 0 }, end: 616, start: 88 })

    expect(ticks.map(tick => tick.label)).toEqual(labels)
  })

  it('moves edge labels inward only as far as the bounds require', () => {
    const ticks = getLumenChartCategoryTicks(['Mon', 'September 30'], {
      bounds: { end: 640, start: 0 },
      end: 632,
      start: 8
    })

    expect(ticks[0]?.position).toBe(estimateWidth('Mon') / 2)
    expect(ticks[1]?.position).toBe(640 - estimateWidth('September 30') / 2)
    expect(getLumenChartCategoryTicks(['Mon'], { bounds: { end: Number.NaN, start: 0 }, end: 100, start: 0 })).toEqual([
      { index: 0, label: 'Mon', position: 50, textAnchor: 'middle' }
    ])
  })

  it('thins dense labels to an even stride and keeps the final observation', () => {
    const labels = Array.from({ length: 60 }, (_, index) => `D${String(index + 1).padStart(2, '0')}`)
    const ticks = getLumenChartCategoryTicks(labels, { end: 600, start: 0 })
    const indexes = ticks.map(tick => tick.index)
    const strides = indexes.slice(1, -1).map((index, position) => index - (indexes[position] ?? 0))

    expect(indexes[0]).toBe(0)
    expect(indexes.at(-1)).toBe(59)
    expect(new Set(strides).size).toBe(1)
  })

  it('selects labels for adversarially long axes in bounded time', () => {
    const labels = Array.from({ length: 100_000 }, (_, index) => `Label ${index}`)
    const started = performance.now()
    const ticks = getLumenChartCategoryTicks(labels, { end: 1_000, start: 0 })

    expect(performance.now() - started).toBeLessThan(2_000)
    expect(ticks[0]?.index).toBe(0)
    expect(ticks.length).toBeGreaterThan(1)
    expect(ticks.length).toBeLessThan(40)
  })
})

describe('value tick formatting', () => {
  it('groups standard labels and switches the whole axis to compact notation past five characters', () => {
    expect(formatLumenChartTicks([0, 500, 1_000, 1_500])).toEqual(['0', '500', '1,000', '1,500'])
    expect(formatLumenChartTicks([0, 5_000, 10_000, 15_000, 20_000])).toEqual(['0', '5K', '10K', '15K', '20K'])
    expect(formatLumenChartTicks([0, 2_500, 5_000, 7_500, 10_000])).toEqual(['0', '2.5K', '5K', '7.5K', '10K'])
    expect(formatLumenChartTicks([-20_000, 0, 20_000])).toEqual(['-20K', '0', '20K'])
    expect(formatLumenChartTicks([0, 0.25, 0.5])).toEqual(['0', '0.25', '0.5'])
    expect(formatLumenChartTicks([1_000_000, 1_250_000, 1_500_000])).toEqual(['1M', '1.25M', '1.5M'])
  })

  it('localizes separators and keeps consumer formatters unchanged', () => {
    expect(formatLumenChartTicks([0, 1_000, 12_500.5], { locale: 'de-DE', maximumLength: 10 })).toEqual([
      '0',
      '1.000',
      '12.500,5'
    ])
    expect(formatLumenChartTicks([0, 15_000], { formatValue: value => `$${value}` })).toEqual(['$0', '$15000'])
    expect(formatLumenChartTicks([0, 15_000], { maximumLength: 10 })).toEqual(['0', '15,000'])
  })

  it('falls back safely for malformed locales and non-finite values', () => {
    const fallback = formatLumenChartTicks([0, 1_000], { locale: 'not a locale!' })

    expect(fallback).toEqual(['0', '1,000'])
    expect(Reflect.apply(formatLumenChartTicks, undefined, [[0, 1_000], { locale: 42 }])).toEqual(['0', '1,000'])
    expect(Reflect.apply(formatLumenChartTicks, undefined, [null])).toEqual([])
    expect(createLumenChartTickFormatter([Number.NaN, 1_000])(1_000)).toBe('1,000')
    expect(formatLumenChartTicks([0, 1e20]).every(label => label.length > 0)).toBe(true)
  })
})

test('value-axis gutters reserve the declared maximum text size without losing a narrow plot', () => {
  const labels = ['$ 0', '$ 3.000.000']
  expect(getLumenChartAxisPadding(labels, 0, 22)).toBe(170)
  expect(getLumenChartAxisPadding(labels, 0, Number.NaN)).toBe(93)
  const series = [{ id: 'sales', label: 'Sales', data: [{ x: 'A', y: 3000000 }] }]
  for (const width of [240, 640]) {
    const geometry = createLumenBarGeometry(series, {
      width,
      axisFontSize: 22,
      formatValue: value => `$ ${value.toLocaleString('es-CO')}`
    })
    expect(width - geometry.margin.left - geometry.margin.right).toBeGreaterThanOrEqual(40)
    expect(geometry.marks).toHaveLength(1)
  }
})

test('range and scatter gutters use their actual formatted value labels', () => {
  const formatValue = (value: number) => `$ ${value.toLocaleString('es-CO')}`
  const range = createLumenRangeGeometry([{ x: 'A', low: 0, high: 3000000 }], { axisFontSize: 22, formatValue })
  const scatter = createLumenScatterGeometry(
    [
      {
        id: 'a',
        label: 'A',
        data: [
          { x: 1, y: 0 },
          { x: 2, y: 3000000 }
        ]
      }
    ],
    { axisFontSize: 22, formatValue }
  )
  for (const geometry of [range, scatter]) {
    const labels = formatLumenChartTicks(getLumenChartTicks(geometry.domain), { formatValue })
    expect(geometry.plot.left).toBeGreaterThanOrEqual(getLumenChartAxisPadding(labels, 44, 22))
  }
  expect(range.points).toHaveLength(1)
  expect(scatter.points).toHaveLength(2)
})

test('range automatic gutters preserve a plot after custom right or shared padding', () => {
  const data = [
    { x: 'A', low: 0, high: 3000000 },
    { x: 'B', low: 1000000, high: 2000000 }
  ]
  const options = { axisFontSize: 22, formatValue: (value: number) => `Revenue USD ${value}`, width: 240 }
  const geometries = [
    createLumenRangeGeometry(data, { ...options, paddingRight: 100 }),
    createLumenRangeGeometry(data, { ...options, padding: 100 })
  ]

  for (const geometry of geometries) {
    expect(geometry.plot.right).toBe(140)
    expect(geometry.plot.right - geometry.plot.left).toBeGreaterThanOrEqual(40)
    expect(geometry.points).toHaveLength(2)
    for (const point of geometry.points) {
      expect(point.xCoordinate).toBeGreaterThanOrEqual(geometry.plot.left)
      expect(point.xCoordinate).toBeLessThanOrEqual(geometry.plot.right)
    }
  }
})
