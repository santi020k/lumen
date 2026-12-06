import {
  createLumenBulletGeometry,
  createLumenComparisonGeometry,
  getLumenChartAxisDomain
} from '@santi020k/lumen-core/charts'
import { describe, expect, test as it } from 'vitest'

import {
  createLumenNativeAxisTicks,
  createLumenNativeSparklineGeometry,
  formatLumenNativeChartValue,
  formatLumenNativeValueAxis,
  getLumenBulletBandStep,
  getLumenCalendarHeatmapOpacity,
  getLumenLineMarkerStep,
  getLumenLineSeriesDash,
  getLumenNativeGridLine,
  getLumenRangeChartPositions,
  lumenCalendarHeatmapPitch,
  lumenCalendarHeatmapRamp,
  lumenSparklineMetrics,
  placeLumenHeatmapLegendLabels,
  resolveLumenCalendarHeatmapLayout,
  resolveLumenNativeValueAxis,
  selectLumenCalendarHeatmapMonthLabels
} from './chart-recipes.js'
import { lumenChartOpacities, lumenChartStrokeWidths } from './tokens.generated.js'

describe('Lumen React Native chart recipes', () => {
  it('ticks nice value domains on the same steps as core', () => {
    expect(resolveLumenNativeValueAxis(getLumenChartAxisDomain([0, 95])).ticks).toEqual([0, 25, 50, 75, 100])
    expect(resolveLumenNativeValueAxis(getLumenChartAxisDomain([12, 18], false)).ticks).toEqual([12, 14, 16, 18])
    expect(resolveLumenNativeValueAxis(getLumenChartAxisDomain([0, 0.93])).labels).toEqual([
      '0',
      '0.2',
      '0.4',
      '0.6',
      '0.8',
      '1'
    ])
    expect(resolveLumenNativeValueAxis({ max: 10, min: 0 }, undefined, 3).ticks).toEqual([0, 5, 10])
  })

  it('labels long axes compactly, short axes with grouping, and keeps consumer formatters', () => {
    expect(resolveLumenNativeValueAxis({ max: 20_000, min: 0 }).labels).toEqual(['0', '5K', '10K', '15K', '20K'])
    expect(resolveLumenNativeValueAxis({ max: 1_500_000, min: 1_000_000 }, undefined, 3).labels).toEqual([
      '1M',
      '1.25M',
      '1.5M'
    ])
    expect(resolveLumenNativeValueAxis({ max: 3_000, min: 0 }, undefined, 3).labels).toEqual([
      '0',
      '1,000',
      '2,000',
      '3,000'
    ])
    expect(resolveLumenNativeValueAxis({ max: 20_000, min: 0 }, value => `$${value}`).labels).toEqual([
      '$0',
      '$5000',
      '$10000',
      '$15000',
      '$20000'
    ])
  })

  it('formats the core nice ticks of bullet and comparison charts without moving them', () => {
    const bullet = createLumenBulletGeometry(2_400, 3_000)
    const lollipop = createLumenComparisonGeometry([
      { id: 'north', label: 'North', value: 12_000 },
      { id: 'south', label: 'South', value: 18_500 }
    ])

    expect(formatLumenNativeValueAxis(bullet.ticks.map(tick => tick.value))).toEqual({
      labels: ['0', '1,000', '2,000', '3,000'],
      ticks: [0, 1_000, 2_000, 3_000]
    })
    expect(formatLumenNativeValueAxis(lollipop.ticks).labels).toEqual(['0', '5K', '10K', '15K', '20K'])
    expect(formatLumenNativeValueAxis(lollipop.ticks, value => `${value} USD`).labels).toEqual([
      '0 USD',
      '5000 USD',
      '10000 USD',
      '15000 USD',
      '20000 USD'
    ])
  })

  it('draws a hairline at every tick, edges included, and a full-opacity zero baseline', () => {
    const grid = {
      baseline: false,
      opacity: lumenChartOpacities.grid,
      strokeWidth: lumenChartStrokeWidths.grid
    }

    expect([0, 25, 50, 75, 100].map(value => getLumenNativeGridLine(value))).toEqual([
      { baseline: true, opacity: 1, strokeWidth: lumenChartStrokeWidths.grid, value: 0 },
      { ...grid, value: 25 },
      { ...grid, value: 50 },
      { ...grid, value: 75 },
      { ...grid, value: 100 }
    ])
    expect([-50, 0, 50].map(value => getLumenNativeGridLine(value).opacity)).toEqual([
      lumenChartOpacities.grid,
      1,
      lumenChartOpacities.grid
    ])
  })

  it('places horizontal axis labels along the plot with inward-aligned ends', () => {
    const ticks = createLumenNativeAxisTicks(resolveLumenNativeValueAxis({ max: 100, min: 0 }, undefined, 3), {
      max: 100,
      min: 0
    })

    expect(ticks.map(tick => [tick.label, tick.ratio, tick.align])).toEqual([
      ['0', 0, 'start'],
      ['50', 0.5, 'center'],
      ['100', 1, 'end']
    ])
    expect(ticks.every(tick => tick.width > 8)).toBe(true)

    const unaligned = createLumenNativeAxisTicks({ labels: ['2', '4'], ticks: [2, 4] }, { max: 5, min: 0 })

    expect(unaligned.map(tick => [tick.ratio, tick.align])).toEqual([
      [0.4, 'center'],
      [0.8, 'center']
    ])
  })

  it('shades calendar cells continuously from a 0.15 floor to full color', () => {
    for (const [ratio, expected] of [
      [0, 0.15],
      [0.1, 0.235],
      [0.13, 0.2605],
      [0.5, 0.575],
      [0.9, 0.915],
      [1, 1]
    ] as const) {
      expect(getLumenCalendarHeatmapOpacity(ratio)).toBeCloseTo(expected, 10)
    }

    expect(getLumenCalendarHeatmapOpacity(Number.NaN)).toBeCloseTo(0.15, 10)
    expect(getLumenCalendarHeatmapOpacity(-1)).toBeCloseTo(0.15, 10)
    expect(getLumenCalendarHeatmapOpacity(2)).toBeCloseTo(1, 10)
  })

  it('samples the calendar legend ramp in four equal steps', () => {
    expect(lumenCalendarHeatmapRamp).toHaveLength(5)

    for (const [index, level] of [0.15, 0.3625, 0.575, 0.7875, 1].entries()) {
      expect(lumenCalendarHeatmapRamp[index]).toBeCloseTo(level, 10)
    }
  })

  it('steps bullet bands from the first to the last range', () => {
    expect([0, 1, 2].map(index => getLumenBulletBandStep(index, 3))).toEqual([0, 0.5, 1])
    expect(getLumenBulletBandStep(0, 1)).toBe(0)
    expect(getLumenBulletBandStep(5, 3)).toBe(1)
  })
})

describe('native chart parity recipes', () => {
  it('formats exact values with locale grouping and at most two trimmed decimals', () => {
    expect(formatLumenNativeChartValue(1200, 'en-US')).toBe('1,200')
    expect(formatLumenNativeChartValue(88, 'en-US')).toBe('88')
    expect(formatLumenNativeChartValue(35.5, 'en-US')).toBe('35.5')
    expect(formatLumenNativeChartValue(1 / 3, 'en-US')).toBe('0.33')
    expect(formatLumenNativeChartValue(1200.5, 'de-DE')).toBe('1.200,5')
    expect(formatLumenNativeChartValue(Number.NaN, 'en-US')).toBe('NaN')
    // A malformed locale falls back to the runtime default instead of throwing during render.
    expect(() => formatLumenNativeChartValue(1200, 'not a locale!')).not.toThrow()
  })

  it('sizes calendar cells from the measured width and scrolls only below the minimum pitch', () => {
    const quarter = resolveLumenCalendarHeatmapLayout(300, 13, 28)

    expect(quarter).toMatchObject({ labelWidth: 28, pitch: 20, scrolls: false })
    expect(quarter.width).toBeLessThanOrEqual(300)
    expect(quarter.cell).toBeLessThan(quarter.pitch)
    expect(quarter.height).toBe(quarter.pitch * 7 + 18)
    expect(resolveLumenCalendarHeatmapLayout(2000, 4, 28).pitch).toBe(lumenCalendarHeatmapPitch.maximum)

    const year = resolveLumenCalendarHeatmapLayout(300, 53, 28)

    expect(year).toMatchObject({ pitch: lumenCalendarHeatmapPitch.minimum, scrolls: true })
    expect(year.width).toBeGreaterThan(300)
    expect(resolveLumenCalendarHeatmapLayout(Number.NaN, 0, -1)).toMatchObject({ labelWidth: 0, scrolls: true })
  })

  it('drops month labels that would collide at a narrow pitch but keeps the first', () => {
    const months = [
      { label: 'Jan', week: 0 },
      { label: 'Feb', week: 2 },
      { label: 'Mar', week: 4 }
    ]

    expect(selectLumenCalendarHeatmapMonthLabels(months, 22, 11).map(month => month.label)).toEqual([
      'Jan',
      'Feb',
      'Mar'
    ])
    expect(selectLumenCalendarHeatmapMonthLabels(months, 12, 11).map(month => month.label)).toEqual(['Jan', 'Mar'])
  })

  it('dashes later line series like the web and spaces dense markers', () => {
    expect(getLumenLineSeriesDash('series-1')).toBeUndefined()
    expect(getLumenLineSeriesDash('series-2')).toBe('8 5')
    expect(getLumenLineSeriesDash('series-3')).toBe('3 4')
    expect(getLumenLineSeriesDash('series-4')).toBe('10 4 2 4')
    expect(getLumenLineSeriesDash('series-8')).toBe('2 5')
    expect(getLumenLineSeriesDash('success')).toBeUndefined()
    expect(getLumenLineMarkerStep(5)).toBe(1)
    expect(getLumenLineMarkerStep(24)).toBe(1)
    expect(getLumenLineMarkerStep(90)).toBe(4)
    expect(getLumenLineMarkerStep(Number.NaN)).toBe(1)
  })

  it('positions every range interval, including unavailable ones, inside the core inset', () => {
    const plot = { bottom: 276, left: 44, right: 596, top: 44 }

    expect(getLumenRangeChartPositions(3, plot)).toEqual([52, 320, 588])
    expect(getLumenRangeChartPositions(1, plot)).toEqual([320])
    expect(getLumenRangeChartPositions(0, plot)).toEqual([])
  })

  it('places heatmap legend values on one baseline with the midpoint centred', () => {
    const labels = [
      { key: 'minimum' as const, label: '-20', position: 0 },
      { key: 'midpoint' as const, label: '0', position: 0.5 },
      { key: 'maximum' as const, label: '20', position: 1 }
    ]

    expect(placeLumenHeatmapLegendLabels(labels, 300)).toEqual([
      { anchor: 'start', key: 'minimum', label: '-20', x: 0 },
      { anchor: 'middle', key: 'midpoint', label: '0', x: 150 },
      { anchor: 'end', key: 'maximum', label: '20', x: 300 }
    ])
    // A midpoint crowding an end label leaves the row; the accessible legend still names it.
    expect(
      placeLumenHeatmapLegendLabels(
        labels.map(label => (label.key === 'midpoint' ? { ...label, position: 0.02 } : label)),
        300
      ).map(label => label.key)
    ).toEqual(['minimum', 'maximum'])
  })

  it('stretches sparklines to the measured width with the endpoint on the last value', () => {
    const geometry = createLumenNativeSparklineGeometry([12, 18, 16, 27, 35], 280)

    expect(geometry.width).toBe(280)
    expect(geometry.endpoint?.x).toBeCloseTo(280 - lumenSparklineMetrics.inset)
    expect(geometry.endpoint?.y).toBeCloseTo(lumenSparklineMetrics.inset)
    expect(createLumenNativeSparklineGeometry([1, 2], 0).width).toBe(lumenSparklineMetrics.minimumWidth)
    expect(createLumenNativeSparklineGeometry([], 200).endpoint).toBeUndefined()
  })
})
