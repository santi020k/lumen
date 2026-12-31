import {
  type LumenChartLabels,
  type LumenChartTone,
  lumenChartTones,
  resolveLumenChartLabels,
  resolveLumenChartTone
} from '@santi020k/lumen-core/charts'
import {
  createColorScale,
  createLumenSlopeModel,
  createLumenWaffleModel,
  createRadarGeometry,
  createTreemapLayout,
  defaultSummaryFormat,
  filterLumenDataLegendItems,
  formatLumenSummaryPercent,
  type LumenColorScaleStop,
  type LumenDataLegendItem,
  type LumenSlopeDatum,
  type LumenSlopeDomain,
  type LumenSummaryDatum,
  type LumenWaffleDatum,
  lumenWaffleCellCount,
  radialReading
} from '@santi020k/lumen-core/summary-charts'
import type { ReactElement } from 'react'
import { Platform, Text, type TextStyle, View, type ViewProps } from 'react-native'
import { Circle, Defs, Line, LinearGradient, Path, Polygon, Rect, Stop, Svg, Text as SvgText } from 'react-native-svg'

import { useLumenChartId } from './chart-layout.js'
import { resolveLumenHiddenSvgProps } from './hidden-svg.js'
import { mixLumenColors, resolveLumenFontFamilyStyle } from './recipes.js'
import { LumenStat, type LumenStatTrend } from './structured-components.js'
import { useLumenTheme } from './theme-context.js'

export type {
  LumenColorScaleStop,
  LumenDataLegendItem,
  LumenSlopeDatum,
  LumenSlopeDomain,
  LumenSummaryDatum,
  LumenWaffleDatum
} from '@santi020k/lumen-core/summary-charts'

type LumenSummaryTheme = ReturnType<typeof useLumenTheme>

const isTone = (value: unknown): value is LumenChartTone =>
  typeof value === 'string' && lumenChartTones.some(tone => tone === value)

/**
 * Native color for a chart tone. Matches the web summary charts: series tones read the chart palette,
 * status tones read the semantic roles, and `neutral` uses `ink-soft`. Unknown tones fall back by index.
 */
const resolveLumenSummaryToneColor = (
  theme: LumenSummaryTheme,
  tone: LumenChartTone | undefined,
  index = 0
): string => {
  const resolved = resolveLumenChartTone(isTone(tone) ? tone : undefined, index)

  if (resolved === 'neutral') return theme.colors.inkSoft
  if (
    resolved === 'brand' ||
    resolved === 'accent' ||
    resolved === 'success' ||
    resolved === 'warning' ||
    resolved === 'danger'
  ) {
    return theme.colors[resolved]
  }

  const series = [
    theme.chartColors.series1,
    theme.chartColors.series2,
    theme.chartColors.series3,
    theme.chartColors.series4,
    theme.chartColors.series5,
    theme.chartColors.series6,
    theme.chartColors.series7,
    theme.chartColors.series8
  ]

  return series[Number.parseInt(resolved.slice('series-'.length), 10) - 1] ?? theme.chartColors.series1
}

const hasLabel = (value: unknown): value is { label: string } =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'label') === 'string'

/**
 * Builds one stable React key per labelled row. Repeated labels get their occurrence number as a
 * prefix (`1:Sales`, `2:Sales`); the number ends at the first colon, so keys never collide.
 */
const withLabelKeys = <Row extends { label: string }>(rows: readonly Row[]): { key: string; row: Row }[] => {
  const seen = new Map<string, number>()

  return rows.map(row => {
    const occurrence = (seen.get(row.label) ?? 0) + 1

    seen.set(row.label, occurrence)

    return { key: `${occurrence}:${row.label}`, row }
  })
}

/** Keeps the radar and treemap engines away from rows that are not objects with a label. */
const readSummaryData = (data: unknown): LumenSummaryDatum[] | null => {
  if (data === undefined || data === null) return []
  if (!Array.isArray(data)) return null

  const entries: readonly unknown[] = data
  const rows: LumenSummaryDatum[] = []

  for (const entry of entries) {
    if (!hasLabel(entry)) return null

    const value: unknown = Reflect.get(entry, 'value')

    rows.push({ label: entry.label, value: typeof value === 'number' ? value : Number.NaN })
  }

  return rows
}

const readColorStops = (stops: unknown): LumenColorScaleStop[] => {
  if (!Array.isArray(stops)) return []

  const entries: readonly unknown[] = stops
  const rows: LumenColorScaleStop[] = []

  for (const entry of entries) {
    if (!hasLabel(entry)) return []

    const color: unknown = Reflect.get(entry, 'color')

    // A missing color stays in the list as an empty string so the scale reports invalid input.
    rows.push({ label: entry.label, color: typeof color === 'string' ? color : '' })
  }

  return rows
}

const useSummaryText = () => {
  const theme = useLumenTheme()
  const font = resolveLumenFontFamilyStyle(theme, Platform.OS)

  return {
    theme,
    font,
    hidden: resolveLumenHiddenSvgProps(Platform.OS),
    svgFont: theme.fontFamilies.sans.join(', '),
    title: { color: theme.colors.ink, fontSize: theme.fontSizes.md, fontWeight: '600', ...font } satisfies TextStyle,
    body: { color: theme.colors.inkSoft, fontSize: theme.fontSizes.sm, ...font } satisfies TextStyle,
    muted: { color: theme.colors.inkMuted, fontSize: theme.fontSizes.sm, ...font } satisfies TextStyle,
    value: {
      color: theme.colors.ink,
      fontSize: theme.fontSizes.sm,
      fontVariant: ['tabular-nums'],
      fontWeight: '600',
      ...font
    } satisfies TextStyle
  }
}

type LumenSummaryText = ReturnType<typeof useSummaryText>

const SummaryHeader = ({
  description,
  label,
  text
}: {
  description: string | undefined
  label: string
  text: LumenSummaryText
}): ReactElement => (
  <View style={{ gap: text.theme.spacing.xs }}>
    <Text accessibilityRole="header" style={text.title}>
      {label}
    </Text>
    {description ? <Text style={text.muted}>{description}</Text> : null}
  </View>
)

/** Empty and invalid states announce politely and keep a visible message. */
const SummaryStatus = ({ message, text }: { message: string; text: LumenSummaryText }): ReactElement => (
  <View
    accessibilityLiveRegion="polite"
    style={{
      borderColor: text.theme.colors.line,
      borderRadius: text.theme.radii.md,
      borderStyle: 'dashed',
      borderWidth: 1,
      padding: text.theme.spacing.lg
    }}
  >
    <Text style={[text.muted, { textAlign: 'center' }]}>{message}</Text>
  </View>
)

const figureStyle = (theme: LumenSummaryTheme) => ({ gap: theme.spacing.md, minWidth: 0 })

// ---------------------------------------------------------------------------------------------
// DataLegend

export interface LumenDataLegendProps extends Omit<ViewProps, 'children'> {
  /** Accessible name of the legend list, such as "Traffic sources". */
  label: string
  /** Entries in display order. Each shows a color swatch, its visible label and its value. */
  data: readonly LumenDataLegendItem[]
  /** Formats numeric values. Strings render as given; null and non-finite numbers show `labels.notAvailable`. */
  formatValue?: (value: number) => string
  /** Lays entries out in a row that wraps, or as a stacked list. Defaults to `vertical`. */
  orientation?: 'horizontal' | 'vertical'
  labels?: Partial<LumenChartLabels>
}

/** A list of color swatches with visible labels and values. Renders nothing without labeled entries. */
export const LumenDataLegend = ({
  label,
  data,
  formatValue = String,
  orientation = 'vertical',
  labels,
  style,
  ...props
}: LumenDataLegendProps): ReactElement | null => {
  const text = useSummaryText()
  const { theme } = text
  const copy = resolveLumenChartLabels(labels)
  const items = filterLumenDataLegendItems(data)
  const horizontal = orientation === 'horizontal'

  if (items.length === 0) return null

  const format = (value: LumenDataLegendItem['value']): string => {
    if (typeof value === 'string') return value.trim() === '' ? copy.notAvailable : value
    if (typeof value === 'number' && Number.isFinite(value)) return formatValue(value)

    return copy.notAvailable
  }

  return (
    <View
      {...props}
      accessibilityLabel={label}
      role="list"
      style={[
        horizontal ? { columnGap: theme.spacing.lg, flexDirection: 'row', flexWrap: 'wrap', rowGap: 6 } : { gap: 6 },
        style
      ]}
    >
      {withLabelKeys(items).map(({ key, row: item }, index) => {
        const value = format(item.value)

        return (
          <View
            accessible
            accessibilityLabel={`${item.label}: ${value}`}
            key={key}
            role="listitem"
            style={{ alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm, minWidth: 0 }}
          >
            <View
              style={
                item.muted
                  ? {
                      backgroundColor: theme.colors.surfaceMuted,
                      borderColor: theme.colors.line,
                      borderRadius: 3,
                      borderWidth: 1,
                      height: 12,
                      width: 12
                    }
                  : {
                      backgroundColor: resolveLumenSummaryToneColor(theme, item.tone, index),
                      borderRadius: 3,
                      height: 12,
                      width: 12
                    }
              }
            />
            <Text style={[text.body, horizontal ? { flexShrink: 1 } : { flex: 1 }]}>{item.label}</Text>
            <Text style={text.value}>{value}</Text>
          </View>
        )
      })}
    </View>
  )
}

// ---------------------------------------------------------------------------------------------
// WaffleChart

export interface LumenWaffleChartProps extends Omit<ViewProps, 'children'> {
  /** Visible chart title and accessible name of the grid. */
  label: string
  /**
   * Parts of the whole. Values must be finite and non-negative. Each part receives whole cells out
   * of 100 with the largest remainder method, so the cells always add up to the filled share.
   */
  data: readonly LumenWaffleDatum[]
  /** Whole the values belong to. Defaults to their sum; a larger total leaves cells unfilled. */
  total?: number
  /** Optional text shown under the title. */
  description?: string
  /** Formats each value in the legend. The share of the total follows in parentheses. */
  formatValue?: (value: number) => string
  /** Visible name for the unfilled share when `total` exceeds the sum of the values. */
  remainderLabel?: string
  /** Shows the legend with visible labels, values and shares. Defaults to true. */
  showLegend?: boolean
  labels?: Partial<LumenChartLabels>
}

const waffleGap = 1.2
const waffleCell = (100 - waffleGap * 9) / 10

/** A ten by ten grid where each cell is one percent of the whole. */
export const LumenWaffleChart = ({
  label,
  data,
  total,
  description,
  formatValue = String,
  remainderLabel = 'Remaining',
  showLegend = true,
  labels,
  style,
  ...props
}: LumenWaffleChartProps): ReactElement => {
  const text = useSummaryText()
  const { theme } = text
  const copy = resolveLumenChartLabels(labels)
  const model = createLumenWaffleModel(data, total === undefined ? {} : { total })
  const describe = (value: number, share: number): string =>
    `${formatValue(value)} (${formatLumenSummaryPercent(share)})`
  const remainderValue = model.total - model.rows.reduce((sum, row) => sum + row.value, 0)
  const legend: LumenDataLegendItem[] = [
    ...model.rows.map(row => ({ label: row.label, value: describe(row.value, row.share), tone: row.tone })),
    ...(model.unfilled > 0 && remainderValue > 0
      ? [{ label: remainderLabel, value: describe(remainderValue, remainderValue / model.total), muted: true }]
      : [])
  ]
  const summary = legend.map(entry => `${entry.label}: ${String(entry.value)}`).join('; ')
  const cells: { color: string | null; key: number }[] = []

  model.rows.forEach((row, index) => {
    const color = resolveLumenSummaryToneColor(theme, row.tone, index)

    for (let cell = 0; cell < row.cells; cell += 1) cells.push({ color, key: cells.length })
  })
  while (cells.length < lumenWaffleCellCount) cells.push({ color: null, key: cells.length })

  return (
    <View {...props} style={[figureStyle(theme), style]}>
      <SummaryHeader description={description} label={label} text={text} />
      {!model.valid || model.empty ? (
        <SummaryStatus message={model.valid ? copy.empty : copy.invalidData} text={text} />
      ) : (
        <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.lg }}>
          <View
            accessible
            accessibilityLabel={`${label}. ${summary}`}
            accessibilityRole="image"
            style={{ aspectRatio: 1, flexBasis: 160, flexGrow: 1, maxWidth: 256 }}
          >
            <Svg {...text.hidden} height="100%" viewBox="0 0 100 100" width="100%">
              {cells.map(cell => (
                <Rect
                  fill={cell.color ?? theme.colors.surfaceMuted}
                  height={waffleCell}
                  key={cell.key}
                  rx={0.9}
                  {...(cell.color ? {} : { stroke: theme.colors.line, strokeWidth: 0.4 })}
                  width={waffleCell}
                  x={(cell.key % 10) * (waffleCell + waffleGap)}
                  y={Math.floor(cell.key / 10) * (waffleCell + waffleGap)}
                />
              ))}
            </Svg>
          </View>
          {showLegend ? (
            <LumenDataLegend
              data={legend}
              label={`${label}: ${copy.chartLegend}`}
              labels={copy}
              style={{ flexBasis: 200, flexGrow: 1 }}
            />
          ) : null}
        </View>
      )}
    </View>
  )
}

// ---------------------------------------------------------------------------------------------
// SlopeChart

export interface LumenSlopeChartProps extends Omit<ViewProps, 'children'> {
  /** Visible chart title and accessible name of the plot. */
  label: string
  /**
   * One row per category with its before and after values. Both columns share one domain so their
   * slopes compare honestly. Use null for a missing value; non-finite numbers make the data invalid.
   */
  data: readonly LumenSlopeDatum[]
  /** Fixed shared domain. Omitted bounds come from the data; a domain that clips a value is invalid. */
  domain?: Partial<LumenSlopeDomain>
  description?: string
  /** Visible heading of the first column. */
  beforeLabel?: string
  /** Visible heading of the second column. */
  afterLabel?: string
  formatValue?: (value: number) => string
  /** Shows the legend with visible labels and before and after values. Defaults to true. */
  showLegend?: boolean
  labels?: Partial<LumenChartLabels>
}

const slope = { gutter: 40, height: 180, left: 52, right: 228, top: 28, bottom: 168, width: 240 } as const

/** Before and after values for each category, joined by a line on one shared scale. */
export const LumenSlopeChart = ({
  label,
  data,
  domain,
  description,
  beforeLabel = 'Before',
  afterLabel = 'After',
  formatValue = String,
  showLegend = true,
  labels,
  style,
  ...props
}: LumenSlopeChartProps): ReactElement => {
  const text = useSummaryText()
  const { theme } = text
  const copy = resolveLumenChartLabels(labels)
  const model = createLumenSlopeModel(data, domain === undefined ? {} : { domain })
  const format = (value: number | null): string => (value === null ? copy.notAvailable : formatValue(value))
  const legend = model.rows.map(row => ({
    label: row.label,
    value: `${format(row.before)} → ${format(row.after)}`,
    tone: row.tone
  }))
  const summary = model.rows
    .map(row => `${row.label}: ${beforeLabel} ${format(row.before)}, ${afterLabel} ${format(row.after)}`)
    .join('; ')
  const rowEntries = withLabelKeys(model.rows)
  const y = (position: number): number => slope.top + position * (slope.bottom - slope.top)
  const caption = { fill: theme.colors.inkSoft, fontFamily: text.svgFont, fontSize: 10, fontWeight: '600' } as const

  return (
    <View {...props} style={[figureStyle(theme), style]}>
      <SummaryHeader description={description} label={label} text={text} />
      {!model.valid || model.empty ? (
        <SummaryStatus message={model.valid ? copy.empty : copy.invalidData} text={text} />
      ) : (
        <View style={{ alignItems: 'flex-start', flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.lg }}>
          <View
            accessible
            accessibilityLabel={`${label}. ${summary}`}
            accessibilityRole="image"
            style={{ aspectRatio: slope.width / slope.height, flexBasis: 200, flexGrow: 1, maxWidth: 320 }}
          >
            <Svg {...text.hidden} height="100%" viewBox={`0 0 ${slope.width} ${slope.height}`} width="100%">
              <SvgText {...caption} textAnchor="start" x={slope.left - 4} y={12}>
                {beforeLabel}
              </SvgText>
              <SvgText {...caption} textAnchor="end" x={slope.right + 4} y={12}>
                {afterLabel}
              </SvgText>
              <SvgText
                fill={theme.colors.inkMuted}
                fontFamily={text.svgFont}
                fontSize={10}
                textAnchor="end"
                x={slope.gutter}
                y={slope.top + 4}
              >
                {formatValue(model.domain.max)}
              </SvgText>
              <SvgText
                fill={theme.colors.inkMuted}
                fontFamily={text.svgFont}
                fontSize={10}
                textAnchor="end"
                x={slope.gutter}
                y={slope.bottom + 4}
              >
                {formatValue(model.domain.min)}
              </SvgText>
              <Line
                stroke={theme.colors.line}
                strokeWidth={1}
                x1={slope.left}
                x2={slope.left}
                y1={slope.top}
                y2={slope.bottom}
              />
              <Line
                stroke={theme.colors.line}
                strokeWidth={1}
                x1={slope.right}
                x2={slope.right}
                y1={slope.top}
                y2={slope.bottom}
              />
              {rowEntries.map(({ key, row }, index) => {
                const color = resolveLumenSummaryToneColor(theme, row.tone, index)

                return row.beforePosition !== null && row.afterPosition !== null ? (
                  <Line
                    key={`line-${key}`}
                    stroke={color}
                    strokeLinecap="round"
                    strokeWidth={2}
                    x1={slope.left}
                    x2={slope.right}
                    y1={y(row.beforePosition)}
                    y2={y(row.afterPosition)}
                  />
                ) : null
              })}
              {rowEntries.flatMap(({ key, row }, index) => {
                const color = resolveLumenSummaryToneColor(theme, row.tone, index)
                const dot = (x: number, position: number, side: string): ReactElement => (
                  <Circle
                    cx={x}
                    cy={y(position)}
                    fill={color}
                    key={`${side}-${key}`}
                    r={4.5}
                    stroke={theme.colors.surface}
                    strokeWidth={2}
                  />
                )

                return [
                  row.beforePosition === null ? null : dot(slope.left, row.beforePosition, 'before'),
                  row.afterPosition === null ? null : dot(slope.right, row.afterPosition, 'after')
                ]
              })}
            </Svg>
          </View>
          {showLegend ? (
            <LumenDataLegend
              data={legend}
              label={`${label}: ${copy.chartLegend}`}
              labels={copy}
              style={{ flexBasis: 200, flexGrow: 1 }}
            />
          ) : null}
        </View>
      )}
    </View>
  )
}

// ---------------------------------------------------------------------------------------------
// RadarChart

export interface LumenRadarChartProps extends Omit<ViewProps, 'children'> {
  /** Visible chart title; also names the value list. */
  label: string
  /** One spoke per datum. Needs three or more finite values; the plot clamps them to `[0, max]`. */
  data: readonly LumenSummaryDatum[]
  /** Value at the outer ring. Defaults to 100. */
  max?: number
  /** Formats the visible values. */
  formatValue?: (value: number) => string
  /** Shown when the data can't be drawn. */
  emptyLabel?: string
}

/** Values on numbered spokes with a visible list of exact values beside the plot. */
export const LumenRadarChart = ({
  label,
  data,
  max,
  formatValue = defaultSummaryFormat,
  emptyLabel = 'Not enough data to draw this chart.',
  style,
  ...props
}: LumenRadarChartProps): ReactElement => {
  const text = useSummaryText()
  const { theme } = text
  const rows = readSummaryData(data)
  const model = createRadarGeometry(rows ?? [], max)
  const color = theme.chartColors.series1

  return (
    <View {...props} style={[figureStyle(theme), style]}>
      <SummaryHeader description={undefined} label={label} text={text} />
      {model.valid ? (
        <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md }}>
          <View style={{ aspectRatio: 1, flexBasis: 220, flexGrow: 3, maxWidth: 384 }}>
            <Svg {...text.hidden} height="100%" viewBox="0 0 200 200" width="100%">
              {model.rings.map(ring => (
                <Polygon fill="none" key={ring} points={ring} stroke={theme.colors.line} strokeWidth={0.75} />
              ))}
              {model.axes.map(axis => (
                <Line
                  key={`axis-${axis.label}-${axis.axisX}-${axis.axisY}`}
                  stroke={theme.colors.line}
                  strokeWidth={0.75}
                  x1={model.center}
                  x2={axis.axisX}
                  y1={model.center}
                  y2={axis.axisY}
                />
              ))}
              <Polygon
                fill={color}
                fillOpacity={0.22}
                points={model.points}
                stroke={color}
                strokeLinejoin="round"
                strokeWidth={1.5}
              />
              {model.axes.map(axis => (
                <Circle
                  cx={axis.x}
                  cy={axis.y}
                  fill={color}
                  key={`point-${axis.axisX}-${axis.axisY}`}
                  r={2.5}
                  stroke={theme.colors.surface}
                  strokeWidth={1}
                />
              ))}
              {model.axes.map((axis, index) => (
                <SvgText
                  fill={theme.colors.inkSoft}
                  fontFamily={text.svgFont}
                  fontSize={9}
                  key={`tick-${axis.labelX}-${axis.labelY}`}
                  textAnchor={axis.anchor}
                  x={axis.labelX}
                  y={axis.labelY + 3}
                >
                  {String(index + 1)}
                </SvgText>
              ))}
            </Svg>
          </View>
          <View accessibilityLabel={label} role="list" style={{ flexBasis: 160, flexGrow: 2, gap: theme.spacing.xs }}>
            {withLabelKeys(model.axes).map(({ key, row: axis }, index) => {
              const value = formatValue(axis.value)
              const limit = formatValue(model.max)

              return (
                <View
                  accessible
                  accessibilityLabel={`${index + 1}. ${axis.label}: ${value} / ${limit}`}
                  key={`value-${key}`}
                  role="listitem"
                  style={{
                    borderBottomColor: theme.colors.line,
                    borderBottomWidth: 1,
                    flexDirection: 'row',
                    gap: theme.spacing.sm,
                    justifyContent: 'space-between',
                    paddingVertical: theme.spacing.xs
                  }}
                >
                  <Text style={[text.body, { flexShrink: 1 }]}>
                    {index + 1}. {axis.label}
                  </Text>
                  <Text style={text.body}>
                    <Text style={text.value}>{value}</Text>
                    <Text style={text.muted}> / {limit}</Text>
                  </Text>
                </View>
              )
            })}
          </View>
        </View>
      ) : (
        <SummaryStatus message={emptyLabel} text={text} />
      )}
    </View>
  )
}

// ---------------------------------------------------------------------------------------------
// Treemap

export interface LumenTreemapProps extends Omit<ViewProps, 'children'> {
  /** Visible chart title; also names the value list. */
  label: string
  /** Non-negative values. Each positive value gets a tile whose area matches its share. */
  data: readonly LumenSummaryDatum[]
  /** Formats the visible values. */
  formatValue?: (value: number) => string
  /** Shown when there is nothing to draw. */
  emptyLabel?: string
}

const treemapAspect = 1.6

/** Rectangles sized by value, numbered to a legend that lists every exact value and share. */
export const LumenTreemap = ({
  label,
  data,
  formatValue = defaultSummaryFormat,
  emptyLabel = 'No data to show.',
  style,
  ...props
}: LumenTreemapProps): ReactElement => {
  const text = useSummaryText()
  const { theme } = text
  const rows = readSummaryData(data)
  const layout = rows ? createTreemapLayout(rows, treemapAspect) : { valid: false, total: 0, tiles: [] }
  const tone = (key: number): string => resolveLumenSummaryToneColor(theme, undefined, key - 1)
  const badge = (key: number) => ({
    alignItems: 'center' as const,
    backgroundColor: theme.colors.surface,
    borderColor: tone(key),
    borderRadius: theme.radii.sm,
    borderWidth: 1.5,
    height: 20,
    justifyContent: 'center' as const,
    minWidth: 20,
    paddingHorizontal: 4
  })
  const badgeText = { ...text.value, fontSize: 11 } satisfies TextStyle

  return (
    <View {...props} style={[figureStyle(theme), style]}>
      <SummaryHeader description={undefined} label={label} text={text} />
      {layout.valid && layout.tiles.length > 0 ? (
        <>
          <View
            {...text.hidden}
            style={{
              aspectRatio: treemapAspect,
              backgroundColor: theme.colors.surfaceMuted,
              borderRadius: theme.radii.md,
              overflow: 'hidden',
              width: '100%'
            }}
          >
            {layout.tiles.map(tile => (
              <View
                key={tile.key}
                style={{
                  backgroundColor: mixLumenColors(theme.colors.surface, tone(tile.key), 0.76),
                  borderColor: theme.colors.surface,
                  borderTopColor: tone(tile.key),
                  borderTopWidth: 3,
                  borderWidth: 1,
                  height: `${tile.height}%`,
                  left: `${tile.x}%`,
                  overflow: 'hidden',
                  paddingHorizontal: theme.spacing.sm,
                  paddingVertical: theme.spacing.xs,
                  position: 'absolute',
                  top: `${tile.y}%`,
                  width: `${tile.width}%`
                }}
              >
                {tile.width >= 6 && tile.height >= 10 ? (
                  <View style={{ alignItems: 'flex-start', gap: 2 }}>
                    <View style={badge(tile.key)}>
                      <Text style={badgeText}>{tile.key}</Text>
                    </View>
                    {tile.width >= 20 && tile.height >= 24 ? (
                      <>
                        <Text numberOfLines={1} style={[text.body, { color: theme.colors.ink, fontSize: 12 }]}>
                          {tile.label}
                        </Text>
                        <Text numberOfLines={1} style={[text.value, { fontSize: 12 }]}>
                          {formatValue(tile.value)}
                        </Text>
                      </>
                    ) : null}
                  </View>
                ) : null}
              </View>
            ))}
          </View>
          <View accessibilityLabel={label} role="list" style={{ gap: theme.spacing.xs }}>
            {layout.tiles.map(tile => {
              const value = formatValue(tile.value)
              const share = formatLumenSummaryPercent(tile.share)

              return (
                <View
                  accessible
                  accessibilityLabel={`${tile.key}. ${tile.label}: ${value} (${share})`}
                  key={tile.key}
                  role="listitem"
                  style={{
                    alignItems: 'center',
                    borderBottomColor: theme.colors.line,
                    borderBottomWidth: 1,
                    flexDirection: 'row',
                    gap: theme.spacing.sm,
                    paddingVertical: theme.spacing.xs
                  }}
                >
                  <View style={badge(tile.key)}>
                    <Text style={badgeText}>{tile.key}</Text>
                  </View>
                  <Text style={[text.body, { flex: 1 }]}>{tile.label}</Text>
                  <Text style={text.body}>
                    <Text style={text.value}>{value}</Text>
                    <Text style={text.muted}> ({share})</Text>
                  </Text>
                </View>
              )
            })}
          </View>
        </>
      ) : (
        <SummaryStatus message={emptyLabel} text={text} />
      )}
    </View>
  )
}

// ---------------------------------------------------------------------------------------------
// ColorScale

export interface LumenColorScaleProps extends Omit<ViewProps, 'children'> {
  /** Visible scale title; also names the stop list. */
  label: string
  /**
   * Two or more stops, spread evenly from left to right. Colors are native color strings such as
   * `theme.colors.success`, `#16a34a` or `hsl(142 71% 45%)`.
   */
  stops: readonly LumenColorScaleStop[]
  /** Shown when the stops can't be drawn. */
  emptyLabel?: string
}

/** A gradient bar with a labeled swatch for each evenly spaced stop. */
export const LumenColorScale = ({
  label,
  stops,
  emptyLabel = 'This scale needs two or more valid colors.',
  style,
  ...props
}: LumenColorScaleProps): ReactElement => {
  const text = useSummaryText()
  const { theme } = text
  const gradientId = useLumenChartId('lumen-color-scale')
  const scale = createColorScale(readColorStops(stops))
  const last = scale.stops.length - 1

  return (
    <View {...props} style={[{ gap: theme.spacing.sm, minWidth: 0 }, style]}>
      <SummaryHeader description={undefined} label={label} text={text} />
      {scale.valid ? (
        <>
          <Svg {...text.hidden} height={12} width="100%">
            <Defs>
              <LinearGradient id={gradientId} x1="0" x2="1" y1="0" y2="0">
                {scale.stops.map(stop => (
                  <Stop key={`${stop.position}-${stop.label}`} offset={`${stop.position}%`} stopColor={stop.color} />
                ))}
              </LinearGradient>
            </Defs>
            <Rect
              fill={`url(#${gradientId})`}
              height={12}
              rx={theme.radii.sm / 2}
              stroke={theme.colors.line}
              strokeWidth={1}
              width="100%"
            />
          </Svg>
          <View
            accessibilityLabel={label}
            role="list"
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm, justifyContent: 'space-between' }}
          >
            {scale.stops.map((stop, index) => {
              let alignment: 'center' | 'flex-end' | 'flex-start' = 'center'

              if (index === 0) alignment = 'flex-start'
              else if (index === last) alignment = 'flex-end'

              return (
                <View
                  accessible
                  key={`${stop.position}-${stop.label}`}
                  role="listitem"
                  style={{
                    alignItems: 'center',
                    flexBasis: 72,
                    flexDirection: 'row',
                    flexGrow: 1,
                    gap: theme.spacing.xs,
                    justifyContent: alignment,
                    minWidth: 0
                  }}
                >
                  <View
                    style={{
                      backgroundColor: stop.color,
                      borderColor: theme.colors.line,
                      borderRadius: theme.radii.full,
                      borderWidth: 1,
                      height: 10,
                      width: 10
                    }}
                  />
                  <Text style={[text.body, { flexShrink: 1, fontSize: theme.fontSizes.xs }]}>{stop.label}</Text>
                </View>
              )
            })}
          </View>
        </>
      ) : (
        <SummaryStatus message={emptyLabel} text={text} />
      )}
    </View>
  )
}

// ---------------------------------------------------------------------------------------------
// GaugeChart and ProgressRing

export interface LumenRadialReadingProps extends Omit<ViewProps, 'children'> {
  /** Visible name under the dial and accessible name of the reading. */
  label: string
  value: number
  /** Start of the range. Defaults to 0. */
  min?: number
  /** End of the range. Defaults to 100. */
  max?: number
  tone?: LumenChartTone
  /** Formats the clamped value for the visible and announced reading. Defaults to the percentage of the range. */
  formatValue?: (value: number) => string
  /** Announced with the label when the value or range is invalid. */
  unavailableLabel?: string
}

export type LumenGaugeChartProps = LumenRadialReadingProps
export type LumenProgressRingProps = LumenRadialReadingProps

const radialRadius = 46
const gaugeLength = Math.PI * radialRadius
const ringLength = 2 * Math.PI * radialRadius
const gaugeArc = 'M 8 54 A 46 46 0 0 1 100 54'

const RadialReading = ({
  label,
  value,
  min,
  max,
  tone,
  formatValue,
  unavailableLabel = 'Not available',
  gauge,
  style,
  ...props
}: LumenRadialReadingProps & { gauge: boolean }): ReactElement => {
  const text = useSummaryText()
  const { theme } = text
  const reading = radialReading({
    label,
    value,
    ...(min === undefined ? {} : { min }),
    ...(max === undefined ? {} : { max }),
    ...(formatValue ? { formatValue } : {})
  })
  const color = resolveLumenSummaryToneColor(theme, tone)
  const length = gauge ? gaugeLength : ringLength
  const filled = reading ? (reading.percent / 100) * length : 0
  const integers = reading
    ? [reading.min, reading.max, reading.current].every(number => Number.isInteger(number))
    : false
  const display = reading?.text ?? '—'
  // React Native reads min, max and now as integers; other readings announce only the text.
  let accessibilityValue: { max?: number; min?: number; now?: number; text: string } | null = null

  if (reading && integers) {
    accessibilityValue = { max: reading.max, min: reading.min, now: reading.current, text: reading.text }
  } else if (reading) {
    accessibilityValue = { text: reading.text }
  }

  return (
    <View {...props} style={[{ alignItems: 'center', gap: 10, minWidth: 0 }, style]}>
      <View
        accessible
        accessibilityLabel={reading ? label : `${label}, ${unavailableLabel}`}
        accessibilityRole={reading ? 'progressbar' : 'image'}
        {...(accessibilityValue ? { accessibilityValue } : {})}
        style={{ aspectRatio: gauge ? 108 / 60 : 1, maxWidth: gauge ? 240 : 144, width: '100%' }}
      >
        <Svg {...text.hidden} height="100%" viewBox={gauge ? '0 0 108 60' : '0 0 108 108'} width="100%">
          {gauge ? (
            <>
              <Path
                d={gaugeArc}
                fill="none"
                stroke={theme.colors.surfaceStrong}
                strokeLinecap="round"
                strokeWidth={9}
              />
              {filled > 0 ? (
                <Path
                  d={gaugeArc}
                  fill="none"
                  stroke={color}
                  strokeDasharray={`${filled} ${length}`}
                  strokeLinecap="round"
                  strokeWidth={9}
                />
              ) : null}
            </>
          ) : (
            <>
              <Circle
                cx={54}
                cy={54}
                fill="none"
                r={radialRadius}
                stroke={theme.colors.surfaceStrong}
                strokeWidth={9}
              />
              {filled > 0 ? (
                <Circle
                  cx={54}
                  cy={54}
                  fill="none"
                  r={radialRadius}
                  stroke={color}
                  strokeDasharray={`${filled} ${length}`}
                  strokeLinecap="round"
                  strokeWidth={9}
                  transform="rotate(-90 54 54)"
                />
              ) : null}
            </>
          )}
        </Svg>
        <View
          style={{
            alignItems: 'center',
            bottom: 0,
            justifyContent: gauge ? 'flex-end' : 'center',
            left: gauge ? '20%' : '16%',
            position: 'absolute',
            right: gauge ? '20%' : '16%',
            top: gauge ? '40%' : '16%'
          }}
        >
          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            style={[text.value, { fontSize: gauge ? 26 : 22, lineHeight: gauge ? 30 : 26 }]}
          >
            {display}
          </Text>
        </View>
      </View>
      {/* The dial above already announces the label with its reading. */}
      <Text {...text.hidden} style={[text.body, { textAlign: 'center' }]}>
        {label}
      </Text>
    </View>
  )
}

/** A half-circle meter for a value in a range. The value is clamped and shown as a percentage by default. */
export const LumenGaugeChart = (props: LumenGaugeChartProps): ReactElement => <RadialReading {...props} gauge />

/** A full ring for progress toward a maximum. The value is clamped and shown as a percentage by default. */
export const LumenProgressRing = (props: LumenProgressRingProps): ReactElement => (
  <RadialReading {...props} gauge={false} />
)

// ---------------------------------------------------------------------------------------------
// MetricComparisonCard

export interface LumenMetricComparisonCardProps extends Omit<ViewProps, 'children'> {
  label: string
  value: number
  previous: number
  /** Visible name of the comparison period, such as "Last week". */
  previousLabel: string
  unchangedLabel?: string
  formatValue?: (value: number) => string
  /** Which direction counts as good. `neutral`, the default, keeps the difference uncolored. */
  better?: 'higher' | 'lower' | 'neutral'
}

/**
 * Derives the signed difference shown on a metric comparison card. Returns null when either value is
 * missing; a zero difference stays neutral.
 */
const resolveLumenMetricComparison = (
  value: number,
  previous: number,
  better: 'higher' | 'lower' | 'neutral' = 'neutral'
): { change: number; tone: 'danger' | 'neutral' | 'success' } | null => {
  const change = value - previous

  if (!Number.isFinite(change)) return null
  if (change === 0 || better === 'neutral') return { change, tone: 'neutral' }

  return { change, tone: change > 0 === (better === 'higher') ? 'success' : 'danger' }
}

/** A stat card with the current value, the signed difference and the previous value. */
export const LumenMetricComparisonCard = ({
  label,
  value,
  previous,
  previousLabel,
  unchangedLabel = 'No change',
  formatValue = String,
  better = 'neutral',
  ...props
}: LumenMetricComparisonCardProps): ReactElement => {
  const comparison = resolveLumenMetricComparison(value, previous, better)
  const previousText = `${previousLabel} ${Number.isFinite(previous) ? formatValue(previous) : '—'}`
  const trend: LumenStatTrend | undefined =
    comparison && comparison.change !== 0
      ? {
          direction: comparison.change > 0 ? 'up' : 'down',
          label: `${comparison.change > 0 ? '+' : ''}${formatValue(comparison.change)}`,
          tone: comparison.tone
        }
      : undefined

  return (
    <LumenStat
      {...props}
      detail={comparison?.change === 0 ? `${unchangedLabel} · ${previousText}` : previousText}
      label={label}
      value={Number.isFinite(value) ? formatValue(value) : '—'}
      {...(trend ? { trend } : {})}
    />
  )
}
