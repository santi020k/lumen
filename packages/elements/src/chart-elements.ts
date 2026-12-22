import {
  alignLumenChartSeries,
  createLumenBarGeometry,
  createLumenChartDatumActivation,
  createLumenChartInteractionController,
  createLumenHeatmapDatumActivation,
  createLumenHeatmapModel,
  createLumenHistogramGeometry,
  createLumenLineChartModel,
  createLumenLineGeometry,
  createLumenPieGeometry,
  createLumenRangeDatumActivation,
  createLumenRangeGeometry,
  createLumenScatterGeometry,
  createLumenWaterfallGeometry,
  formatLumenChartSummary,
  formatLumenChartTicks,
  getLumenChartAxisDomain,
  getLumenChartCategories,
  getLumenChartCategoryLabel,
  getLumenChartCategoryTicks,
  getLumenChartMotionKey,
  getLumenChartTicks,
  getLumenHeatmapColor,
  hasLumenChartData,
  hasLumenPieData,
  type LumenBoxPlotDatum,
  type LumenBoxPlotStatisticLabels,
  type LumenBulletRange,
  type LumenCalendarHeatmapDatum,
  type LumenChartLabels,
  type LumenChartSeries,
  type LumenChartTone,
  type LumenComboSeries,
  type LumenComparisonDatum,
  type LumenFunnelDatum,
  type LumenHistogramBin,
  type LumenPieGeometrySlice,
  type LumenScatterReference,
  type LumenWaterfallDatum,
  lumenChartTones,
  resolveLumenChartSize,
  resolveLumenChartTone,
  scaleLumenChartValue
} from '@santi020k/lumen-core'
import { bulletChartHtml, bulletNumberAttribute, parseBulletRanges } from './bullet-chart-html.js'
import { LumenDatumChartElement } from './chart-activation.js'
import { isLumenChartElementName, type LumenChartElementName, lumenChartElementNames } from './chart-element-names.js'
import {
  chartAnnotationHtml,
  chartAxesHtml,
  chartCaptionHtml,
  chartDataTableHtml,
  chartHeaderHtml,
  chartInspectionHtml,
  chartLabelsFor,
  chartLegendHtml,
  chartLocaleFor,
  chartNumberAttribute,
  escapeChartHtml,
  heatmapDataTableHtml,
  intervalChartHtml,
  parseChartAnnotations,
  parseHeatmapData,
  parseHistogramBins,
  parseRangeData,
  parseWaterfallData,
  rangeDataTableHtml,
  scatterDataTableHtml,
  scatterPlotHtml
} from './chart-html.js'
import { comparisonChartHtml, parseComparisonData } from './comparison-chart-html.js'
import { createId } from './editorial-behaviors.js'
import {
  glassAttributeClasses,
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig,
  type LumenElementConstructor,
  setAttributeIfChanged
} from './element-base.js'
import {
  boxPlotHtml,
  calendarHeatmapHtml,
  funnelChartHtml,
  parseBoxPlotData,
  parseCalendarHeatmapData,
  parseFunnelData
} from './expanded-chart-html.js'
import { observedAttributeNames } from './observed-attributes.js'

export { isLumenChartElementName, type LumenChartElementName, lumenChartElementNames } from './chart-element-names.js'

const chartElementConfigs = {
  BarChart: {
    attributeClasses: {
      ...glassAttributeClasses('ui-chart--glass'),
      presentation: { bare: 'ui-chart--bare' }
    },
    baseClassName: 'ui-chart ui-bar-chart',
    defaults: { layout: 'grouped', orientation: 'vertical' },
    role: 'figure',
    tagName: 'lumen-bar-chart'
  },
  BoxPlot: {
    baseClassName: 'ui-chart ui-box-plot',
    role: 'figure',
    tagName: 'lumen-box-plot',
    attributeClasses: { presentation: { bare: 'ui-chart--bare' } }
  },
  BulletChart: {
    baseClassName: 'ui-chart ui-bullet-chart',
    role: 'figure',
    tagName: 'lumen-bullet-chart',
    attributeClasses: { presentation: { bare: 'ui-chart--bare' } }
  },
  CalendarHeatmap: {
    baseClassName: 'ui-chart ui-calendar-heatmap',
    role: 'figure',
    tagName: 'lumen-calendar-heatmap',
    attributeClasses: { presentation: { bare: 'ui-chart--bare' } }
  },
  ComboChart: {
    baseClassName: 'ui-chart ui-combo-chart',
    role: 'figure',
    tagName: 'lumen-combo-chart'
  },
  DumbbellChart: {
    baseClassName: 'ui-chart ui-comparison-chart ui-dumbbell-chart',
    role: 'figure',
    tagName: 'lumen-dumbbell-chart',
    attributeClasses: { presentation: { bare: 'ui-chart--bare' } }
  },
  FunnelChart: {
    baseClassName: 'ui-chart ui-funnel-chart',
    role: 'figure',
    tagName: 'lumen-funnel-chart',
    attributeClasses: { presentation: { bare: 'ui-chart--bare' } }
  },
  Heatmap: {
    baseClassName: 'ui-chart ui-heatmap',
    role: 'figure',
    tagName: 'lumen-heatmap'
  },
  Histogram: {
    baseClassName: 'ui-chart ui-histogram',
    role: 'figure',
    tagName: 'lumen-histogram',
    attributeClasses: { presentation: { bare: 'ui-chart--bare' } }
  },
  LineChart: {
    attributeClasses: {
      ...glassAttributeClasses('ui-chart--glass'),
      presentation: { bare: 'ui-chart--bare' }
    },
    baseClassName: 'ui-chart ui-line-chart',
    role: 'figure',
    tagName: 'lumen-line-chart'
  },
  LollipopChart: {
    baseClassName: 'ui-chart ui-comparison-chart ui-lollipop-chart',
    role: 'figure',
    tagName: 'lumen-lollipop-chart',
    attributeClasses: { presentation: { bare: 'ui-chart--bare' } }
  },
  PieChart: {
    attributeClasses: {
      ...glassAttributeClasses('ui-chart--glass'),
      presentation: { bare: 'ui-chart--bare' },
      variant: {
        donut: 'ui-pie-chart--donut',
        pie: 'ui-pie-chart--pie'
      }
    },
    baseClassName: 'ui-chart ui-pie-chart',
    defaults: { variant: 'donut' },
    role: 'figure',
    tagName: 'lumen-pie-chart'
  },
  RangeChart: {
    baseClassName: 'ui-chart ui-range-chart',
    role: 'figure',
    tagName: 'lumen-range-chart'
  },
  ScatterChart: {
    baseClassName: 'ui-chart ui-scatter-chart',
    role: 'figure',
    tagName: 'lumen-scatter-chart'
  },
  Sparkline: { baseClassName: 'ui-sparkline', tagName: 'lumen-sparkline' },
  WaterfallChart: {
    baseClassName: 'ui-chart ui-waterfall-chart',
    role: 'figure',
    tagName: 'lumen-waterfall-chart',
    attributeClasses: { presentation: { bare: 'ui-chart--bare' } }
  }
} as const satisfies Record<LumenChartElementName, LumenElementConfig>

const isChartSeriesRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const parseChartSeriesCandidate = (candidate: unknown, seriesIndex: number): LumenChartSeries | undefined => {
  if (!isChartSeriesRecord(candidate) || !Array.isArray(candidate.data)) return undefined

  const points: unknown[] = Array.from(candidate.data)
  const data = points.flatMap(point => {
    if (!isChartSeriesRecord(point)) return []
    if (
      (typeof point.x !== 'string' && (typeof point.x !== 'number' || !Number.isFinite(point.x))) ||
      (point.y !== null && (typeof point.y !== 'number' || !Number.isFinite(point.y)))
    )
      return []

    const tone = lumenChartTones.find(value => value === point.tone)
    return [
      {
        ...(typeof point.id === 'string' ? { id: point.id } : {}),
        ...(typeof point.label === 'string' ? { label: point.label } : {}),
        ...(typeof point.size === 'number' && Number.isFinite(point.size) ? { size: point.size } : {}),
        ...(tone ? { tone } : {}),
        x: point.x,
        ...(typeof point.xLabel === 'string' ? { xLabel: point.xLabel } : {}),
        y: point.y
      }
    ]
  })
  const tone = lumenChartTones.find(value => value === candidate.tone)
  const dash =
    candidate.dash === 'solid' || candidate.dash === 'dashed' || candidate.dash === 'dotted'
      ? candidate.dash
      : undefined

  return {
    data,
    id: typeof candidate.id === 'string' ? candidate.id : `series-${seriesIndex + 1}`,
    label: typeof candidate.label === 'string' ? candidate.label : `Series ${seriesIndex + 1}`,
    ...(tone ? { tone } : {}),
    ...(dash ? { dash } : {})
  }
}

const parseChartSeries = (value: string | null): LumenChartSeries[] => {
  if (!value) return []

  try {
    const parsed: unknown = JSON.parse(value)

    if (!Array.isArray(parsed)) return []

    return parsed.flatMap((candidate: unknown, seriesIndex) => {
      const series = parseChartSeriesCandidate(candidate, seriesIndex)

      return series ? [series] : []
    })
  } catch {
    return []
  }
}

const parseComboChartSeries = (value: string | null): LumenComboSeries[] => {
  if (!value) return []

  try {
    const parsed: unknown = JSON.parse(value)

    if (!Array.isArray(parsed)) return []

    return parsed.flatMap((candidate: unknown, seriesIndex) => {
      const item = parseChartSeriesCandidate(candidate, seriesIndex)

      if (!item) return []

      const mark =
        typeof candidate === 'object' &&
        candidate !== null &&
        'mark' in candidate &&
        (candidate.mark === 'area' || candidate.mark === 'bar' || candidate.mark === 'line')
          ? candidate.mark
          : 'line'

      return { ...item, mark }
    })
  } catch {
    return []
  }
}

const chartBooleanAttribute = (element: HTMLElement, name: string, defaultValue: boolean): boolean => {
  if (!element.hasAttribute(name)) return defaultValue

  return element.getAttribute(name) !== 'false'
}

const chartPercentage = (percentage: number): string =>
  new Intl.NumberFormat(undefined, {
    maximumFractionDigits: percentage < 0.01 ? 1 : 0,
    style: 'percent'
  }).format(percentage)

const chartSummaryHtml = (
  element: HTMLElement,
  series: readonly LumenChartSeries[],
  labels: Readonly<LumenChartLabels>
): string => {
  const summary = element.getAttribute('summary') ?? formatLumenChartSummary(series, String, labels)

  return `<p class="ui-sr-only" data-ui-chart-summary>${escapeChartHtml(summary)}</p>`
}

const chartEmptyStateHtml = (element: HTMLElement, label: string): string =>
  [
    chartHeaderHtml(element),
    `<p class="ui-sr-only" data-ui-chart-summary>${escapeChartHtml(element.getAttribute('summary') ?? label)}</p>`,
    `<p class="ui-chart__empty" role="status">${escapeChartHtml(label)}</p>`,
    chartCaptionHtml(element)
  ].join('')

const chartDomainAttributes = (element: HTMLElement, minName = 'domain-min', maxName = 'domain-max') => {
  const min = chartNumberAttribute(element, minName)
  const max = chartNumberAttribute(element, maxName)

  return { ...(min === undefined ? {} : { min }), ...(max === undefined ? {} : { max }) }
}

abstract class LumenDataChartBehaviorElement extends LumenDatumChartElement {
  #categoryFormatter: ((category: number | string) => string) | undefined
  #series: readonly LumenChartSeries[] | undefined
  #valueFormatter: ((value: number) => string) | undefined

  get categoryFormatter(): (category: number | string) => string {
    return this.#categoryFormatter ?? String
  }

  set categoryFormatter(value: (category: number | string) => string) {
    this.#categoryFormatter = value

    this.renderChart()
  }

  protected get detailCategoryFormatter(): ((category: number | string) => string) | undefined {
    return this.#categoryFormatter
  }

  get series(): readonly LumenChartSeries[] {
    return this.#series ?? this.parseSeriesAttribute(this.getAttribute('series'))
  }

  set series(value: readonly LumenChartSeries[]) {
    this.#series = value

    this.renderChart()
  }

  get valueFormatter(): (value: number) => string {
    return this.#valueFormatter ?? String
  }

  set valueFormatter(value: (value: number) => string) {
    this.#valueFormatter = value

    this.renderChart()
  }

  /** Only a consumer formatter replaces the core's grouped, locale-aware value-axis ticks. */
  protected get customValueFormatter(): ((value: number) => string) | undefined {
    return this.#valueFormatter
  }

  override connectedCallback() {
    super.connectedCallback()

    this.renderChart()
  }

  override attributeChangedCallback() {
    super.attributeChangedCallback()

    if (this.isConnected) this.renderChart()
  }

  protected parseSeriesAttribute(value: string | null): readonly LumenChartSeries[] {
    return parseChartSeries(value)
  }

  protected abstract override renderChart(): void
}

class LumenSparklineBehaviorElement extends LumenElement {
  #toneClass: string | undefined
  #values: readonly number[] | undefined

  get values(): readonly number[] {
    if (this.#values) return this.#values

    const source = this.getAttribute('values')

    if (!source) return []

    try {
      const parsed: unknown = JSON.parse(source)

      if (Array.isArray(parsed)) return parsed.filter((value): value is number => Number.isFinite(value))
    } catch {
      return source
        .split(',')
        .map(value => Number(value.trim()))
        .filter(Number.isFinite)
    }

    return []
  }

  set values(value: readonly number[]) {
    this.#values = value

    this.#renderSparkline()
  }

  override connectedCallback() {
    super.connectedCallback()

    this.#renderSparkline()
  }

  override attributeChangedCallback() {
    super.attributeChangedCallback()

    if (this.isConnected) this.#renderSparkline()
  }

  #renderSparkline() {
    const values = this.values

    if (values.length === 0) {
      const label = this.getAttribute('label') ?? 'No trend data available.'

      setAttributeIfChanged(this, 'aria-label', label)

      setAttributeIfChanged(this, 'role', 'img')

      this.innerHTML = `<span class="ui-sr-only">${escapeChartHtml(label)}</span>`

      return
    }

    const label = this.getAttribute('label') ?? 'Trend'
    const toneAttribute = this.getAttribute('tone')

    const tone = resolveLumenChartTone(
      toneAttribute && lumenChartTones.includes(toneAttribute as LumenChartTone)
        ? (toneAttribute as LumenChartTone)
        : undefined
    )

    const geometry = createLumenLineGeometry(
      values.map((value, index) => ({ x: index, y: value })),
      { height: 40, padding: 3, width: 120 }
    )

    const area = chartBooleanAttribute(this, 'area', false)
    const showEndpoint = chartBooleanAttribute(this, 'show-endpoint', true)
    const endpoint = geometry.points.at(-1)

    if (this.#toneClass) this.classList.remove(this.#toneClass)

    this.#toneClass = `ui-chart-tone--${tone}`

    this.classList.add(this.#toneClass)

    setAttributeIfChanged(this, 'aria-label', label)

    setAttributeIfChanged(this, 'role', 'img')

    this.innerHTML = `<svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 120 40">${area ? geometry.areaPaths.map(path => `<path class="ui-sparkline__area" d="${path}"></path>`).join('') : ''}<path class="ui-sparkline__line" d="${geometry.path}"></path></svg>${showEndpoint && endpoint ? `<span aria-hidden="true" class="ui-sparkline__endpoint" style="left:${(endpoint.xCoordinate / 120) * 100}%;top:${(endpoint.yCoordinate / 40) * 100}%"></span>` : ''}<span class="ui-sr-only">${escapeChartHtml(label)}</span>`
  }
}

class LumenBarChartBehaviorElement extends LumenDataChartBehaviorElement {
  protected renderChart() {
    const categories = getLumenChartCategories(this.series)
    const series = this.series.map(item => alignLumenChartSeries(item, categories))
    const chartLabels = chartLabelsFor(this)

    if (!hasLumenChartData(series)) {
      const emptyLabel = this.getAttribute('empty-label') ?? chartLabels.empty

      this.renderChartContent(chartEmptyStateHtml(this, emptyLabel))

      return
    }

    const orientation = this.getAttribute('orientation') === 'horizontal' ? 'horizontal' : 'vertical'

    const layout = this.getAttribute('layout') === 'stacked' ? 'stacked' : 'grouped'

    const categoryWidthValue = Number(this.getAttribute('category-width'))

    const categoryWidth = Number.isFinite(categoryWidthValue) && categoryWidthValue > 0 ? categoryWidthValue : undefined
    const customValueFormatter = this.customValueFormatter
    const locale = chartLocaleFor(this)

    const geometry = createLumenBarGeometry(series, {
      axisFontSize: 22,
      ...resolveLumenChartSize({
        width: chartNumberAttribute(this, 'width'),
        height: chartNumberAttribute(this, 'height')
      }),
      categoryWidth: categoryWidth ?? 160,
      formatCategory: this.categoryFormatter,
      ...(customValueFormatter ? { formatValue: customValueFormatter } : {}),
      ...(locale ? { locale } : {}),
      layout,
      orientation
    })

    const { tickLabels, ticks } = geometry
    const margin = geometry.margin
    const labelBounds = { end: geometry.width, start: 0 }

    const categoryTicks = getLumenChartCategoryTicks(
      geometry.categories.map(category => String(category.label)),
      {
        bounds: labelBounds,
        end: geometry.width - margin.right,
        positions: geometry.categories.map(category => category.x),
        start: margin.left
      }
    )

    const compactCategoryTicks = getLumenChartCategoryTicks(
      geometry.categories.map(category => String(category.label)),
      {
        bounds: labelBounds,
        end: geometry.width - margin.right,
        fontSize: 22,
        positions: geometry.categories.map(category => category.x),
        start: margin.left
      }
    )

    // Value labels are culled at the larger compact label size so no width needs a second pass.
    const valueTicks = getLumenChartCategoryTicks([...tickLabels], {
      bounds: labelBounds,
      end: geometry.width - margin.right,
      fontSize: 22,
      positions: ticks.map(tick =>
        scaleLumenChartValue(tick, geometry.domain, margin.left, geometry.width - margin.right)
      ),
      start: margin.left
    })

    const grid = ticks
      .map(tick => {
        const x = scaleLumenChartValue(tick, geometry.domain, margin.left, geometry.width - margin.right)

        return `<line x1="${x}" x2="${x}" y1="${margin.top}" y2="${geometry.height - margin.bottom}"></line>`
      })
      .join('')

    const categoryLabels = geometry.categories
      .map(category => {
        const label =
          getLumenChartCategoryTicks([String(category.label)], { end: margin.left - 16, start: 0 })[0]?.label ?? ''

        return `<text dominant-baseline="middle" text-anchor="end" x="${category.x}" y="${category.y}">${escapeChartHtml(label)}</text>`
      })
      .join('')

    const valueLabels = valueTicks
      .map(
        tick =>
          `<text text-anchor="${tick.textAnchor}" x="${tick.position}" y="${geometry.height - 6}">${escapeChartHtml(tick.label)}</text>`
      )
      .join('')

    const axes =
      orientation === 'horizontal'
        ? `<g class="ui-chart__grid">${grid}</g><g class="ui-chart__axis-labels">${categoryLabels}${valueLabels}</g>`
        : chartAxesHtml(
            {
              categoryTicks,
              height: geometry.height,
              left: margin.left,
              right: geometry.width - margin.right,
              tickLabels,
              ticks,
              y: tick => scaleLumenChartValue(tick, geometry.domain, geometry.height - margin.bottom, margin.top)
            },
            20,
            compactCategoryTicks
          )

    const marks = geometry.marks
      .map(mark => {
        const label = getLumenChartCategoryLabel(series, mark.category, this.detailCategoryFormatter, 'detail')
        const title = `${label} · ${mark.seriesLabel}: ${this.valueFormatter(mark.value)}`
        const datum = series.find(item => item.id === mark.seriesId)?.data.find(item => item.x === mark.category)

        const attributes = this.datumAttributes(
          datum ? createLumenChartDatumActivation(mark.seriesId, datum) : null,
          title
        )

        const hit = attributes
          ? `<rect class="ui-chart__datum-hit"${attributes} x="${mark.x}" y="${mark.y - (orientation === 'vertical' && mark.height === 0 ? 6 : 0)}" width="${Math.max(12, mark.width)}" height="${Math.max(12, mark.height)}"></rect>`
          : ''

        return [
          `<rect data-ui-chart-motion-key="${escapeChartHtml(getLumenChartMotionKey(mark.seriesId, datum ?? { x: mark.category }))}" class="ui-chart-tone--${mark.tone}"${attributes} height="${mark.height}"`,
          ` rx="4" width="${mark.width}" x="${mark.x}" y="${mark.y}">`,
          `<title>${escapeChartHtml(title)}</title></rect>${hit}`
        ].join('')
      })
      .join('')

    const showLegend = chartBooleanAttribute(this, 'show-legend', series.length > 1)

    const showTable = chartBooleanAttribute(this, 'show-table', true)

    this.renderChartContent(
      `${chartHeaderHtml(this)}${chartSummaryHtml(this, series, chartLabels)}${showLegend ? chartLegendHtml(series, chartLabels) : ''}<div class="ui-chart__plot" role="region" tabindex="0" aria-label="${escapeChartHtml(chartLabels.chartData)}"><svg aria-hidden="true" preserveAspectRatio="xMidYMid meet" style="--ui-chart-viewbox-width: ${geometry.width}" viewBox="0 0 ${geometry.width} ${geometry.height}">${axes}<g class="ui-bar-chart__marks">${marks}</g></svg></div>${showTable ? chartDataTableHtml(categories, series, this.detailCategoryFormatter, this.valueFormatter, chartLabels) : ''}${chartCaptionHtml(this)}`
    )
  }
}

class LumenLineChartBehaviorElement extends LumenDataChartBehaviorElement {
  #interaction: ReturnType<typeof createLumenChartInteractionController> | undefined

  override disconnectedCallback() {
    this.#interaction?.destroy()

    this.#interaction = undefined

    super.disconnectedCallback()
  }

  protected renderChart() {
    this.#interaction?.destroy()

    this.#interaction = undefined

    const chartLabels = chartLabelsFor(this)
    const xScaleAttribute = this.getAttribute('x-scale')
    const xScale = xScaleAttribute === 'linear' || xScaleAttribute === 'time' ? xScaleAttribute : 'categorical'
    const referenceValue = chartNumberAttribute(this, 'reference-value')
    const customValueFormatter = this.customValueFormatter
    const locale = chartLocaleFor(this)

    const model = createLumenLineChartModel(this.series, {
      width: chartNumberAttribute(this, 'width'),
      height: chartNumberAttribute(this, 'height'),
      annotations: parseChartAnnotations(this.getAttribute('annotations')),
      xScale,
      domain: chartDomainAttributes(this),
      xDomain: chartDomainAttributes(this, 'x-min', 'x-max'),
      ...(referenceValue === undefined ? {} : { referenceValue }),
      ...(this.detailCategoryFormatter ? { formatCategory: this.detailCategoryFormatter } : {}),
      ...(customValueFormatter ? { formatValue: customValueFormatter } : {}),
      ...(locale ? { locale } : {})
    })

    const {
      categories,
      series,
      width,
      height,
      clip,
      paddingBottom,
      paddingLeft,
      paddingRight,
      paddingTop,
      domain,
      tickLabels,
      ticks,
      geometries,
      categoryTicks
    } = model
    const plotBottom = height - paddingBottom
    const plotRight = width - paddingRight
    const interactive = chartBooleanAttribute(this, 'interactive', false)

    this.dataset.uiChartSync = this.getAttribute('sync-group') ?? ''

    if (!hasLumenChartData(series)) {
      const emptyLabel = this.getAttribute('empty-label') ?? chartLabels.empty

      this.renderChartContent(chartEmptyStateHtml(this, emptyLabel))

      return
    }

    const axes = chartAxesHtml(
      {
        categoryTicks,
        height,
        left: paddingLeft,
        right: plotRight,
        tickLabels,
        ticks,
        y: tick => scaleLumenChartValue(tick, domain, plotBottom, paddingTop)
      },
      14
    )

    const area = chartBooleanAttribute(this, 'area', false)
    const markersAttribute = this.getAttribute('markers') ?? 'auto'
    const numericMarkerStep = Number(markersAttribute)
    let markerStep = 1

    if (markersAttribute === 'false' || markersAttribute === 'none') {
      markerStep = Number.POSITIVE_INFINITY
    } else if (Number.isFinite(numericMarkerStep) && numericMarkerStep > 0) {
      markerStep = Math.max(1, Math.round(numericMarkerStep))
    } else if (markersAttribute === 'auto') {
      markerStep = Math.max(1, Math.ceil(categories.length / 24))
    }

    const paths = geometries
      .map((geometry, index) => {
        const item = series[index]

        if (!item) return ''

        const tone = resolveLumenChartTone(item.tone, index)

        const areaPaths =
          area && geometry.areaPaths.length > 0
            ? `<path data-ui-chart-motion-key="${escapeChartHtml(JSON.stringify(['area', item.id]))}" class="ui-line-chart__area" d="${geometry.areaPaths.join(' ')}"></path>`
            : ''

        const points = Number.isFinite(markerStep)
          ? geometry.points
              .map((point, pointIndex) => {
                if (pointIndex % markerStep !== 0) return ''

                const label = getLumenChartCategoryLabel(series, point.x, this.detailCategoryFormatter, 'detail')
                const title = `${label} · ${item.label}: ${this.valueFormatter(point.y ?? 0)}`

                return [
                  `<circle data-ui-chart-motion-key="${escapeChartHtml(getLumenChartMotionKey(item.id, point))}" class="ui-line-chart__point" cx="${point.xCoordinate}"`,
                  ` cy="${point.yCoordinate}" r="3">`,
                  `<title>${escapeChartHtml(title)}</title></circle>`
                ].join('')
              })
              .join('')
          : ''

        const hits = geometry.points
          .map(point => {
            const context = `${getLumenChartCategoryLabel(series, point.x, this.detailCategoryFormatter, 'detail')} · ${item.label}: ${this.valueFormatter(point.y ?? 0)}`
            const attributes = this.datumAttributes(createLumenChartDatumActivation(item.id, point), context)

            return attributes
              ? `<circle class="ui-chart__datum-hit"${attributes} cx="${point.xCoordinate}" cy="${point.yCoordinate}" r="10"></circle>`
              : ''
          })
          .join('')

        return [
          `<g data-ui-chart-series="${escapeChartHtml(item.id)}" class="ui-line-chart__series ui-chart-tone--${tone}">${areaPaths}`,
          `<path data-ui-chart-motion-key="${escapeChartHtml(JSON.stringify(['path', item.id]))}" class="ui-line-chart__line"${item.dash ? ` data-ui-chart-dash="${escapeChartHtml(item.dash)}"` : ''} d="${geometry.path}"></path>`,
          `${points}${hits}</g>`
        ].join('')
      })
      .join('')

    const referenceY =
      referenceValue === undefined ? undefined : scaleLumenChartValue(referenceValue, domain, plotBottom, paddingTop)

    const reference =
      referenceY === undefined
        ? ''
        : [
            `<line class="ui-chart__reference" x1="${paddingLeft}" x2="${plotRight}"`,
            ` y1="${referenceY}" y2="${referenceY}"></line>`
          ].join('')

    const showLegend = chartBooleanAttribute(this, 'show-legend', series.length > 1)

    const showTable = chartBooleanAttribute(this, 'show-table', true)

    this.renderChartContent(
      [
        chartHeaderHtml(this),
        chartSummaryHtml(this, series, chartLabels),
        showLegend ? chartLegendHtml(series, chartLabels, interactive) : '',
        `<div ${interactive ? 'data-ui-chart-interaction-plot' : ''} class="ui-chart__plot" role="region" tabindex="0" aria-label="${escapeChartHtml(chartLabels.chartData)}"><svg aria-hidden="true"`,
        ` preserveAspectRatio="xMidYMid meet" style="--ui-chart-viewbox-width: ${width}" viewBox="0 0 ${width} ${height}">`,
        axes,
        `<svg x="${clip.x}" y="${clip.y}" width="${clip.width}" height="${clip.height}" viewBox="${clip.x} ${clip.y} ${clip.width} ${clip.height}" overflow="hidden">${reference}${paths}</svg>${chartAnnotationHtml(model)}${interactive ? `<line class="ui-chart__crosshair" data-ui-chart-crosshair style="display:none" y1="${paddingTop}" y2="${plotBottom}"></line>` : ''}</svg></div>`,
        `<ul class="ui-sr-only">${model.annotationMarks.map(mark => `<li>${escapeChartHtml(mark.label)}: ${escapeChartHtml(mark.axis === 'x' ? this.categoryFormatter(mark.value) : this.valueFormatter(Number(mark.value)))}</li>`).join('')}</ul>`,
        interactive ? chartInspectionHtml(model, chartLabels, this.valueFormatter, this.detailCategoryFormatter) : '',
        showTable
          ? chartDataTableHtml(categories, series, this.detailCategoryFormatter, this.valueFormatter, chartLabels)
          : '',
        chartCaptionHtml(this)
      ].join('')
    )

    if (interactive) this.#interaction = createLumenChartInteractionController(this)
  }
}

class LumenPieChartBehaviorElement extends LumenDataChartBehaviorElement {
  protected renderChart() {
    const series = this.series[0]
    const chartLabels = chartLabelsFor(this)

    if (!series || !hasLumenPieData(series.data)) {
      this.renderChartContent(chartEmptyStateHtml(this, chartLabels.empty))

      return
    }

    const variant = this.getAttribute('variant') === 'pie' ? 'pie' : 'donut'
    const geometry = createLumenPieGeometry(series.data, { variant })

    const renderedSeries = {
      ...series,
      data: series.data.filter(datum => datum.y !== null && Number.isFinite(datum.y) && datum.y > 0)
    }

    const showLegend = chartBooleanAttribute(this, 'show-legend', true)
    const showTable = chartBooleanAttribute(this, 'show-table', true)

    const legendItems = geometry.slices
      .map(slice =>
        [
          `<li class="ui-chart-tone--${slice.tone}"><span aria-hidden="true"></span>`,
          `${escapeChartHtml(slice.label)}</li>`
        ].join('')
      )
      .join('')

    const legend = showLegend
      ? `<ul class="ui-chart__legend" aria-label="${escapeChartHtml(chartLabels.chartLegend)}">${legendItems}</ul>`
      : ''

    const slices = geometry.slices
      .map(slice => {
        const title = [
          `${slice.label}: ${this.valueFormatter(slice.value)}`,
          `(${chartPercentage(slice.percentage)})`
        ].join(' ')

        const datum = renderedSeries.data.find(item => item.x === slice.x)
        const attributes = this.datumAttributes(datum ? createLumenChartDatumActivation(series.id, datum) : null, title)

        return [
          `<path class="ui-chart-tone--${slice.tone}"${attributes} d="${slice.path}"`,
          ` fill-rule="evenodd"><title>${escapeChartHtml(title)}</title></path>`
        ].join('')
      })
      .join('')

    const centerLabel = this.getAttribute('center-label')
    const centerValue = this.getAttribute('center-value')

    const center =
      variant === 'donut' && (centerLabel || centerValue)
        ? `<div class="ui-pie-chart__center" aria-hidden="true">${centerValue ? `<strong>${escapeChartHtml(centerValue)}</strong>` : ''}${centerLabel ? `<span>${escapeChartHtml(centerLabel)}</span>` : ''}</div>`
        : ''

    const table = showTable ? this.#pieDataTable(geometry.slices, chartLabels) : ''

    this.renderChartContent(
      [
        chartHeaderHtml(this),
        chartSummaryHtml(this, [renderedSeries], chartLabels),
        legend,
        '<div class="ui-chart__plot ui-pie-chart__plot">',
        '<svg aria-hidden="true" preserveAspectRatio="xMidYMid meet"',
        ` viewBox="0 0 ${geometry.size} ${geometry.size}">`,
        `<g class="ui-pie-chart__slices">${slices}</g></svg>${center}</div>`,
        table,
        chartCaptionHtml(this)
      ].join('')
    )
  }

  #pieDataTable(slices: readonly LumenPieGeometrySlice[], labels: Readonly<LumenChartLabels>): string {
    const rows = slices
      .map(slice =>
        [
          `<tr><th scope="row">${escapeChartHtml(slice.label)}</th>`,
          `<td>${escapeChartHtml(this.valueFormatter(slice.value))}</td>`,
          `<td>${escapeChartHtml(chartPercentage(slice.percentage))}</td></tr>`
        ].join('')
      )
      .join('')

    return [
      `<details class="ui-chart__data"><summary>${escapeChartHtml(labels.viewData)}</summary>`,
      `<div role="group" tabindex="0" aria-label="${escapeChartHtml(labels.chartData)}"><table><thead><tr><th scope="col">${escapeChartHtml(labels.category)}</th>`,
      `<th scope="col">${escapeChartHtml(labels.value)}</th><th scope="col">Share</th></tr></thead>`,
      `<tbody>${rows}</tbody></table></div></details>`
    ].join('')
  }
}

class LumenScatterChartBehaviorElement extends LumenDataChartBehaviorElement {
  private referenceItems: readonly LumenScatterReference[] = []

  get references(): readonly LumenScatterReference[] {
    return this.referenceItems.map(item => ({ ...item }))
  }

  set references(value: readonly LumenScatterReference[]) {
    this.referenceItems = value.map(item => ({ ...item }))

    if (this.isConnected) this.renderChart()
  }

  protected renderChart() {
    const plotId = createId('scatter-plot')
    const series = this.series
    const chartLabels = chartLabelsFor(this)
    const requestedScale = this.getAttribute('x-scale')
    const xScale = requestedScale === 'log' || requestedScale === 'time' ? requestedScale : 'linear'

    const geometry = createLumenScatterGeometry(series, {
      axisFontSize: 22,
      formatValue: this.valueFormatter,
      paddingRight: 24,
      paddingTop: 16,
      xScale,
      xDomain: chartDomainAttributes(this, 'x-min', 'x-max'),
      domain: chartDomainAttributes(this)
    })
    const { plot } = geometry

    const renderedSeries = series
      .map(item => ({
        ...item,
        data: geometry.points.filter(point => point.seriesId === item.id)
      }))
      .filter(item => item.data.length > 0)

    if (geometry.points.length === 0) {
      this.renderChartContent(chartEmptyStateHtml(this, chartLabels.empty))

      return
    }

    const marks = geometry.points
      .map(point => {
        const context = `${point.xLabel ?? this.categoryFormatter(point.x)} · ${point.seriesLabel}: ${point.label ?? this.valueFormatter(point.y ?? 0)}`
        const attributes = this.datumAttributes(createLumenChartDatumActivation(point.seriesId, point), context)

        if (
          point.xCoordinate < plot.left ||
          point.xCoordinate > plot.right ||
          point.yCoordinate < plot.top ||
          point.yCoordinate > plot.bottom
        )
          return ''

        return attributes
          ? `<circle class="ui-chart__datum-hit"${attributes} cx="${point.xCoordinate}" cy="${point.yCoordinate}" r="${Math.max(10, point.radius)}"></circle>`
          : ''
      })
      .join('')

    this.renderChartContent(
      [
        chartHeaderHtml(this),
        chartSummaryHtml(this, renderedSeries, chartLabels),
        chartBooleanAttribute(this, 'show-legend', series.length > 1) ? chartLegendHtml(series, chartLabels) : '',
        scatterPlotHtml(
          geometry,
          this.referenceItems,
          xScale,
          plotId,
          this.categoryFormatter,
          this.valueFormatter,
          chartLabels,
          marks
        ),
        chartBooleanAttribute(this, 'show-table', true)
          ? scatterDataTableHtml(geometry.points, this.categoryFormatter, this.valueFormatter, chartLabels)
          : '',
        chartCaptionHtml(this)
      ].join('')
    )
  }
}

class LumenScatterChartRegisteredElement extends LumenScatterChartBehaviorElement {
  static override config = { ...chartElementConfigs.ScatterChart, observedAttributes: observedAttributeNames }
}

class LumenComboChartBehaviorElement extends LumenDataChartBehaviorElement {
  protected renderChart() {
    const chartLabels = chartLabelsFor(this)

    const series = this.series.map(item => {
      const mark =
        'mark' in item && (item.mark === 'area' || item.mark === 'bar' || item.mark === 'line') ? item.mark : 'line'

      return { ...item, mark }
    })

    if (!hasLumenChartData(series)) {
      this.renderChartContent(chartEmptyStateHtml(this, chartLabels.empty))

      return
    }

    const { width, height } = resolveLumenChartSize(
      { width: chartNumberAttribute(this, 'width'), height: chartNumberAttribute(this, 'height') },
      { height: 320 }
    )
    const padding = 44
    const categories = getLumenChartCategories(series)

    const aligned = series.map(item => ({
      ...item,
      data: alignLumenChartSeries(item, categories).data
    }))

    const domain = getLumenChartAxisDomain(aligned.flatMap(item => item.data.map(datum => datum.y)))

    const bars = aligned.filter(item => item.mark === 'bar')
    const lines = aligned.filter(item => item.mark !== 'bar')
    const axisLocale = chartLocaleFor(this)
    const barGeometry = createLumenBarGeometry(bars.length > 0 ? bars : aligned, {
      domain,
      height,
      width,
      axisFontSize: 22,
      ...(this.customValueFormatter ? { formatValue: this.customValueFormatter } : {}),
      ...(axisLocale ? { locale: axisLocale } : {})
    })

    const categoryPositions = new Map(
      barGeometry.categories.map(category => [`${typeof category.category}:${String(category.category)}`, category.x])
    )

    const drawableWidth = width - padding * 2

    const alignComboLineDatum = (datum: LumenChartSeries['data'][number]) => {
      if (bars.length === 0) return datum

      return {
        ...datum,
        x: ((categoryPositions.get(`${typeof datum.x}:${String(datum.x)}`) ?? padding) - padding) / drawableWidth
      }
    }

    const lineGeometryOptions = {
      domain,
      height,
      padding,
      width,
      ...(bars.length === 0
        ? {
            paddingLeft: barGeometry.margin.left,
            paddingRight: barGeometry.margin.right,
            paddingTop: barGeometry.margin.top,
            paddingBottom: barGeometry.margin.bottom
          }
        : {
            paddingBottom: barGeometry.margin.bottom,
            paddingTop: barGeometry.margin.top,
            xDomain: { max: 1, min: 0 },
            xScale: 'linear' as const
          })
    }

    const margin = barGeometry.margin

    const formatCategory = this.categoryFormatter
    const ticks = getLumenChartTicks(domain)

    const tickLabels = formatLumenChartTicks(ticks, {
      formatValue: this.customValueFormatter,
      locale: chartLocaleFor(this)
    })

    const axes = chartAxesHtml(
      {
        categoryTicks: getLumenChartCategoryTicks(
          categories.map(category => getLumenChartCategoryLabel(series, category, formatCategory)),
          {
            bounds: { end: width, start: 0 },
            maximumFontSize: 22,
            start: margin.left,
            end: width - margin.right,
            ...(bars.length > 0 ? { positions: barGeometry.categories.map(category => category.x) } : {})
          }
        ),
        height,
        left: margin.left,
        right: width - margin.right,
        tickLabels,
        ticks,
        y: tick => scaleLumenChartValue(tick, domain, height - margin.bottom, margin.top)
      },
      12
    )

    const barMarks = barGeometry.marks
      .filter(mark => bars.some(item => item.id === mark.seriesId))
      .map(mark => {
        const datum = aligned.find(item => item.id === mark.seriesId)?.data.find(item => item.x === mark.category)
        const context = `${getLumenChartCategoryLabel(series, mark.category, this.detailCategoryFormatter, 'detail')} · ${mark.seriesLabel}: ${this.valueFormatter(mark.value)}`

        const attributes = this.datumAttributes(
          datum ? createLumenChartDatumActivation(mark.seriesId, datum) : null,
          context
        )

        return [
          attributes
            ? `<rect class="ui-chart__datum-hit"${attributes} x="${mark.x}" y="${mark.y - (mark.height === 0 ? 6 : 0)}" width="${Math.max(12, mark.width)}" height="${Math.max(12, mark.height)}"></rect>`
            : '',
          `<rect class="ui-chart-tone--${mark.tone}"${attributes} height="${mark.height}"`,
          ` rx="4" width="${mark.width}" x="${mark.x}" y="${mark.y}">`,
          `<title>${escapeChartHtml(mark.seriesLabel)}: `,
          `${escapeChartHtml(this.valueFormatter(mark.value))}</title></rect>`
        ].join('')
      })
      .join('')

    const lineMarks = lines
      .map((item, index) => {
        const geometry = createLumenLineGeometry(item.data.map(alignComboLineDatum), lineGeometryOptions)

        const tone = resolveLumenChartTone(item.tone, index + bars.length)

        const areas =
          item.mark === 'area'
            ? geometry.areaPaths.map(path => `<path class="ui-line-chart__area" d="${path}"></path>`).join('')
            : ''

        const points = geometry.points
          .map(point => {
            const datum = item.data.find(candidate => alignComboLineDatum(candidate).x === point.x)
            const context = `${datum ? getLumenChartCategoryLabel(series, datum.x, this.detailCategoryFormatter, 'detail') : point.x} · ${item.label}: ${this.valueFormatter(point.y ?? 0)}`
            const attributes = this.datumAttributes(
              datum ? createLumenChartDatumActivation(item.id, datum) : null,
              context
            )
            const hit = attributes
              ? `<circle class="ui-chart__datum-hit"${attributes} cx="${point.xCoordinate}" cy="${point.yCoordinate}" r="10"></circle>`
              : ''

            return `<circle class="ui-line-chart__point" cx="${point.xCoordinate}" cy="${point.yCoordinate}" r="3.5"></circle>${hit}`
          })
          .join('')

        return `<g class="ui-line-chart__series ui-chart-tone--${tone}">${areas}<path class="ui-line-chart__line"${item.dash ? ` data-ui-chart-dash="${escapeChartHtml(item.dash)}"` : ''} d="${geometry.path}"></path>${points}</g>`
      })
      .join('')

    this.renderChartContent(
      [
        chartHeaderHtml(this),
        chartSummaryHtml(this, series, chartLabels),
        chartBooleanAttribute(this, 'show-legend', true) ? chartLegendHtml(series, chartLabels) : '',
        `<div class="ui-chart__plot" role="region" tabindex="0" aria-label="${escapeChartHtml(chartLabels.chartData)}"><svg aria-hidden="true" style="--ui-chart-viewbox-width: ${width}" viewBox="0 0 ${width} ${height}">`,
        `${axes}<g class="ui-bar-chart__marks">${barMarks}</g>${lineMarks}</svg></div>`,
        chartBooleanAttribute(this, 'show-table', true)
          ? chartDataTableHtml(categories, series, this.categoryFormatter, this.valueFormatter, chartLabels)
          : '',
        chartCaptionHtml(this)
      ].join('')
    )
  }

  protected override parseSeriesAttribute(value: string | null): readonly LumenComboSeries[] {
    return parseComboChartSeries(value)
  }
}

abstract class LumenStructuredChartBehaviorElement extends LumenDatumChartElement {
  #connected = false
  #valueFormatter: ((value: number) => string) | undefined

  get valueFormatter(): (value: number) => string {
    return this.#valueFormatter ?? String
  }

  set valueFormatter(value: (value: number) => string) {
    this.#valueFormatter = value

    if (this.isConnected) this.renderChart()
  }

  /** Only a consumer formatter replaces the core's grouped, locale-aware value-axis ticks. */
  protected get customValueFormatter(): ((value: number) => string) | undefined {
    return this.#valueFormatter
  }

  override connectedCallback() {
    super.connectedCallback()

    this.#connected = true

    this.renderChart()
  }

  override attributeChangedCallback() {
    super.attributeChangedCallback()

    // Upgrade delivers initial attributes before connectedCallback, even when isConnected is true.
    if (this.#connected && this.isConnected) this.renderChart()
  }

  override disconnectedCallback() {
    this.#connected = false

    super.disconnectedCallback()
  }

  protected abstract override renderChart(): void
}

class LumenHeatmapBehaviorElement extends LumenStructuredChartBehaviorElement {
  protected renderChart() {
    const labels = chartLabelsFor(this)
    const colorScale = this.getAttribute('color-scale') === 'diverging' ? 'diverging' : 'sequential'
    const midpoint = Number(this.getAttribute('midpoint') ?? 0)
    const geometry = createLumenHeatmapModel(parseHeatmapData(this.getAttribute('data')), {
      colorScale,
      midpoint,
      domain: chartDomainAttributes(this)
    })
    const available = geometry.cells.filter(cell => cell.value !== null && Number.isFinite(cell.value))

    const axis =
      geometry.xTicks
        .map(
          tick =>
            `<text text-anchor="${tick.textAnchor}" x="${tick.position}" y="298">${escapeChartHtml(tick.label)}</text>`
        )
        .join('') +
      geometry.yTicks
        .map(
          tick =>
            `<text class="ui-heatmap__row-label" text-anchor="end" dominant-baseline="middle" x="108" y="${tick.position}">${escapeChartHtml(tick.label)}</text>`
        )
        .join('')

    const cells = geometry.cells
      .map(cell => {
        const missing = cell.value === null || !Number.isFinite(cell.value)
        const color = getLumenHeatmapColor(cell.value, geometry.domain, colorScale, geometry.midpoint)
        const context = `${cell.xLabel ?? cell.x} · ${cell.yLabel ?? cell.y}: ${cell.label ?? (missing ? labels.notAvailable : this.valueFormatter(cell.value ?? 0))}`
        const attributes = this.datumAttributes(createLumenHeatmapDatumActivation(cell), context)

        return `<g><rect${attributes} height="${Math.max(0, cell.height - 2)}" width="${Math.max(0, cell.width - 2)}" x="${cell.xCoordinate + 1}" y="${cell.yCoordinate + 1}" style="fill:${color}"><title>${escapeChartHtml(cell.xLabel ?? cell.x)} · ${escapeChartHtml(cell.yLabel ?? cell.y)}: ${escapeChartHtml(missing ? labels.notAvailable : (cell.label ?? this.valueFormatter(cell.value ?? 0)))}</title></rect>${missing ? `<text class="ui-heatmap__missing" text-anchor="middle" dominant-baseline="middle" x="${cell.xCoordinate + cell.width / 2}" y="${cell.yCoordinate + cell.height / 2}">×</text>` : ''}</g>`
      })
      .join('')

    const summary = this.getAttribute('summary') ?? labels.formatHeatmapSummary(available.length)
    const empty =
      available.length === 0 ? `<p class="ui-chart__empty" role="status">${escapeChartHtml(labels.empty)}</p>` : ''
    const plot =
      geometry.cells.length === 0
        ? ''
        : `<div class="ui-chart__plot" role="region" tabindex="0" aria-label="${escapeChartHtml(labels.chartData)}"><svg aria-hidden="true" style="--ui-chart-viewbox-width: 640" viewBox="0 0 640 320"><g class="ui-chart__axis-labels">${axis}</g><g class="ui-heatmap__cells">${cells}</g></svg></div>`
    const legend =
      geometry.cells.length > 0 && chartBooleanAttribute(this, 'show-legend', true)
        ? `<div class="ui-heatmap__legend" aria-label="${escapeChartHtml(labels.chartLegend)}"><span>${escapeChartHtml(this.valueFormatter(geometry.domain.min))}</span><span style="background:${geometry.legendBackground}" class="ui-heatmap__scale">${colorScale === 'diverging' ? `<span style="left:${geometry.midpointPercent}%">${escapeChartHtml(this.valueFormatter(geometry.midpoint))}</span>` : ''}</span><span>${escapeChartHtml(this.valueFormatter(geometry.domain.max))}</span><span><span aria-hidden="true">×</span> ${escapeChartHtml(labels.notAvailable)}</span></div>`
        : ''
    const table = chartBooleanAttribute(this, 'show-table', true)
      ? heatmapDataTableHtml(geometry.cells, labels, this.valueFormatter)
      : ''

    this.renderChartContent(
      `${chartHeaderHtml(this)}<p class="ui-sr-only" data-ui-chart-summary>${escapeChartHtml(summary)}</p>${empty}${plot}${legend}${table}${chartCaptionHtml(this)}`
    )
  }
}

class LumenWaterfallChartBehaviorElement extends LumenStructuredChartBehaviorElement {
  #data: readonly LumenWaterfallDatum[] | undefined
  get data(): readonly LumenWaterfallDatum[] {
    return this.#data ?? parseWaterfallData(this.getAttribute('data'))
  }

  set data(value: readonly LumenWaterfallDatum[]) {
    this.#data = value

    this.renderChart()
  }

  protected renderChart() {
    const labels = chartLabelsFor(this)
    const customValueFormatter = this.customValueFormatter
    const locale = chartLocaleFor(this)

    const model = createLumenWaterfallGeometry(this.data, {
      ...(customValueFormatter ? { formatValue: customValueFormatter } : {}),
      ...(locale ? { locale } : {})
    })

    this.innerHTML =
      chartHeaderHtml(this) +
      intervalChartHtml(
        model,
        labels,
        this.valueFormatter,
        this.valueFormatter,
        this.getAttribute('value-label') ?? labels.value,
        chartBooleanAttribute(this, 'show-table', true),
        this.getAttribute('summary')
      ) +
      chartCaptionHtml(this)
  }
}

abstract class LumenExpandedChartElement extends LumenStructuredChartBehaviorElement {
  #labels: Partial<LumenChartLabels> = {}
  get labels(): Partial<LumenChartLabels> {
    return this.#labels
  }

  set labels(value: Partial<LumenChartLabels>) {
    this.#labels = value

    if (this.isConnected) this.renderChart()
  }

  protected get chartLabels(): Readonly<LumenChartLabels> {
    return { ...chartLabelsFor(this), ...this.#labels }
  }
}

export class LumenCalendarHeatmapElement extends LumenExpandedChartElement {
  static override config = { ...chartElementConfigs.CalendarHeatmap, observedAttributes: observedAttributeNames }
  #data: readonly LumenCalendarHeatmapDatum[] | undefined
  #dateFormatter: (date: string) => string = String
  #weekdayLabels: readonly string[] | undefined
  get data(): readonly LumenCalendarHeatmapDatum[] {
    return this.#data ?? parseCalendarHeatmapData(this.getAttribute('data'))
  }

  set data(value: readonly LumenCalendarHeatmapDatum[]) {
    this.#data = value

    if (this.isConnected) this.renderChart()
  }

  get dateFormatter(): (date: string) => string {
    return this.#dateFormatter
  }

  set dateFormatter(value: (date: string) => string) {
    this.#dateFormatter = value

    if (this.isConnected) this.renderChart()
  }

  get weekdayLabels(): readonly string[] {
    if (this.#weekdayLabels) return this.#weekdayLabels

    try {
      const parsed: unknown = JSON.parse(this.getAttribute('weekday-labels') ?? 'null')

      if (Array.isArray(parsed) && parsed.length === 7 && parsed.every((label: unknown) => typeof label === 'string'))
        return parsed
    } catch {
      /* Fall back to readable weekday labels. */
    }

    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  }

  set weekdayLabels(value: readonly string[]) {
    this.#weekdayLabels = value

    if (this.isConnected) this.renderChart()
  }

  get startDate(): string {
    return this.getAttribute('start-date') ?? ''
  }

  set startDate(value: string) {
    this.setAttribute('start-date', value)
  }

  get endDate(): string {
    return this.getAttribute('end-date') ?? ''
  }

  set endDate(value: string) {
    this.setAttribute('end-date', value)
  }

  get weekStartsOn(): 0 | 1 {
    return this.getAttribute('week-starts-on') === '1' ? 1 : 0
  }

  set weekStartsOn(value: 0 | 1) {
    this.setAttribute('week-starts-on', String(value))
  }

  protected renderChart() {
    this.innerHTML =
      chartHeaderHtml(this) +
      calendarHeatmapHtml(
        this,
        this.data,
        this.chartLabels,
        this.valueFormatter,
        this.dateFormatter,
        this.weekdayLabels
      ) +
      chartCaptionHtml(this)
  }
}
export class LumenFunnelChartElement extends LumenExpandedChartElement {
  static override config = { ...chartElementConfigs.FunnelChart, observedAttributes: observedAttributeNames }
  #data: readonly LumenFunnelDatum[] | undefined
  get data(): readonly LumenFunnelDatum[] {
    return this.#data ?? parseFunnelData(this.getAttribute('data'))
  }

  set data(value: readonly LumenFunnelDatum[]) {
    this.#data = value

    if (this.isConnected) this.renderChart()
  }

  protected renderChart() {
    this.innerHTML =
      chartHeaderHtml(this) +
      funnelChartHtml(this, this.data, this.chartLabels, this.valueFormatter) +
      chartCaptionHtml(this)
  }
}
export class LumenBoxPlotElement extends LumenExpandedChartElement {
  static override config = { ...chartElementConfigs.BoxPlot, observedAttributes: observedAttributeNames }
  #data: readonly LumenBoxPlotDatum[] | undefined
  #statisticLabels: Partial<LumenBoxPlotStatisticLabels> = {}
  get data(): readonly LumenBoxPlotDatum[] {
    return this.#data ?? parseBoxPlotData(this.getAttribute('data'))
  }

  set data(value: readonly LumenBoxPlotDatum[]) {
    this.#data = value

    if (this.isConnected) this.renderChart()
  }

  get statisticLabels(): Partial<LumenBoxPlotStatisticLabels> {
    return this.#statisticLabels
  }

  set statisticLabels(value: Partial<LumenBoxPlotStatisticLabels>) {
    this.#statisticLabels = value

    if (this.isConnected) this.renderChart()
  }

  protected renderChart() {
    const attributeLabels: Partial<LumenBoxPlotStatisticLabels> = {}

    for (const key of ['min', 'q1', 'median', 'q3', 'max', 'outliers'] as const) {
      const label = this.getAttribute(`${key}-label`)

      if (label !== null) attributeLabels[key] = label
    }

    this.innerHTML =
      chartHeaderHtml(this) +
      boxPlotHtml(this, this.data, this.chartLabels, this.valueFormatter, {
        ...attributeLabels,
        ...this.#statisticLabels
      }) +
      chartCaptionHtml(this)
  }
}

abstract class LumenComparisonChartElement extends LumenStructuredChartBehaviorElement {
  #comparisonData: readonly LumenComparisonDatum[] | undefined
  get data(): readonly LumenComparisonDatum[] {
    return this.#comparisonData ?? parseComparisonData(this.getAttribute('data'))
  }

  set data(value: readonly LumenComparisonDatum[]) {
    this.#comparisonData = value

    if (this.isConnected) this.renderChart()
  }

  protected renderChart() {
    this.innerHTML =
      chartHeaderHtml(this) +
      comparisonChartHtml(
        this,
        this.data,
        this.localName === 'lumen-dumbbell-chart',
        chartLabelsFor(this),
        this.valueFormatter
      ) +
      chartCaptionHtml(this)
  }
}

export class LumenLollipopChartElement extends LumenComparisonChartElement {
  static override config = { ...chartElementConfigs.LollipopChart, observedAttributes: observedAttributeNames }
}
export class LumenDumbbellChartElement extends LumenComparisonChartElement {
  static override config = { ...chartElementConfigs.DumbbellChart, observedAttributes: observedAttributeNames }
}

export class LumenBulletChartElement extends LumenStructuredChartBehaviorElement {
  static override config = { ...chartElementConfigs.BulletChart, observedAttributes: observedAttributeNames }

  #ranges: readonly LumenBulletRange[] | undefined

  get ranges(): readonly LumenBulletRange[] {
    return this.#ranges ?? parseBulletRanges(this.getAttribute('ranges'))
  }

  set ranges(value: readonly LumenBulletRange[]) {
    this.#ranges = value

    if (this.isConnected) this.renderChart()
  }

  get value(): number | null {
    return this.hasAttribute('value') ? bulletNumberAttribute(this, 'value') : null
  }

  set value(value: number | null) {
    if (value === null) this.removeAttribute('value')
    else this.setAttribute('value', String(value))
  }

  get target(): number {
    return bulletNumberAttribute(this, 'target')
  }

  set target(value: number) {
    this.setAttribute('target', String(value))
  }

  protected renderChart() {
    this.innerHTML =
      chartHeaderHtml(this, false) +
      bulletChartHtml(this, this.ranges, chartLabelsFor(this), this.valueFormatter) +
      chartCaptionHtml(this)
  }
}

class LumenHistogramBehaviorElement extends LumenStructuredChartBehaviorElement {
  #boundaryFormatter: ((value: number) => string) | undefined
  get boundaryFormatter(): (value: number) => string {
    return this.#boundaryFormatter ?? String
  }

  set boundaryFormatter(value: (value: number) => string) {
    this.#boundaryFormatter = value

    if (this.isConnected) this.renderChart()
  }

  #bins: readonly LumenHistogramBin[] | undefined
  get bins(): readonly LumenHistogramBin[] {
    return this.#bins ?? parseHistogramBins(this.getAttribute('bins'))
  }

  set bins(value: readonly LumenHistogramBin[]) {
    this.#bins = value

    this.renderChart()
  }

  protected renderChart() {
    const labels = chartLabelsFor(this)
    const frequency = this.getAttribute('frequency') === 'density' ? 'density' : 'count'
    const customBoundaryFormatter = this.#boundaryFormatter
    const customValueFormatter = this.customValueFormatter
    const locale = chartLocaleFor(this)

    const model = createLumenHistogramGeometry(this.bins, {
      frequency,
      ...(customBoundaryFormatter ? { formatBoundary: customBoundaryFormatter } : {}),
      ...(customValueFormatter ? { formatValue: customValueFormatter } : {}),
      ...(locale ? { locale } : {}),
      tone: lumenChartTones.find(tone => tone === this.getAttribute('tone')) ?? 'series-1'
    })

    this.innerHTML =
      chartHeaderHtml(this) +
      intervalChartHtml(
        model,
        labels,
        this.valueFormatter,
        model.formatBoundary,
        this.getAttribute('value-label') ?? (frequency === 'density' ? labels.density : labels.count),
        chartBooleanAttribute(this, 'show-table', true),
        this.getAttribute('summary')
      ) +
      chartCaptionHtml(this)
  }
}

class LumenRangeChartBehaviorElement extends LumenStructuredChartBehaviorElement {
  protected renderChart() {
    const chartLabels = chartLabelsFor(this)
    const data = parseRangeData(this.getAttribute('data'))
    const { width, height } = resolveLumenChartSize(
      { width: chartNumberAttribute(this, 'width'), height: chartNumberAttribute(this, 'height') },
      { height: 320 }
    )
    const axisLocale = chartLocaleFor(this)
    const geometry = createLumenRangeGeometry(data, {
      height,
      padding: 44,
      paddingRight: 24,
      paddingTop: 16,
      width,
      axisFontSize: 22,
      ...(this.customValueFormatter ? { formatValue: this.customValueFormatter } : {}),
      ...(axisLocale ? { locale: axisLocale } : {})
    })
    const { plot, ticks } = geometry

    const categoryTicks = getLumenChartCategoryTicks(
      geometry.points.map(point => String(point.xLabel ?? point.x)),
      {
        bounds: { end: width, start: 0 },
        maximumFontSize: 22,
        start: plot.left,
        end: plot.right,
        positions: geometry.points.map(point => point.xCoordinate)
      }
    )

    const axes = chartAxesHtml(
      {
        categoryTicks,
        height,
        left: plot.left,
        right: plot.right,
        tickLabels: formatLumenChartTicks(ticks, {
          formatValue: this.customValueFormatter,
          locale: chartLocaleFor(this)
        }),
        ticks,
        y: tick => scaleLumenChartValue(tick, geometry.domain, plot.bottom, plot.top)
      },
      12
    )

    const intervals = geometry.points
      .map(point => {
        const context = `${point.xLabel ?? point.x}: ${point.label ?? `${point.low ?? 0}–${point.high ?? 0}`}`
        const attributes = this.datumAttributes(createLumenRangeDatumActivation(point), context)

        return [
          attributes
            ? `<rect class="ui-chart__datum-hit"${attributes} x="${point.xCoordinate - 10}" y="${point.highCoordinate - (point.highCoordinate === point.lowCoordinate ? 10 : 0)}" width="20" height="${Math.max(20, point.lowCoordinate - point.highCoordinate)}"></rect>`
            : '',
          `<line class="ui-range-chart__interval"${attributes} x1="${point.xCoordinate}"`,
          ` x2="${point.xCoordinate}" y1="${point.highCoordinate}" y2="${point.lowCoordinate}">`,
          `<title>${escapeChartHtml(point.xLabel ?? point.x)}: `,
          `${escapeChartHtml(point.label ?? `${point.low ?? 0}–${point.high ?? 0}`)}</title></line>`
        ].join('')
      })
      .join('')

    const summary = this.getAttribute('summary') ?? chartLabels.formatRangeSummary(geometry.points.length)

    const plotHtml =
      geometry.points.length === 0
        ? `<p class="ui-chart__empty" role="status">${escapeChartHtml(chartLabels.empty)}</p>`
        : `<div class="ui-chart__plot" role="region" tabindex="0" aria-label="${escapeChartHtml(chartLabels.chartData)}"><svg aria-hidden="true" style="--ui-chart-viewbox-width: ${width}" viewBox="0 0 ${width} ${height}">${axes}<path class="ui-range-chart__area" d="${geometry.areaPath}"></path>${intervals}</svg></div>`

    const table = chartBooleanAttribute(this, 'show-table', true) ? rangeDataTableHtml(data, chartLabels) : ''

    this.renderChartContent(
      `${chartHeaderHtml(this)}<p class="ui-sr-only" data-ui-chart-summary>${escapeChartHtml(summary)}</p>${plotHtml}${table}${chartCaptionHtml(this)}`
    )
  }
}

const withObservedAttributes = (config: LumenElementConfig): LumenElementConfig => ({
  ...config,
  observedAttributes: observedAttributeNames
})

const createChartElementClass = (
  BaseElement: typeof LumenElement,
  config: LumenElementConfig
): LumenElementConstructor =>
  class extends BaseElement {
    static override config = withObservedAttributes(config)
  }

const chartElementClasses = {
  BarChart: createChartElementClass(LumenBarChartBehaviorElement, chartElementConfigs.BarChart),
  BoxPlot: LumenBoxPlotElement,
  BulletChart: LumenBulletChartElement,
  CalendarHeatmap: LumenCalendarHeatmapElement,
  ComboChart: createChartElementClass(LumenComboChartBehaviorElement, chartElementConfigs.ComboChart),
  DumbbellChart: LumenDumbbellChartElement,
  FunnelChart: LumenFunnelChartElement,
  Heatmap: createChartElementClass(LumenHeatmapBehaviorElement, chartElementConfigs.Heatmap),
  Histogram: createChartElementClass(LumenHistogramBehaviorElement, chartElementConfigs.Histogram),
  LineChart: createChartElementClass(LumenLineChartBehaviorElement, chartElementConfigs.LineChart),
  LollipopChart: LumenLollipopChartElement,
  PieChart: createChartElementClass(LumenPieChartBehaviorElement, chartElementConfigs.PieChart),
  RangeChart: createChartElementClass(LumenRangeChartBehaviorElement, chartElementConfigs.RangeChart),
  ScatterChart: LumenScatterChartRegisteredElement,
  Sparkline: createChartElementClass(LumenSparklineBehaviorElement, chartElementConfigs.Sparkline),
  WaterfallChart: createChartElementClass(LumenWaterfallChartBehaviorElement, chartElementConfigs.WaterfallChart)
} as const satisfies Record<LumenChartElementName, LumenElementConstructor>

/** Each chart element's tag name and constructor. */
export const lumenChartElementDefinitions = lumenChartElementNames.map(
  name => [chartElementConfigs[name].tagName, chartElementClasses[name]] as const
)

const isChartElementNameList = (
  value: LumenCustomElementRegistry | readonly LumenChartElementName[] | undefined
): value is readonly LumenChartElementName[] => Array.isArray(value)

/**
 * Registers chart elements at once. `defineLumenElements` loads this module when it registers a
 * chart, so call this only to have chart tags defined before a script sets their data.
 */
export const defineLumenChartElements = (
  componentNamesOrRegistry?: LumenCustomElementRegistry | readonly LumenChartElementName[],
  suppliedRegistry?: LumenCustomElementRegistry
): void => {
  const componentNames = isChartElementNameList(componentNamesOrRegistry)
    ? componentNamesOrRegistry
    : lumenChartElementNames

  const registry =
    (isChartElementNameList(componentNamesOrRegistry) ? suppliedRegistry : componentNamesOrRegistry) ??
    (typeof customElements === 'undefined' ? undefined : customElements)

  if (!registry) return

  for (const componentName of componentNames) {
    if (!isLumenChartElementName(componentName)) {
      throw new TypeError(`Unknown Lumen chart component name: ${String(componentName)}`)
    }

    const { tagName } = chartElementConfigs[componentName]

    if (!registry.get(tagName)) registry.define(tagName, chartElementClasses[componentName])
  }
}

export const LumenBarChartElement = chartElementClasses.BarChart
export const LumenComboChartElement = chartElementClasses.ComboChart
export const LumenHeatmapElement = chartElementClasses.Heatmap
export const LumenHistogramElement = chartElementClasses.Histogram
export const LumenLineChartElement = chartElementClasses.LineChart
export const LumenPieChartElement = chartElementClasses.PieChart
export const LumenRangeChartElement = chartElementClasses.RangeChart
export const LumenScatterChartElement = LumenScatterChartRegisteredElement
export const LumenSparklineElement = chartElementClasses.Sparkline
export const LumenWaterfallChartElement = chartElementClasses.WaterfallChart
