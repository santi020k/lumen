import {
  alignLumenChartSeries,
  createLumenBarGeometry,
  createLumenBoxPlotGeometry,
  createLumenBulletGeometry,
  createLumenCalendarHeatmapGeometry,
  createLumenComparisonGeometry,
  createLumenFunnelGeometry,
  createLumenHeatmapModel,
  createLumenHistogramGeometry,
  createLumenLineGeometry,
  createLumenPieGeometry,
  createLumenRangeGeometry,
  createLumenScatterGeometry,
  createLumenWaterfallGeometry,
  estimateLumenChartLabelWidth,
  formatLumenChartSummary,
  getLumenChartAxisDomain,
  getLumenChartAxisPadding,
  getLumenChartCategories,
  getLumenChartCategoryLabel,
  getLumenChartCategoryTicks,
  getLumenHeatmapColorMix,
  hasLumenChartData,
  hasLumenPieData,
  type LumenBarChartLayout,
  type LumenBoxPlotDatum,
  type LumenBoxPlotOptions,
  type LumenBoxPlotStatisticLabels,
  type LumenBulletOptions,
  type LumenCalendarHeatmapDatum,
  type LumenCalendarHeatmapOptions,
  type LumenChartDatum,
  type LumenChartGeometryPoint,
  type LumenChartLabels,
  type LumenChartReference,
  type LumenChartSeries,
  type LumenChartTone,
  type LumenComboSeries,
  type LumenComparisonDatum,
  type LumenComparisonOptions,
  type LumenFunnelDatum,
  type LumenHeatmapOptions,
  type LumenHistogramBin,
  type LumenPieChartVariant,
  type LumenRangeDatum,
  type LumenWaterfallDatum,
  normalizeLumenHeatmapData,
  resolveLumenCalendarHeatmapMonthLabels,
  resolveLumenChartLabels,
  resolveLumenChartTone,
  scaleLumenChartValue
} from '@santi020k/lumen-core/charts'
import { Fragment, type ReactElement, type ReactNode, useState } from 'react'
import { Platform, Pressable, ScrollView, Text, type TextStyle, View, type ViewProps } from 'react-native'
import { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop, Svg, Text as SvgText } from 'react-native-svg'

import { useLumenChartId, useLumenChartLayout } from './chart-layout.js'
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
  type LumenNativeAxisTick,
  type LumenNativeAxisTickAlign,
  lumenBoxPlotInset,
  lumenCalendarHeatmapRamp,
  lumenSparklineMetrics,
  placeLumenHeatmapLegendLabels,
  resolveLumenCalendarHeatmapLayout,
  resolveLumenNativeValueAxis,
  selectLumenCalendarHeatmapMonthLabels
} from './chart-recipes.js'
import { resolveLumenHiddenSvgProps } from './hidden-svg.js'
import { resolveLumenBorderWidth } from './recipes.js'
import { LumenRotatingGlyph } from './rotating-glyph.js'
import { LumenChevronDownIconGraphic } from './static-icons/chevron-down.generated.js'
import { useLumenTheme } from './theme-context.js'
import { lumenChartOpacities, lumenChartStrokeWidths } from './tokens.generated.js'

export type {
  LumenBulletRange,
  LumenChartDatum,
  LumenChartScaleType,
  LumenChartSelection,
  LumenChartSeries,
  LumenChartTone,
  LumenComboSeries,
  LumenHeatmapDatum,
  LumenHistogramBin,
  LumenRangeDatum,
  LumenWaterfallDatum
} from '@santi020k/lumen-core/charts'

interface LumenChartFrameProps extends Omit<ViewProps, 'children'> {
  children: ReactNode
  description?: string
  heading?: string
  label: string
  summary: string
}

const LumenChartFrame = ({
  children,
  description,
  heading,
  label,
  style,
  summary,
  ...props
}: LumenChartFrameProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View
      {...props}
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.line,
          borderRadius: theme.radii.lg,
          borderWidth: 1,
          gap: theme.spacing.md,
          overflow: 'hidden',
          padding: theme.spacing.lg
        },
        style
      ]}
    >
      <View
        accessible
        accessibilityLabel={`${label}. ${summary}`}
        accessibilityRole="image"
        style={{ height: 1, left: 0, opacity: 0, position: 'absolute', top: 0, width: 1 }}
      />
      {heading ? (
        <Text style={{ color: theme.colors.ink, fontSize: theme.fontSizes.lg, fontWeight: '700' }}>{heading}</Text>
      ) : null}
      {description ? (
        <Text style={{ color: theme.colors.inkSoft, fontSize: theme.fontSizes.sm }}>{description}</Text>
      ) : null}
      {children}
    </View>
  )
}

type LumenNativeChartTheme = ReturnType<typeof useLumenTheme>

interface LumenChartValueGridOptions {
  labels: readonly string[]
  theme: LumenNativeChartTheme
  ticks: readonly number[]
  x1: number
  x2: number
  y: (value: number) => number
}

/**
 * Value-axis gridlines and labels for a vertical plot: a hairline in `line` at the token grid opacity
 * at every tick, and a full-opacity baseline at zero. A plain render helper rather than a component,
 * so the plot keeps one flat SVG tree.
 */
const renderLumenChartValueGrid = ({ labels, theme, ticks, x1, x2, y }: LumenChartValueGridOptions): ReactElement[] =>
  ticks.map((tick, index) => {
    const coordinate = y(tick)
    const line = getLumenNativeGridLine(tick)

    return (
      <Fragment key={tick}>
        <Line
          stroke={theme.colors.line}
          strokeOpacity={line.opacity}
          strokeWidth={line.strokeWidth}
          x1={x1}
          x2={x2}
          y1={coordinate}
          y2={coordinate}
        />
        <SvgText
          fill={theme.colors.inkMuted}
          fontFamily={theme.fontFamilies.sans.join(', ')}
          fontSize={12}
          textAnchor="end"
          transform={`translate(${x1 - 8} ${coordinate + 4})`}
        >
          {labels[index] ?? ''}
        </SvgText>
      </Fragment>
    )
  })

const lumenAxisTickTextAlign: Record<LumenNativeAxisTickAlign, 'center' | 'left' | 'right'> = {
  center: 'center',
  end: 'right',
  start: 'left'
}

const lumenAxisTickPosition = (tick: LumenNativeAxisTick): Pick<TextStyle, 'left' | 'marginLeft' | 'right'> => {
  if (tick.align === 'end') return { right: `${(1 - tick.ratio) * 100}%` }

  if (tick.align === 'start') return { left: `${tick.ratio * 100}%` }

  return { left: `${tick.ratio * 100}%`, marginLeft: -tick.width / 2 }
}

/**
 * Decorative value labels under a horizontal plot. Each label sits at its tick, with the end labels
 * aligned inward; exact values stay in the readable data list.
 */
const LumenChartAxisTicks = ({ ticks }: { ticks: readonly LumenNativeAxisTick[] }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <View
      accessibilityElementsHidden
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={{ height: 16 }}
    >
      {ticks.map(tick => (
        <Text
          key={tick.value}
          numberOfLines={1}
          style={{
            ...lumenAxisTickPosition(tick),
            color: theme.colors.inkMuted,
            fontSize: theme.fontSizes.xs,
            fontVariant: ['tabular-nums'],
            lineHeight: 16,
            position: 'absolute',
            textAlign: lumenAxisTickTextAlign[tick.align],
            top: 0,
            width: tick.width
          }}
        >
          {tick.label}
        </Text>
      ))}
    </View>
  )
}

const lumenChartToneColor = (tone: LumenChartTone, theme: LumenNativeChartTheme): string => {
  if (tone === 'brand') return theme.colors.brand

  if (tone === 'accent') return theme.colors.accent

  if (tone === 'success') return theme.colors.success

  if (tone === 'warning') return theme.colors.warning

  if (tone === 'danger') return theme.colors.danger

  if (tone === 'neutral') return theme.colors.inkMuted

  const seriesColors = [
    theme.chartColors.series1,
    theme.chartColors.series2,
    theme.chartColors.series3,
    theme.chartColors.series4,
    theme.chartColors.series5,
    theme.chartColors.series6,
    theme.chartColors.series7,
    theme.chartColors.series8
  ]

  const index = Number.parseInt(tone.slice('series-'.length), 10) - 1

  return seriesColors[index] ?? theme.chartColors.series1
}

/**
 * The web "View chart data" disclosure: a quiet inline text toggle with a turning chevron under a
 * hairline, opening the exact values below it. It keeps a 44pt touch target and its expanded state.
 */
const LumenChartDataDisclosure = ({
  children,
  labels
}: {
  children: ReactNode
  labels: Readonly<LumenChartLabels>
}): ReactElement => {
  const [expanded, setExpanded] = useState(false)
  const theme = useLumenTheme()

  return (
    <View
      style={{
        alignSelf: 'stretch',
        borderTopColor: theme.colors.line,
        borderTopWidth: resolveLumenBorderWidth(theme),
        gap: theme.spacing.sm,
        paddingTop: theme.spacing.xs
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        aria-expanded={expanded}
        onPress={() => {
          setExpanded(previous => !previous)
        }}
        style={({ pressed }) => ({
          alignItems: 'center',
          alignSelf: 'flex-start',
          backgroundColor: pressed || expanded ? theme.colors.surfaceMuted : 'transparent',
          borderRadius: theme.radii.sm,
          flexDirection: 'row',
          gap: theme.spacing.sm,
          marginStart: -theme.spacing.sm,
          minHeight: 44,
          paddingHorizontal: theme.spacing.sm
        })}
      >
        <Text
          style={{
            color: expanded ? theme.colors.ink : theme.colors.inkSoft,
            fontSize: 13,
            fontWeight: '500'
          }}
        >
          {labels.viewData}
        </Text>
        <LumenRotatingGlyph
          color={expanded ? theme.colors.ink : theme.colors.inkSoft}
          degrees={expanded ? 180 : 0}
          icon={LumenChevronDownIconGraphic}
          size={14}
        />
      </Pressable>
      {expanded ? (
        <ScrollView accessibilityLabel={labels.chartData} nestedScrollEnabled style={{ maxHeight: 280 }}>
          <View accessibilityRole="list" style={{ gap: theme.spacing.sm }}>
            {children}
          </View>
        </ScrollView>
      ) : null}
    </View>
  )
}

interface LumenChartLegendItem {
  color: string
  id: string
  label: string
}

/**
 * The web chart legend: a wrapping row of small rounded swatches and 12pt ink-soft labels. Charts
 * render it below the plot only when they show two or more series or slices.
 */
const LumenChartLegend = ({
  items,
  label
}: {
  items: readonly LumenChartLegendItem[]
  label: string
}): ReactElement | null => {
  const theme = useLumenTheme()

  if (items.length < 2) return null

  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${items.map(item => item.label).join(', ')}`}
      style={{ columnGap: theme.spacing.lg, flexDirection: 'row', flexWrap: 'wrap', rowGap: theme.spacing.sm }}
    >
      {items.map(item => (
        <View key={item.id} style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
          <View style={{ backgroundColor: item.color, borderRadius: 2, height: 8, width: 8 }} />
          <Text style={{ color: theme.colors.inkSoft, fontSize: theme.fontSizes.xs, lineHeight: 16 }}>
            {item.label}
          </Text>
        </View>
      ))}
    </View>
  )
}

const lumenSeriesLegendItems = (
  series: readonly Pick<LumenChartSeries, 'id' | 'label' | 'tone'>[],
  theme: LumenNativeChartTheme,
  offset = 0
): LumenChartLegendItem[] =>
  series.map((item, index) => ({
    color: lumenChartToneColor(resolveLumenChartTone(item.tone, index + offset), theme),
    id: item.id,
    label: item.label
  }))

/**
 * A series area gradient that fades from the series color at the line to transparent at the
 * baseline. A render helper rather than a component, so the plot keeps one flat SVG tree.
 */
const renderLumenChartAreaGradient = (color: string, id: string): ReactElement => (
  <Defs key={`${id}-gradient`}>
    <LinearGradient id={id} x1="0" x2="0" y1="0" y2="1">
      <Stop offset="0" stopColor={color} stopOpacity={lumenChartOpacities.area} />
      <Stop offset="1" stopColor={color} stopOpacity={0} />
    </LinearGradient>
  </Defs>
)

/** The series tone's web dash pattern; solid series get no dash prop at all. */
const lumenLineDashProps = (tone: LumenChartTone): { strokeDasharray?: string } => {
  const dash = getLumenLineSeriesDash(tone)

  return dash === undefined ? {} : { strokeDasharray: dash }
}

/** Web line markers: a small surface-filled point ringed in the series color. */
const renderLumenLineMarkers = ({
  color,
  points,
  radius,
  step,
  theme
}: {
  color: string
  points: readonly LumenChartGeometryPoint[]
  radius: number
  step: number
  theme: LumenNativeChartTheme
}): ReactElement[] =>
  points.flatMap((point, index) =>
    index % step === 0 || point.tone
      ? [
          <Circle
            cx={point.xCoordinate}
            cy={point.yCoordinate}
            fill={theme.colors.surface}
            key={point.id ?? `${typeof point.x}:${String(point.x)}`}
            r={radius}
            stroke={point.tone ? lumenChartToneColor(resolveLumenChartTone(point.tone), theme) : color}
            strokeWidth={2}
          />
        ]
      : []
  )

interface LumenChartDataListProps {
  formatCategory: ((value: number | string) => string) | undefined
  formatValue: (value: number) => string
  includeSize?: boolean
  labels: Readonly<LumenChartLabels>
  onSelect?: (seriesId: string, x: number | string) => void
  selectedSeriesId?: string
  selectedX?: number | string
  series: readonly LumenChartSeries[]
  showMarkers?: boolean
}

const formatChartSize = (
  size: number | null | undefined,
  formatValue: (value: number) => string,
  labels: Readonly<LumenChartLabels>
): string =>
  size === null || size === undefined || !Number.isFinite(size) || size < 0 ? labels.notAvailable : formatValue(size)

const chartDatumLabel = (
  item: LumenChartSeries,
  datum: LumenChartSeries['data'][number],
  formatCategory: ((value: number | string) => string) | undefined,
  formatValue: (value: number) => string,
  labels: Readonly<LumenChartLabels>,
  includeSize = false
): string => {
  const category = getLumenChartCategoryLabel([item], datum.x, formatCategory, 'detail')

  const value =
    datum.label ?? (datum.y === null || !Number.isFinite(datum.y) ? labels.notAvailable : formatValue(datum.y))

  const size = formatChartSize(datum.size, formatValue, labels)

  return `${category}, ${item.label}: ${value}${datum.toneLabel ? `, ${datum.toneLabel}` : ''}${includeSize ? `, ${labels.size}: ${size}` : ''}`
}

const LumenChartDataList = ({
  formatCategory,
  formatValue,
  includeSize = false,
  labels,
  onSelect,
  selectedSeriesId,
  selectedX,
  series,
  showMarkers = false
}: LumenChartDataListProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <LumenChartDataDisclosure labels={labels}>
      {series.flatMap(item =>
        item.data.map((datum, datumIndex) => {
          const label = chartDatumLabel(item, datum, formatCategory, formatValue, labels, includeSize)
          const selected = selectedSeriesId === item.id && selectedX === datum.x
          const key = `${item.id}:${datum.id ?? `${typeof datum.x}:${String(datum.x)}:${datumIndex}`}`

          const content = (
            <Fragment>
              {showMarkers && (
                <View
                  accessibilityElementsHidden
                  accessible={false}
                  importantForAccessibility="no-hide-descendants"
                  style={{
                    backgroundColor: lumenChartToneColor(resolveLumenChartTone(datum.tone, datumIndex), theme),
                    borderRadius: 3,
                    flexShrink: 0,
                    height: 10,
                    width: 10
                  }}
                />
              )}
              <Text style={{ color: theme.colors.inkSoft, flexShrink: 1, fontSize: theme.fontSizes.sm }}>{label}</Text>
            </Fragment>
          )

          if (!onSelect || datum.y === null || !Number.isFinite(datum.y)) {
            return (
              <View key={key} style={{ alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm }}>
                {content}
              </View>
            )
          }

          return (
            <Pressable
              accessibilityLabel={label}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              key={key}
              onPress={() => {
                onSelect(item.id, datum.x)
              }}
              style={{
                alignItems: 'center',
                backgroundColor: selected ? theme.colors.brandSoft : theme.colors.surfaceMuted,
                borderRadius: theme.radii.sm,
                flexDirection: 'row',
                gap: theme.spacing.sm,
                minHeight: 44,
                padding: theme.spacing.sm
              }}
            >
              {content}
            </Pressable>
          )
        })
      )}
    </LumenChartDataDisclosure>
  )
}

interface LumenChartStructuredDataListProps {
  labels: Readonly<LumenChartLabels>
  rows: readonly { id: string; label: string }[]
}

const LumenChartStructuredDataList = ({ labels, rows }: LumenChartStructuredDataListProps): ReactElement => {
  const theme = useLumenTheme()

  return (
    <LumenChartDataDisclosure labels={labels}>
      {rows.map(row => (
        <Text key={row.id} style={{ color: theme.colors.inkSoft, fontSize: theme.fontSizes.sm }}>
          {row.label}
        </Text>
      ))}
    </LumenChartDataDisclosure>
  )
}

interface LumenDataChartProps extends Omit<ViewProps, 'children'> {
  description?: string
  formatCategory?: (value: number | string) => string
  formatValue?: (value: number) => string
  heading?: string
  label: string
  labels?: Partial<LumenChartLabels>
  onSelectionChange?: (seriesId: string, x: number | string) => void
  selectedSeriesId?: string
  selectedX?: number | string
  showData?: boolean
  summary?: string
}

const defaultLumenChartCategoryFormatter = (value: number | string): string => String(value)
const defaultLumenChartValueFormatter = (value: number): string => formatLumenNativeChartValue(value)

const resolveLumenChartCategoryFormatter = (
  formatter: ((value: number | string) => string) | undefined
): ((value: number | string) => string) => formatter ?? defaultLumenChartCategoryFormatter

const resolveLumenChartValueFormatter = (
  formatter: ((value: number) => string) | undefined
): ((value: number) => string) => formatter ?? defaultLumenChartValueFormatter

export interface LumenSparklineProps extends Omit<ViewProps, 'children'> {
  area?: boolean
  label: string
  tone?: LumenChartTone
  values: readonly number[]
}

/**
 * A compact trend that fills the width it is given (style a width to constrain it), with an
 * optional fading area and a ringed endpoint marker like the web `.ui-sparkline__endpoint`.
 */
export const LumenSparkline = ({
  area = false,
  label,
  onLayout,
  style,
  tone,
  values,
  ...props
}: LumenSparklineProps): ReactElement => {
  const theme = useLumenTheme()
  const [measuredWidth, setMeasuredWidth] = useState(120)
  const gradientId = useLumenChartId('lumen-sparkline-area')
  const geometry = createLumenNativeSparklineGeometry(values, measuredWidth)
  const color = lumenChartToneColor(resolveLumenChartTone(tone), theme)
  const { height } = lumenSparklineMetrics

  return (
    <View
      {...props}
      accessible
      accessibilityLabel={label}
      accessibilityRole="image"
      onLayout={event => {
        const width = event.nativeEvent.layout.width

        if (Number.isFinite(width) && width > 0) setMeasuredWidth(Math.floor(width))

        onLayout?.(event)
      }}
      style={[{ height, minWidth: lumenSparklineMetrics.minimumWidth, width: '100%' }, style]}
    >
      <Svg height={height} viewBox={`0 0 ${geometry.width} ${height}`} width={geometry.width}>
        {area ? renderLumenChartAreaGradient(color, gradientId) : null}
        {area ? geometry.areaPaths.map(path => <Path d={path} fill={`url(#${gradientId})`} key={path} />) : null}
        <Path
          d={geometry.path}
          fill="none"
          stroke={color}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={lumenChartStrokeWidths.series}
        />
        {geometry.endpoint ? (
          <Circle
            cx={geometry.endpoint.x}
            cy={geometry.endpoint.y}
            fill={theme.colors.surface}
            r={lumenSparklineMetrics.endpointRadius}
            stroke={color}
            strokeWidth={2}
          />
        ) : null}
      </Svg>
    </View>
  )
}

export interface LumenLineChartProps extends LumenDataChartProps {
  area?: boolean
  reference?: LumenChartReference
  series: readonly LumenChartSeries[]
}

interface LumenChartReferenceRuleProps {
  domain: Readonly<{ max: number; min: number }>
  height: number
  padding: number
  paddingLeft: number
  reference?: LumenChartReference
  width: number
}

const LumenChartReferenceRule = ({
  domain,
  height,
  padding,
  paddingLeft,
  reference,
  width
}: LumenChartReferenceRuleProps): ReactElement | null => {
  const theme = useLumenTheme()

  if (!reference) return null

  const y = scaleLumenChartValue(reference.value, domain, height - padding, padding)
  const color = lumenChartToneColor(resolveLumenChartTone(reference.tone), theme)

  return (
    <Fragment>
      <Line
        stroke={color}
        strokeDasharray="6 4"
        strokeWidth={lumenChartStrokeWidths.reference}
        x1={paddingLeft}
        x2={width - padding}
        y1={y}
        y2={y}
      />
      <SvgText fill={color} fontSize="12" transform={`translate(${paddingLeft + 4} ${Math.max(12, y - 5)})`}>
        {reference.label}
      </SvgText>
    </Fragment>
  )
}

const resolveLineChartSummary = (
  series: readonly LumenChartSeries[],
  valueFormatter: (value: number) => string,
  labels: Readonly<LumenChartLabels>,
  reference: LumenChartReference | undefined,
  summary: string | undefined
): string => {
  if (summary !== undefined) return summary

  const baseSummary = formatLumenChartSummary(series, valueFormatter, labels)

  return reference ? `${baseSummary} ${reference.label}: ${valueFormatter(reference.value)}.` : baseSummary
}

const getLumenLineChartDomain = (
  series: readonly LumenChartSeries[],
  reference: LumenChartReference | undefined
): ReturnType<typeof getLumenChartAxisDomain> =>
  getLumenChartAxisDomain([...series.flatMap(item => item.data.map(datum => datum.y)), reference?.value ?? null], false)

export const LumenLineChart = ({
  area = false,
  formatCategory,
  formatValue,
  label,
  labels,
  onSelectionChange,
  reference,
  selectedSeriesId,
  selectedX,
  series,
  showData = true,
  summary,
  ...props
}: LumenLineChartProps): ReactElement => {
  const theme = useLumenTheme()
  const chartLayout = useLumenChartLayout()
  const valueFormatter = resolveLumenChartValueFormatter(formatValue)
  const chartLabels = resolveLumenChartLabels(labels)
  const { width, height } = chartLayout
  const padding = 44
  const categories = getLumenChartCategories(series)
  const aligned = series.map(item => alignLumenChartSeries(item, categories))
  const domain = getLumenLineChartDomain(aligned, reference)
  const axis = resolveLumenNativeValueAxis(domain, formatValue)
  const paddingLeft = getLumenChartAxisPadding(axis.labels)

  const categoryTicks = getLumenChartCategoryTicks(
    categories.map(category => getLumenChartCategoryLabel(aligned, category, formatCategory)),
    { bounds: { end: width, start: 0 }, end: width - padding, start: paddingLeft }
  )

  const resolvedSummary = resolveLineChartSummary(aligned, valueFormatter, chartLabels, reference, summary)
  const gradientId = useLumenChartId('lumen-line-area')
  const markerStep = getLumenLineMarkerStep(categories.length)

  return (
    <LumenChartFrame label={label} summary={resolvedSummary} {...props}>
      {hasLumenChartData(series) ? (
        <View
          accessibilityLabel={chartLabels.chartData}
          onLayout={chartLayout.onLayout}
          style={{ alignSelf: 'stretch' }}
        >
          <Svg height={height} viewBox={`0 0 ${width} ${height}`} width={width}>
            {renderLumenChartValueGrid({
              labels: axis.labels,
              theme,
              ticks: axis.ticks,
              x1: paddingLeft,
              x2: width - padding,
              y: tick => scaleLumenChartValue(tick, domain, height - padding, padding)
            })}
            <LumenChartReferenceRule
              domain={domain}
              height={height}
              padding={padding}
              paddingLeft={paddingLeft}
              {...(reference ? { reference } : {})}
              width={width}
            />
            {categoryTicks.map(tick => (
              <SvgText
                fill={theme.colors.inkMuted}
                fontFamily={theme.fontFamilies.sans.join(', ')}
                fontSize={12}
                key={tick.index}
                textAnchor={tick.textAnchor}
                transform={`translate(${tick.position} ${height - 16})`}
              >
                {tick.label}
              </SvgText>
            ))}
            {aligned.map((item, index) => {
              const geometry = createLumenLineGeometry(item.data, {
                domain,
                height,
                padding,
                paddingLeft,
                width
              })

              const tone = resolveLumenChartTone(item.tone, index)
              const color = lumenChartToneColor(tone, theme)
              const areaId = `${gradientId}-${index}`

              return (
                <Fragment key={item.id}>
                  {area ? renderLumenChartAreaGradient(color, areaId) : null}
                  {area ? geometry.areaPaths.map(path => <Path d={path} fill={`url(#${areaId})`} key={path} />) : null}
                  <Path
                    d={geometry.path}
                    fill="none"
                    stroke={color}
                    {...lumenLineDashProps(tone)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={lumenChartStrokeWidths.series}
                  />
                  {renderLumenLineMarkers({ color, points: geometry.points, radius: 3, step: markerStep, theme })}
                </Fragment>
              )
            })}
          </Svg>
        </View>
      ) : (
        <Text style={{ color: theme.colors.inkMuted }}>{chartLabels.empty}</Text>
      )}
      {hasLumenChartData(series) ? (
        <LumenChartLegend items={lumenSeriesLegendItems(aligned, theme)} label={chartLabels.chartLegend} />
      ) : null}
      {showData ? (
        <LumenChartDataList
          formatCategory={formatCategory}
          formatValue={valueFormatter}
          labels={chartLabels}
          series={aligned}
          {...(onSelectionChange ? { onSelect: onSelectionChange } : {})}
          {...(selectedSeriesId === undefined ? {} : { selectedSeriesId })}
          {...(selectedX === undefined ? {} : { selectedX })}
        />
      ) : null}
    </LumenChartFrame>
  )
}

export interface LumenBarChartProps extends LumenDataChartProps {
  layout?: LumenBarChartLayout
  series: readonly LumenChartSeries[]
}

export const LumenBarChart = ({
  formatCategory,
  formatValue,
  label,
  labels,
  layout = 'grouped',
  onSelectionChange,
  selectedSeriesId,
  selectedX,
  series,
  showData = true,
  summary,
  ...props
}: LumenBarChartProps): ReactElement => {
  const theme = useLumenTheme()
  const chartLayout = useLumenChartLayout()
  const valueFormatter = resolveLumenChartValueFormatter(formatValue)
  const chartLabels = resolveLumenChartLabels(labels)
  const categories = getLumenChartCategories(series)
  const aligned = series.map(item => alignLumenChartSeries(item, categories))

  // Only a consumer formatter reaches the geometry, so default value ticks use the core axis format.
  const geometry = createLumenBarGeometry(aligned, {
    ...(formatCategory === undefined ? {} : { formatCategory }),
    ...(formatValue === undefined ? {} : { formatValue }),
    layout,
    width: chartLayout.width,
    height: chartLayout.height
  })

  const { domain, height, margin, tickLabels, ticks, width } = geometry

  const categoryTicks = getLumenChartCategoryTicks(
    geometry.categories.map(category => String(category.label)),
    {
      end: width - margin.right,
      minimumGap: 4,
      positions: geometry.categories.map(category => category.x),
      start: margin.left
    }
  )

  const resolvedSummary = summary ?? formatLumenChartSummary(aligned, valueFormatter, chartLabels)

  return (
    <LumenChartFrame label={label} summary={resolvedSummary} {...props}>
      {hasLumenChartData(series) ? (
        <View
          accessibilityLabel={chartLabels.chartData}
          onLayout={chartLayout.onLayout}
          style={{ alignSelf: 'stretch' }}
        >
          <Svg height={geometry.height} viewBox={`0 0 ${geometry.width} ${geometry.height}`} width={geometry.width}>
            {renderLumenChartValueGrid({
              labels: tickLabels,
              theme,
              ticks,
              x1: margin.left,
              x2: width - margin.right,
              y: tick => scaleLumenChartValue(tick, domain, height - margin.bottom, margin.top)
            })}
            {categoryTicks.map(tick => (
              <SvgText
                fill={theme.colors.inkMuted}
                fontFamily={theme.fontFamilies.sans.join(', ')}
                fontSize={12}
                key={tick.index}
                textAnchor={tick.textAnchor}
                transform={`translate(${tick.position} ${height - 20})`}
              >
                {tick.label}
              </SvgText>
            ))}
            {geometry.marks.map(mark => (
              <Rect
                fill={lumenChartToneColor(mark.tone, theme)}
                height={mark.height}
                key={`${mark.seriesId}:${typeof mark.category}:${String(mark.category)}`}
                rx={4}
                transform={`translate(${mark.x} ${mark.y})`}
                width={mark.width}
              />
            ))}
          </Svg>
        </View>
      ) : (
        <Text style={{ color: theme.colors.inkMuted }}>{chartLabels.empty}</Text>
      )}
      {hasLumenChartData(series) ? (
        <LumenChartLegend items={lumenSeriesLegendItems(aligned, theme)} label={chartLabels.chartLegend} />
      ) : null}
      {showData ? (
        <LumenChartDataList
          formatCategory={formatCategory}
          formatValue={valueFormatter}
          labels={chartLabels}
          series={aligned}
          {...(onSelectionChange ? { onSelect: onSelectionChange } : {})}
          {...(selectedSeriesId === undefined ? {} : { selectedSeriesId })}
          {...(selectedX === undefined ? {} : { selectedX })}
        />
      ) : null}
    </LumenChartFrame>
  )
}

export interface LumenPieChartProps extends LumenDataChartProps {
  /** Short text under the donut's center value, such as the unit. Donut only. */
  centerLabel?: string
  /** A headline value in the donut's center, such as the total. Donut only. */
  centerValue?: string
  series: LumenChartSeries
  variant?: LumenPieChartVariant
}

export const LumenPieChart = ({
  centerLabel,
  centerValue,
  formatCategory,
  formatValue,
  label,
  labels,
  onSelectionChange,
  selectedSeriesId,
  selectedX,
  series,
  showData = true,
  summary,
  variant = 'donut',
  ...props
}: LumenPieChartProps): ReactElement => {
  const theme = useLumenTheme()
  const valueFormatter = resolveLumenChartValueFormatter(formatValue)
  const chartLabels = resolveLumenChartLabels(labels)
  const geometry = createLumenPieGeometry(series.data, { size: 320, variant })

  const renderedSeries = {
    ...series,
    data: series.data.filter(datum => datum.y !== null && Number.isFinite(datum.y) && datum.y > 0)
  }

  const resolvedSummary = summary ?? formatLumenChartSummary([renderedSeries], valueFormatter, chartLabels)
  const showCenter = variant === 'donut' && Boolean(centerValue ?? centerLabel)

  // Slices keep the rendered data order, so a slice's own label names it before the category does.
  const legendItems = geometry.slices.map((slice, index) => ({
    color: lumenChartToneColor(slice.tone, theme),
    id: `${typeof slice.x}:${String(slice.x)}`,
    label:
      renderedSeries.data[index]?.label ??
      getLumenChartCategoryLabel([renderedSeries], slice.x, formatCategory, 'detail')
  }))

  return (
    <LumenChartFrame label={label} summary={resolvedSummary} {...props}>
      {hasLumenPieData(series.data) ? (
        <View style={{ alignSelf: 'center', aspectRatio: 1, maxWidth: 240, width: '100%' }}>
          <Svg height="100%" viewBox="0 0 320 320" width="100%">
            {geometry.slices.map(slice => (
              <Path
                d={slice.path}
                fill={lumenChartToneColor(slice.tone, theme)}
                fillRule="evenodd"
                key={`${typeof slice.x}:${String(slice.x)}`}
                stroke={theme.colors.surface}
                strokeWidth={4}
              />
            ))}
          </Svg>
          {showCenter ? (
            <View
              accessible
              accessibilityLabel={[centerValue, centerLabel].filter(Boolean).join(' ')}
              pointerEvents="none"
              style={{
                alignItems: 'center',
                bottom: 0,
                gap: 2,
                justifyContent: 'center',
                left: 0,
                paddingHorizontal: '25%',
                position: 'absolute',
                right: 0,
                top: 0
              }}
            >
              {centerValue ? (
                <Text
                  adjustsFontSizeToFit
                  numberOfLines={1}
                  style={{
                    color: theme.colors.ink,
                    fontSize: theme.fontSizes['2xl'],
                    fontVariant: ['tabular-nums'],
                    fontWeight: '700',
                    textAlign: 'center'
                  }}
                >
                  {centerValue}
                </Text>
              ) : null}
              {centerLabel ? (
                <Text
                  numberOfLines={2}
                  style={{ color: theme.colors.inkSoft, fontSize: theme.fontSizes.xs, textAlign: 'center' }}
                >
                  {centerLabel}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : (
        <Text style={{ color: theme.colors.inkMuted }}>{chartLabels.empty}</Text>
      )}
      {hasLumenPieData(series.data) ? <LumenChartLegend items={legendItems} label={chartLabels.chartLegend} /> : null}
      {showData ? (
        <LumenChartDataList
          formatCategory={formatCategory}
          formatValue={valueFormatter}
          labels={chartLabels}
          series={[renderedSeries]}
          showMarkers
          {...(onSelectionChange ? { onSelect: onSelectionChange } : {})}
          {...(selectedSeriesId === undefined ? {} : { selectedSeriesId })}
          {...(selectedX === undefined ? {} : { selectedX })}
        />
      ) : null}
    </LumenChartFrame>
  )
}

export interface LumenScatterChartProps extends LumenDataChartProps {
  series: readonly LumenChartSeries[]
}

/** Scatter plot room: the web reserves less space above and after the plot than below and before it. */
const scatterPadding = { bottom: 44, right: 24, top: 16 } as const

export const LumenScatterChart = ({
  formatCategory,
  formatValue,
  label,
  labels,
  onSelectionChange,
  selectedSeriesId,
  selectedX,
  series,
  showData = true,
  summary,
  ...props
}: LumenScatterChartProps): ReactElement => {
  const theme = useLumenTheme()
  const chartLayout = useLumenChartLayout()
  const valueFormatter = resolveLumenChartValueFormatter(formatValue)
  const chartLabels = resolveLumenChartLabels(labels)

  const geometryOptions = {
    height: chartLayout.height,
    paddingBottom: scatterPadding.bottom,
    paddingRight: scatterPadding.right,
    paddingTop: scatterPadding.top,
    width: chartLayout.width
  }

  // The value-axis labels decide the leading room, and that room changes the padded domain slightly,
  // so the plot is laid out once to size the labels and again with the room they need.
  const draft = createLumenScatterGeometry(series, geometryOptions)
  const paddingLeft = getLumenChartAxisPadding(resolveLumenNativeValueAxis(draft.domain, formatValue).labels)
  const geometry = createLumenScatterGeometry(series, { ...geometryOptions, paddingLeft })
  const { plot } = geometry
  const yAxis = resolveLumenNativeValueAxis(geometry.domain, formatValue)

  const xAxis = resolveLumenNativeValueAxis(
    geometry.xDomain,
    formatCategory ? (value: number) => formatCategory(value) : undefined
  )

  const xTicks = getLumenChartCategoryTicks(xAxis.labels, {
    bounds: { end: geometry.width, start: 0 },
    end: plot.right,
    positions: xAxis.ticks.map(tick => scaleLumenChartValue(tick, geometry.xDomain, plot.left, plot.right)),
    start: plot.left
  })

  const renderedSeries = series
    .map(item => ({
      ...item,
      data: item.data.filter(datum =>
        geometry.points.some(
          point => point.seriesId === item.id && point.id === datum.id && point.x === datum.x && point.y === datum.y
        )
      )
    }))
    .filter(item => item.data.length > 0)

  const hasData = geometry.points.length > 0
  const resolvedSummary = summary ?? formatLumenChartSummary(renderedSeries, valueFormatter, chartLabels)

  return (
    <LumenChartFrame label={label} summary={resolvedSummary} {...props}>
      {hasData ? (
        <View
          accessibilityLabel={chartLabels.chartData}
          onLayout={chartLayout.onLayout}
          style={{ alignSelf: 'stretch' }}
        >
          <Svg height={geometry.height} viewBox={`0 0 ${geometry.width} ${geometry.height}`} width={geometry.width}>
            {renderLumenChartValueGrid({
              labels: yAxis.labels,
              theme,
              ticks: yAxis.ticks,
              x1: plot.left,
              x2: plot.right,
              y: tick => scaleLumenChartValue(tick, geometry.domain, plot.bottom, plot.top)
            })}
            {xTicks.map(tick => (
              <SvgText
                fill={theme.colors.inkMuted}
                fontFamily={theme.fontFamilies.sans.join(', ')}
                fontSize={12}
                key={tick.index}
                textAnchor={tick.textAnchor}
                transform={`translate(${tick.position} ${geometry.height - 16})`}
              >
                {tick.label}
              </SvgText>
            ))}
            {geometry.points.map((point, pointIndex) => {
              const color = lumenChartToneColor(point.tone, theme)

              return (
                <Circle
                  cx={point.xCoordinate}
                  cy={point.yCoordinate}
                  fill={color}
                  fillOpacity={0.72}
                  key={`${point.seriesId}:${point.id ?? `${typeof point.x}:${String(point.x)}:${pointIndex}`}`}
                  r={point.radius}
                  stroke={color}
                  strokeWidth={lumenChartStrokeWidths.series}
                />
              )
            })}
          </Svg>
        </View>
      ) : (
        <Text style={{ color: theme.colors.inkMuted }}>{chartLabels.empty}</Text>
      )}
      {hasData ? (
        <LumenChartLegend items={lumenSeriesLegendItems(series, theme)} label={chartLabels.chartLegend} />
      ) : null}
      {showData && hasData ? (
        <LumenChartDataList
          formatCategory={formatCategory}
          formatValue={valueFormatter}
          includeSize
          labels={chartLabels}
          series={renderedSeries}
          {...(onSelectionChange ? { onSelect: onSelectionChange } : {})}
          {...(selectedSeriesId === undefined ? {} : { selectedSeriesId })}
          {...(selectedX === undefined ? {} : { selectedX })}
        />
      ) : null}
    </LumenChartFrame>
  )
}

export interface LumenHeatmapProps extends Omit<ViewProps, 'children'>, LumenHeatmapOptions {
  data: readonly unknown[]
  description?: string
  formatCategory?: (value: number | string) => string
  formatValue?: (value: number) => string
  heading?: string
  label: string
  labels?: Partial<LumenChartLabels>
  showData?: boolean
  summary?: string
}

type NativeHeatmapModel = ReturnType<typeof createLumenHeatmapModel>

const nativeHeatmapColumns = (model: NativeHeatmapModel): { label: string; value: number | string }[] => {
  const columns = new Map<number | string, string>()

  for (const cell of model.cells) {
    if (!columns.has(cell.x)) columns.set(cell.x, cell.xLabel ?? String(cell.x))
  }

  return [...columns].map(([value, label]) => ({ label, value }))
}

const LumenHeatmapLegend = ({
  model,
  colorScale,
  width,
  labels,
  formatValue
}: {
  model: NativeHeatmapModel
  colorScale: LumenHeatmapOptions['colorScale']
  width: number
  labels: LumenChartLabels
  formatValue: (value: number) => string
}): ReactElement => {
  const theme = useLumenTheme()
  const gradientId = useLumenChartId('lumen-heatmap-legend')
  const diverging = colorScale === 'diverging'

  const stops: { key: 'maximum' | 'midpoint' | 'minimum'; position: number; value: number; color: string }[] = [
    {
      key: 'minimum',
      position: 0,
      value: model.domain.min,
      color: diverging ? theme.chartColors.divergingNegative : theme.chartColors.sequentialLow
    },
    ...(diverging
      ? [
          {
            key: 'midpoint' as const,
            position: model.midpointPercent / 100,
            value: model.midpoint,
            color: theme.chartColors.divergingMid
          }
        ]
      : []),
    {
      key: 'maximum',
      position: 1,
      value: model.domain.max,
      color: diverging ? theme.chartColors.divergingPositive : theme.chartColors.sequentialHigh
    }
  ]

  // Minimum, midpoint and maximum share one baseline under the gradient.
  const placed = placeLumenHeatmapLegendLabels(
    stops.map(stop => ({ key: stop.key, label: formatValue(stop.value), position: stop.position })),
    width
  )

  return (
    <View
      accessible
      accessibilityLabel={`${labels.chartLegend}: ${stops.map(stop => formatValue(stop.value)).join(', ')}`}
    >
      <Svg
        {...resolveLumenHiddenSvgProps(Platform.OS)}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        height={34}
        width={width}
      >
        <Defs>
          <LinearGradient id={gradientId} x1="0%" x2="100%" y1="0%" y2="0%">
            {stops.map(stop => (
              <Stop key={stop.key} offset={stop.position} stopColor={stop.color} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect fill={`url(#${gradientId})`} height={8} rx={4} width={width} />
        {placed.map(item => (
          <SvgText
            key={item.key}
            fill={theme.colors.inkSoft}
            fontSize={12}
            fontFamily={theme.fontFamilies.sans.join(', ')}
            transform={`translate(${item.x} 26)`}
            textAnchor={item.anchor}
          >
            {item.label}
          </SvgText>
        ))}
      </Svg>
    </View>
  )
}

const LumenHeatmapPlot = ({
  model,
  colorScale,
  labels,
  formatValue
}: {
  model: NativeHeatmapModel
  colorScale: LumenHeatmapOptions['colorScale']
  labels: LumenChartLabels
  formatValue: (value: number) => string
}): ReactElement => {
  const theme = useLumenTheme()
  const [width, setWidth] = useState(320)
  const left = Math.min(width * 0.3, getLumenChartAxisPadding(model.yTicks.map(tick => tick.label)))
  const plotWidth = width - left - 16
  const x = (position: number) => left + ((position - 120) * plotWidth) / 496
  const y = (position: number) => 8 + ((position - 24) * 208) / 248
  const columns = nativeHeatmapColumns(model)

  const ticks = getLumenChartCategoryTicks(
    columns.map(column => column.label),
    {
      start: left,
      end: width - 16,
      positions: columns.map((_, index) => left + ((index + 0.5) * plotWidth) / columns.length)
    }
  )

  const hasMissing = model.cells.some(cell => cell.value === null || !Number.isFinite(cell.value))
  const rowTicks = model.yTicks.filter((_, index) => index % Math.max(1, Math.ceil(model.yTicks.length / 12)) === 0)

  return (
    <View
      style={{ gap: theme.spacing.sm }}
      onLayout={event => {
        const nextWidth = event.nativeEvent.layout.width

        if (Number.isFinite(nextWidth) && nextWidth > 0) setWidth(Math.max(160, Math.floor(nextWidth)))
      }}
    >
      <ScrollView horizontal>
        <Svg
          {...resolveLumenHiddenSvgProps(Platform.OS)}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          height={256}
          width={width}
        >
          {model.cells.map(cell => {
            const mix = getLumenHeatmapColorMix(cell.value, model.domain, colorScale, model.midpoint)
            const cellWidth = Math.max(0, (cell.width * plotWidth) / 496 - 2)
            const cellHeight = Math.max(0, (cell.height * 208) / 248 - 2)
            const missingMarkSize = Math.min(4, cellWidth / 2, cellHeight / 2)

            return (
              <G
                key={JSON.stringify([cell.x, cell.y])}
                transform={`translate(${x(cell.xCoordinate) + 1} ${y(cell.yCoordinate) + 1})`}
              >
                <Rect
                  fill={mix ? theme.chartColors[mix.base] : theme.colors.surfaceMuted}
                  height={cellHeight}
                  width={cellWidth}
                  rx={2}
                />
                {mix ? (
                  <Rect
                    fill={theme.chartColors[mix.overlay]}
                    fillOpacity={mix.ratio}
                    height={cellHeight}
                    width={cellWidth}
                    rx={2}
                  />
                ) : (
                  <Path
                    d={`M ${(cellWidth - missingMarkSize) / 2} ${(cellHeight - missingMarkSize) / 2} l ${missingMarkSize} ${missingMarkSize} m ${-missingMarkSize} 0 l ${missingMarkSize} ${-missingMarkSize}`}
                    stroke={theme.colors.inkSoft}
                    strokeWidth={1}
                  />
                )}
              </G>
            )
          })}
          {ticks.map(tick => (
            <SvgText
              key={tick.index}
              fill={theme.colors.inkSoft}
              fontSize={12}
              fontFamily={theme.fontFamilies.sans.join(', ')}
              textAnchor={tick.textAnchor}
              transform={`translate(${tick.position} 240)`}
            >
              {tick.label}
            </SvgText>
          ))}
          {rowTicks.map(tick => (
            <SvgText
              key={JSON.stringify(tick.value)}
              fill={theme.colors.inkSoft}
              fontSize={12}
              fontFamily={theme.fontFamilies.sans.join(', ')}
              textAnchor="end"
              transform={`translate(${left - 8} ${y(tick.position) + 4})`}
            >
              {getLumenChartCategoryTicks([tick.label], { start: 0, end: left - 12 })[0]?.label ?? ''}
            </SvgText>
          ))}
        </Svg>
      </ScrollView>
      <LumenHeatmapLegend
        model={model}
        colorScale={colorScale}
        width={width}
        labels={labels}
        formatValue={formatValue}
      />
      {hasMissing && (
        <Text style={{ color: theme.colors.inkSoft, fontSize: theme.fontSizes.sm }}>{`× ${labels.notAvailable}`}</Text>
      )}
    </View>
  )
}

export const LumenHeatmap = ({
  colorScale = 'sequential',
  data,
  description,
  domain,
  formatCategory,
  formatValue,
  heading,
  label,
  labels,
  midpoint,
  showData = true,
  style,
  summary,
  ...props
}: LumenHeatmapProps): ReactElement => {
  const theme = useLumenTheme()
  const categoryFormatter = resolveLumenChartCategoryFormatter(formatCategory)

  const model = createLumenHeatmapModel(
    normalizeLumenHeatmapData(data).map(datum => ({
      ...datum,
      xLabel: datum.xLabel ?? categoryFormatter(datum.x),
      yLabel: datum.yLabel ?? categoryFormatter(datum.y)
    })),
    { colorScale, ...(domain ? { domain } : {}), ...(midpoint === undefined ? {} : { midpoint }) }
  )

  const availableCells = model.cells.filter(cell => cell.value !== null && Number.isFinite(cell.value))
  const chartLabels = resolveLumenChartLabels(labels)
  const resolvedSummary = summary ?? chartLabels.formatHeatmapSummary(availableCells.length)
  const valueFormatter = resolveLumenChartValueFormatter(formatValue)

  return (
    <LumenChartFrame
      label={label}
      style={style}
      summary={resolvedSummary}
      {...props}
      {...(heading === undefined ? {} : { heading })}
      {...(description === undefined ? {} : { description })}
    >
      {availableCells.length > 0 ? (
        <LumenHeatmapPlot model={model} colorScale={colorScale} labels={chartLabels} formatValue={valueFormatter} />
      ) : (
        <Text style={{ color: theme.colors.inkSoft }}>{chartLabels.empty}</Text>
      )}
      {showData && (
        <LumenChartStructuredDataList
          labels={chartLabels}
          rows={model.cells.map(datum => ({
            id: JSON.stringify([datum.x, datum.y]),
            label: `${datum.xLabel ?? categoryFormatter(datum.x)}, ${datum.yLabel ?? categoryFormatter(datum.y)}: ${
              datum.value === null || !Number.isFinite(datum.value)
                ? chartLabels.notAvailable
                : valueFormatter(datum.value)
            }`
          }))}
        />
      )}
    </LumenChartFrame>
  )
}

export interface LumenRangeChartProps extends Omit<ViewProps, 'children'> {
  data: readonly LumenRangeDatum[]
  description?: string
  formatCategory?: (value: number | string) => string
  formatValue?: (value: number) => string
  heading?: string
  label: string
  labels?: Partial<LumenChartLabels>
  showData?: boolean
  summary?: string
  tone?: LumenChartTone
}

const rangePadding = 44

export const LumenRangeChart = ({
  data,
  formatCategory,
  formatValue,
  label,
  labels,
  showData = true,
  style,
  summary,
  tone,
  ...props
}: LumenRangeChartProps): ReactElement => {
  const theme = useLumenTheme()
  const chartLayout = useLumenChartLayout()
  const { height, width } = chartLayout
  const draft = createLumenRangeGeometry(data, { height, padding: rangePadding, width })
  const paddingLeft = getLumenChartAxisPadding(formatLumenNativeValueAxis(draft.ticks, formatValue).labels)
  const geometry = createLumenRangeGeometry(data, { height, padding: rangePadding, paddingLeft, width })
  const axis = formatLumenNativeValueAxis(geometry.ticks, formatValue)
  const { plot } = geometry
  const hasData = geometry.points.length > 0
  const chartLabels = resolveLumenChartLabels(labels)
  const resolvedSummary = summary ?? chartLabels.formatRangeSummary(geometry.points.length)
  const color = lumenChartToneColor(resolveLumenChartTone(tone), theme)
  const categoryFormatter = resolveLumenChartCategoryFormatter(formatCategory)
  const valueFormatter = resolveLumenChartValueFormatter(formatValue)

  // Every day keeps its label, including days whose interval is unavailable.
  const categoryTicks = getLumenChartCategoryTicks(
    data.map(datum => datum.xLabel ?? categoryFormatter(datum.x)),
    {
      bounds: { end: width, start: 0 },
      end: plot.right,
      positions: getLumenRangeChartPositions(data.length, plot),
      start: plot.left
    }
  )

  return (
    <LumenChartFrame label={label} style={style} summary={resolvedSummary} {...props}>
      {hasData ? (
        <View
          accessibilityLabel={chartLabels.chartData}
          onLayout={chartLayout.onLayout}
          style={{ alignSelf: 'stretch' }}
        >
          <Svg height={height} viewBox={`0 0 ${width} ${height}`} width={width}>
            {renderLumenChartValueGrid({
              labels: axis.labels,
              theme,
              ticks: axis.ticks,
              x1: plot.left,
              x2: plot.right,
              y: tick => scaleLumenChartValue(tick, geometry.domain, plot.bottom, plot.top)
            })}
            {categoryTicks.map(tick => (
              <SvgText
                fill={theme.colors.inkMuted}
                fontFamily={theme.fontFamilies.sans.join(', ')}
                fontSize={12}
                key={tick.index}
                textAnchor={tick.textAnchor}
                transform={`translate(${tick.position} ${height - 16})`}
              >
                {tick.label}
              </SvgText>
            ))}
            <Path
              d={geometry.areaPath}
              fill={color}
              fillOpacity={lumenChartOpacities.area}
              stroke={color}
              strokeLinejoin="round"
              strokeWidth={lumenChartStrokeWidths.series}
            />
            {/* Each day's interval is a quiet dashed guide inside the band, as on the web. */}
            {geometry.points.map(point => (
              <Line
                key={point.id ?? `${typeof point.x}:${String(point.x)}`}
                stroke={color}
                strokeDasharray="2 3"
                strokeOpacity={0.45}
                strokeWidth={1}
                x1={point.xCoordinate}
                x2={point.xCoordinate}
                y1={point.highCoordinate}
                y2={point.lowCoordinate}
              />
            ))}
          </Svg>
        </View>
      ) : (
        <Text style={{ color: theme.colors.inkMuted }}>{chartLabels.empty}</Text>
      )}
      {showData ? (
        <LumenChartStructuredDataList
          labels={chartLabels}
          rows={data.map(datum => ({
            id: datum.id ?? `${typeof datum.x}:${String(datum.x)}`,
            label: `${datum.xLabel ?? categoryFormatter(datum.x)}: ${
              datum.low === null || !Number.isFinite(datum.low) ? chartLabels.notAvailable : valueFormatter(datum.low)
            } to ${
              datum.high === null || !Number.isFinite(datum.high)
                ? chartLabels.notAvailable
                : valueFormatter(datum.high)
            }`
          }))}
        />
      ) : null}
    </LumenChartFrame>
  )
}

export interface LumenComboChartProps extends LumenDataChartProps {
  series: readonly LumenComboSeries[]
}

export const LumenComboChart = ({
  formatCategory,
  formatValue,
  label,
  labels,
  onSelectionChange,
  selectedSeriesId,
  selectedX,
  series,
  showData = true,
  summary,
  ...props
}: LumenComboChartProps): ReactElement => {
  const theme = useLumenTheme()
  const chartLayout = useLumenChartLayout()
  const valueFormatter = resolveLumenChartValueFormatter(formatValue)
  const chartLabels = resolveLumenChartLabels(labels)
  const { width, height } = chartLayout
  const padding = 44
  const categories = getLumenChartCategories(series)

  const aligned = series.map(item => ({
    ...item,
    data: alignLumenChartSeries(item, categories).data
  }))

  const domain = getLumenChartAxisDomain(aligned.flatMap(item => item.data.map(datum => datum.y)))

  const barSeries = aligned.filter(item => item.mark === 'bar')
  const lineSeries = aligned.filter(item => item.mark !== 'bar')
  const hasBars = barSeries.length > 0
  const axis = resolveLumenNativeValueAxis(domain, formatValue)

  const bars = createLumenBarGeometry(barSeries, {
    domain,
    height,
    width,
    ...(formatValue === undefined ? {} : { formatValue })
  })

  const plotTop = hasBars ? bars.margin.top : padding
  const plotBottom = height - (hasBars ? bars.margin.bottom : padding)
  const plotLeft = hasBars ? bars.margin.left : getLumenChartAxisPadding(axis.labels, padding)
  const plotRight = width - (hasBars ? bars.margin.right : padding)

  const categoryPositions = new Map(
    bars.categories.map(category => [`${typeof category.category}:${String(category.category)}`, category.x])
  )

  const drawableWidth = width - padding * 2

  const alignComboLineDatum = (datum: LumenChartDatum): LumenChartDatum => {
    if (!hasBars) return datum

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
    ...(hasBars
      ? {
          paddingBottom: bars.margin.bottom,
          paddingTop: bars.margin.top,
          xDomain: { max: 1, min: 0 },
          xScale: 'linear' as const
        }
      : { paddingLeft: plotLeft })
  }

  const categoryTicks = getLumenChartCategoryTicks(
    categories.map(category => getLumenChartCategoryLabel(aligned, category, formatCategory)),
    {
      bounds: { end: width, start: 0 },
      end: plotRight,
      start: plotLeft,
      ...(hasBars ? { positions: bars.categories.map(category => category.x) } : {})
    }
  )

  const resolvedSummary = summary ?? formatLumenChartSummary(series, valueFormatter, chartLabels)
  const gradientId = useLumenChartId('lumen-combo-area')

  return (
    <LumenChartFrame label={label} summary={resolvedSummary} {...props}>
      {hasLumenChartData(series) ? (
        <View
          accessibilityLabel={chartLabels.chartData}
          onLayout={chartLayout.onLayout}
          style={{ alignSelf: 'stretch' }}
        >
          <Svg height={height} viewBox={`0 0 ${width} ${height}`} width={width}>
            {renderLumenChartValueGrid({
              labels: axis.labels,
              theme,
              ticks: axis.ticks,
              x1: plotLeft,
              x2: plotRight,
              y: tick => scaleLumenChartValue(tick, domain, plotBottom, plotTop)
            })}
            {categoryTicks.map(tick => (
              <SvgText
                fill={theme.colors.inkMuted}
                fontFamily={theme.fontFamilies.sans.join(', ')}
                fontSize={12}
                key={tick.index}
                textAnchor={tick.textAnchor}
                transform={`translate(${tick.position} ${height - 16})`}
              >
                {tick.label}
              </SvgText>
            ))}
            {bars.marks.map(mark => (
              <Rect
                fill={lumenChartToneColor(mark.tone, theme)}
                height={mark.height}
                key={`${mark.seriesId}:${typeof mark.category}:${String(mark.category)}`}
                rx={4}
                transform={`translate(${mark.x} ${mark.y})`}
                width={mark.width}
              />
            ))}
            {lineSeries.map((item, index) => {
              const geometry = createLumenLineGeometry(item.data.map(alignComboLineDatum), lineGeometryOptions)
              const tone = resolveLumenChartTone(item.tone, index + barSeries.length)
              const color = lumenChartToneColor(tone, theme)
              const areaId = `${gradientId}-${index}`

              // The overlay uses the web line series styling: its tone's dash and ringed markers.
              return (
                <Fragment key={item.id}>
                  {item.mark === 'area' ? renderLumenChartAreaGradient(color, areaId) : null}
                  {item.mark === 'area'
                    ? geometry.areaPaths.map(path => <Path d={path} fill={`url(#${areaId})`} key={path} />)
                    : null}
                  <Path
                    d={geometry.path}
                    fill="none"
                    stroke={color}
                    {...lumenLineDashProps(tone)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={lumenChartStrokeWidths.series}
                  />
                  {renderLumenLineMarkers({ color, points: geometry.points, radius: 3.5, step: 1, theme })}
                </Fragment>
              )
            })}
          </Svg>
        </View>
      ) : (
        <Text style={{ color: theme.colors.inkMuted }}>{chartLabels.empty}</Text>
      )}
      {hasLumenChartData(series) ? (
        <LumenChartLegend
          items={[
            ...lumenSeriesLegendItems(barSeries, theme),
            ...lumenSeriesLegendItems(lineSeries, theme, barSeries.length)
          ]}
          label={chartLabels.chartLegend}
        />
      ) : null}
      {showData ? (
        <LumenChartDataList
          formatCategory={formatCategory}
          formatValue={valueFormatter}
          labels={chartLabels}
          series={series}
          {...(onSelectionChange ? { onSelect: onSelectionChange } : {})}
          {...(selectedSeriesId === undefined ? {} : { selectedSeriesId })}
          {...(selectedX === undefined ? {} : { selectedX })}
        />
      ) : null}
    </LumenChartFrame>
  )
}

interface LumenIntervalChartProps extends Omit<ViewProps, 'children'> {
  description?: string
  formatValue?: (value: number) => string
  heading?: string
  label: string
  labels?: Partial<LumenChartLabels>
  showData?: boolean
  summary?: string
  valueLabel?: string
}

export interface LumenWaterfallChartProps extends LumenIntervalChartProps {
  data: readonly LumenWaterfallDatum[]
}

export interface LumenHistogramProps extends LumenIntervalChartProps {
  data: readonly LumenHistogramBin[]
  formatBoundary?: (value: number) => string
  frequency?: 'count' | 'density'
  tone?: LumenChartTone
}

type LumenNativeIntervalModel =
  | ReturnType<typeof createLumenWaterfallGeometry>
  | ReturnType<typeof createLumenHistogramGeometry>

const nativeIntervalValueLabel = (model: LumenNativeIntervalModel, text: Readonly<LumenChartLabels>): string => {
  if (!('frequency' in model)) return text.value

  return model.frequency === 'density' ? text.density : text.count
}

const nativeIntervalRows = (
  model: LumenNativeIntervalModel,
  text: Readonly<LumenChartLabels>,
  title: string,
  formatBoundary: (value: number) => string,
  formatValue: (value: number) => string
): { id: string; label: string }[] =>
  model.marks.map((mark, index) => {
    const count =
      'bins' in model && model.frequency === 'density'
        ? `, ${text.count}: ${formatValue(model.bins[index]?.count ?? 0)}`
        : ''

    return {
      id: mark.key,
      label:
        `${mark.label}, ${text.start}: ${formatBoundary(mark.start)}, ${text.end}: ${formatBoundary(mark.end)}, ` +
        `${title}: ${formatValue(mark.value)}${count}`
    }
  })

const LumenIntervalPlot = ({ model, label }: { model: LumenNativeIntervalModel; label: string }): ReactElement => {
  const theme = useLumenTheme()

  return (
    <ScrollView accessibilityLabel={label} horizontal>
      <Svg {...resolveLumenHiddenSvgProps(Platform.OS)} height={model.height} width={model.width}>
        {renderLumenChartValueGrid({
          labels: model.tickLabels,
          theme,
          ticks: model.ticks,
          x1: model.left,
          x2: model.right,
          y: model.y
        })}
        {'connectors' in model &&
          model.connectors.map(connector => (
            <Line
              key={`${connector.x1}:${connector.x2}`}
              stroke={theme.colors.inkSoft}
              strokeDasharray="4 4"
              x1={connector.x1}
              x2={connector.x2}
              y1={connector.y}
              y2={connector.y}
            />
          ))}
        {/* Histogram bins nearly touch, as on the web: square corners and the core 1pt gap. */}
        {model.marks.map(mark => (
          <Rect
            fill={lumenChartToneColor(mark.tone, theme)}
            height={mark.height}
            key={mark.key}
            rx={'bins' in model ? 0 : 2}
            transform={`translate(${mark.x} ${mark.y})`}
            width={mark.width}
          />
        ))}
        {model.categoryTicks.map(tick => (
          <SvgText
            fill={theme.colors.inkMuted}
            fontFamily={theme.fontFamilies.sans.join(', ')}
            fontSize={12}
            key={tick.index}
            textAnchor={tick.textAnchor}
            transform={`translate(${tick.position} ${model.height - 12})`}
          >
            {tick.label}
          </SvgText>
        ))}
      </Svg>
    </ScrollView>
  )
}

const LumenIntervalChart = ({
  formatValue: formatValueOption,
  labels,
  createModel,
  showData = true,
  summary,
  valueLabel,
  ...props
}: LumenIntervalChartProps & {
  createModel: (width: number) => LumenNativeIntervalModel
}): ReactElement => {
  const [width, setWidth] = useState(320)
  const model = createModel(width)
  const theme = useLumenTheme()
  const text = resolveLumenChartLabels(labels)
  // Exact values stay in full; only the axis ticks inside the model use the compact rule.
  const formatValue = resolveLumenChartValueFormatter(formatValueOption)
  // Histogram rows name bins with the same boundary format as the axis, as on the web.
  const formatBoundary = 'formatBoundary' in model ? model.formatBoundary : formatValue
  const valueTitle = valueLabel ?? nativeIntervalValueLabel(model, text)
  const series = [{ id: 'values', label: valueTitle, data: model.marks.map(mark => ({ x: mark.key, y: mark.value })) }]
  const hasData = model.marks.length > 0
  const factualSummary = model.valid ? formatLumenChartSummary(series, formatValue, text) : text.invalidData

  return (
    <LumenChartFrame {...props} summary={summary ?? factualSummary}>
      {hasData ? (
        <>
          <Text style={{ color: theme.colors.inkSoft, fontSize: theme.fontSizes.sm }}>{valueTitle}</Text>
          <View
            onLayout={event => {
              const measured = event.nativeEvent.layout.width

              if (Number.isFinite(measured) && measured > 0) setWidth(Math.max(240, Math.floor(measured)))
            }}
          >
            <LumenIntervalPlot model={model} label={text.chartData} />
          </View>
        </>
      ) : (
        <Text accessibilityRole="alert" style={{ color: theme.colors.inkSoft }}>
          {model.valid ? text.empty : text.invalidData}
        </Text>
      )}
      {showData && hasData && (
        <LumenChartStructuredDataList
          labels={text}
          rows={nativeIntervalRows(model, text, valueTitle, formatBoundary, formatValue)}
        />
      )}
    </LumenChartFrame>
  )
}

export const LumenWaterfallChart = ({ data, formatValue, ...props }: LumenWaterfallChartProps): ReactElement => (
  <LumenIntervalChart
    {...props}
    {...(formatValue === undefined ? {} : { formatValue })}
    createModel={width =>
      createLumenWaterfallGeometry(data, {
        axisFontSize: 12,
        ...(formatValue === undefined ? {} : { formatValue }),
        width,
        height: 260
      })
    }
  />
)

export const LumenHistogram = ({
  data,
  formatBoundary,
  formatValue,
  frequency = 'count',
  tone = 'series-1',
  ...props
}: LumenHistogramProps): ReactElement => (
  <LumenIntervalChart
    {...props}
    {...(formatValue === undefined ? {} : { formatValue })}
    createModel={width =>
      createLumenHistogramGeometry(data, {
        axisFontSize: 12,
        ...(formatBoundary === undefined ? {} : { formatBoundary }),
        ...(formatValue === undefined ? {} : { formatValue }),
        frequency,
        tone,
        width,
        height: 260
      })
    }
  />
)

export interface LumenBulletChartProps extends LumenIntervalChartProps, LumenBulletOptions {
  target: number
  targetLabel?: string
  tone?: LumenChartTone
  value: number | null
}

type ResolvedNativeBulletProps = LumenBulletChartProps &
  Required<Pick<LumenBulletChartProps, 'formatValue' | 'showData' | 'targetLabel' | 'tone'>> & {
    /** Only the consumer formatter, so default axis ticks follow the core compact format. */
    formatTick: ((value: number) => string) | undefined
  }

const resolveNativeBulletProps = (props: LumenBulletChartProps): ResolvedNativeBulletProps => ({
  ...props,
  formatTick: props.formatValue,
  formatValue: props.formatValue ?? defaultLumenChartValueFormatter,
  showData: props.showData ?? true,
  targetLabel: props.targetLabel ?? 'Target',
  tone: props.tone ?? 'series-1'
})

const isNeutralBulletBand = (tone: LumenChartTone | undefined): boolean => tone === undefined || tone === 'neutral'

/**
 * Web qualitative bands: neutral bands step from `surfaceStrong` toward `line`, so later bands read
 * stronger; toned bands keep their color at the web's stepped opacity.
 */
const LumenBulletBand = ({
  count,
  index,
  range
}: {
  count: number
  index: number
  range: ReturnType<typeof createLumenBulletGeometry>['ranges'][number]
}): ReactElement => {
  const theme = useLumenTheme()
  const step = getLumenBulletBandStep(index, count)
  const neutral = isNeutralBulletBand(range.tone)

  return (
    <View
      style={{
        backgroundColor: neutral ? theme.colors.surfaceStrong : lumenChartToneColor(range.tone ?? 'neutral', theme),
        borderColor: theme.colors.surface,
        borderRightWidth: 1,
        bottom: 0,
        left: `${range.startRatio * 100}%`,
        opacity: neutral ? 1 : 0.08 + step * 0.14,
        position: 'absolute',
        top: 0,
        width: `${(range.endRatio - range.startRatio) * 100}%`
      }}
    >
      {neutral && step > 0 ? (
        <View
          style={{
            backgroundColor: theme.colors.line,
            bottom: 0,
            left: 0,
            opacity: step,
            position: 'absolute',
            right: 0,
            top: 0
          }}
        />
      ) : null}
    </View>
  )
}

const nativeBulletRows = (
  model: ReturnType<typeof createLumenBulletGeometry>,
  actual: string,
  title: string,
  targetLabel: string,
  formatValue: (value: number) => string
) => {
  if (!model.valid) return []

  return [
    { id: 'actual', label: `${title}: ${actual}` },
    { id: 'target', label: `${targetLabel}: ${formatValue(model.target)}` },
    ...model.ranges.map(range => ({
      id: `range:${range.end}`,
      label: `${range.label}: ${formatValue(range.start)}–${formatValue(range.end)}`
    }))
  ]
}

const LumenBulletContent = ({
  domain,
  formatTick,
  formatValue,
  labels,
  ranges,
  showData,
  summary,
  target,
  targetLabel,
  tone,
  value,
  valueLabel,
  ...props
}: ResolvedNativeBulletProps): ReactElement => {
  const theme = useLumenTheme()
  const text = resolveLumenChartLabels(labels)

  const model = createLumenBulletGeometry(value, target, { domain, ranges })
  const title = valueLabel ?? text.value
  const actual = model.valid && value !== null ? formatValue(value) : text.notAvailable
  const factual = model.valid ? `${title}: ${actual}. ${targetLabel}: ${formatValue(target)}.` : text.invalidData
  const rows = nativeBulletRows(model, actual, title, targetLabel, formatValue)

  // As on the web, the core min/mid/max ticks stay; only their labels use the shared axis format.
  // An invalid model has no ticks, so application formatters never run.
  const tickValues = model.ticks.map(tick => tick.value)

  const axisTicks = model.valid
    ? createLumenNativeAxisTicks(formatLumenNativeValueAxis(tickValues, formatTick), model.domain)
    : []

  return (
    <LumenChartFrame {...props} summary={summary ?? factual}>
      {model.valid ? (
        <>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: theme.spacing.md
            }}
          >
            <View style={{ gap: theme.spacing.xs }}>
              <Text style={{ color: theme.colors.inkSoft, fontSize: theme.fontSizes.sm }}>{title}</Text>
              <Text style={{ color: theme.colors.ink, fontSize: 40, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                {actual}
              </Text>
            </View>
            <Text style={{ color: theme.colors.inkSoft, fontSize: theme.fontSizes.sm }}>
              {targetLabel}: <Text style={{ color: theme.colors.ink, fontWeight: '700' }}>{formatValue(target)}</Text>
            </Text>
          </View>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            aria-hidden
            style={{ paddingVertical: theme.spacing.sm, gap: theme.spacing.md }}
          >
            <View style={{ height: 40 }}>
              {/* The rounded track clips the bands and bar; the target marker overhangs it. */}
              <View
                style={{
                  backgroundColor: theme.colors.surfaceMuted,
                  borderRadius: theme.radii.full,
                  height: 40,
                  overflow: 'hidden'
                }}
              >
                {model.ranges.map((range, index) => (
                  <LumenBulletBand count={model.ranges.length} index={index} key={range.end} range={range} />
                ))}
                {value !== null && (
                  <View
                    style={{
                      position: 'absolute',
                      top: 12,
                      height: 16,
                      left: `${model.valueStartRatio * 100}%`,
                      width: `${model.valueWidthRatio * 100}%`,
                      borderRadius: theme.radii.full,
                      backgroundColor: lumenChartToneColor(tone, theme)
                    }}
                  />
                )}
              </View>
              <View
                style={{
                  position: 'absolute',
                  top: -6,
                  bottom: -6,
                  left: `${model.targetRatio * 100}%`,
                  width: 2,
                  marginLeft: -1,
                  backgroundColor: theme.colors.ink,
                  borderRadius: 1
                }}
              />
            </View>
            <LumenChartAxisTicks ticks={axisTicks} />
          </View>
          {model.ranges.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md }}>
              {model.ranges.map(range => (
                <View key={range.end} style={{ gap: theme.spacing.xs }}>
                  <Text style={{ color: theme.colors.ink, fontSize: theme.fontSizes.xs, fontWeight: '600' }}>
                    {range.label}
                  </Text>
                  <Text style={{ color: theme.colors.inkSoft, fontSize: theme.fontSizes.xs }}>
                    {formatValue(range.start)}–{formatValue(range.end)}
                  </Text>
                </View>
              ))}
            </View>
          )}
          {showData && <LumenChartStructuredDataList labels={text} rows={rows} />}
        </>
      ) : (
        <Text accessibilityRole="alert" style={{ color: theme.colors.inkSoft }}>
          {text.invalidData}
        </Text>
      )}
    </LumenChartFrame>
  )
}

export const LumenBulletChart = (props: LumenBulletChartProps): ReactElement => (
  <LumenBulletContent {...resolveNativeBulletProps(props)} />
)

export interface LumenComparisonChartProps extends LumenIntervalChartProps, Omit<LumenComparisonOptions, 'paired'> {
  data: readonly LumenComparisonDatum[]
  referenceLabel?: string
}

type ResolvedComparisonProps = LumenComparisonChartProps &
  Required<Pick<LumenComparisonChartProps, 'formatValue' | 'referenceLabel' | 'showData'>> & {
    /** Only the consumer formatter, so default axis ticks follow the core compact format. */
    formatTick: ((value: number) => string) | undefined
  }

const resolveComparisonProps = (props: LumenComparisonChartProps): ResolvedComparisonProps => ({
  ...props,
  formatTick: props.formatValue,
  formatValue: props.formatValue ?? defaultLumenChartValueFormatter,
  referenceLabel: props.referenceLabel ?? 'Before',
  showData: props.showData ?? true
})

const LumenComparisonChart = ({
  data,
  domain,
  paired,
  formatTick,
  formatValue,
  labels,
  referenceLabel,
  valueLabel,
  showData,
  summary,
  ...props
}: ResolvedComparisonProps & { paired: boolean }): ReactElement => {
  const theme = useLumenTheme()
  const text = resolveLumenChartLabels(labels)
  const title = valueLabel ?? text.value
  const model = createLumenComparisonGeometry(data, { domain, paired })
  const format = (value: number | null) => (value === null ? text.notAvailable : formatValue(value))

  // As on the web, the core min/mid/max ticks stay; only their labels use the shared axis format.
  const axisTicks =
    model.valid && model.rows.length > 0
      ? createLumenNativeAxisTicks(formatLumenNativeValueAxis(model.ticks, formatTick), model.domain)
      : []

  const rows = model.rows.map(row => ({
    id: row.id,
    label: `${row.label}. ${paired ? `${referenceLabel}: ${format(row.reference)}. ` : ''}${title}: ${format(row.value)}.`
  }))

  return (
    <LumenChartFrame
      {...props}
      summary={summary ?? (model.valid ? `${text.category}: ${rows.length}.` : text.invalidData)}
    >
      {!model.valid || !rows.length ? (
        <Text style={{ color: theme.colors.inkSoft }}>{model.valid ? text.empty : text.invalidData}</Text>
      ) : (
        <>
          <Text style={{ color: theme.colors.inkSoft, fontSize: theme.fontSizes.xs }}>
            {paired ? `${referenceLabel} → ${title}` : title}
          </Text>
          {model.rows.map((row, index) => {
            const color = lumenChartToneColor(resolveLumenChartTone(row.tone, index), theme)

            return (
              <View key={row.id} style={{ gap: theme.spacing.xs, paddingHorizontal: 8 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: theme.spacing.sm
                  }}
                >
                  <Text style={{ color: theme.colors.ink, fontSize: theme.fontSizes.sm }}>{row.label}</Text>
                  <Text
                    style={{ color: theme.colors.inkSoft, fontSize: theme.fontSizes.sm, fontVariant: ['tabular-nums'] }}
                  >
                    {paired ? `${format(row.reference)} → ` : ''}
                    <Text style={{ fontWeight: '700', color: theme.colors.ink }}>{format(row.value)}</Text>
                  </Text>
                </View>
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  aria-hidden
                  style={{ height: 24 }}
                >
                  <View
                    style={{
                      position: 'absolute',
                      top: 11.5,
                      height: 1,
                      left: 0,
                      right: 0,
                      backgroundColor: theme.colors.line
                    }}
                  />
                  {row.valuePosition !== null && row.referencePosition !== null && (
                    <View
                      style={{
                        position: 'absolute',
                        top: 10,
                        height: 4,
                        left: `${row.start * 100}%`,
                        width: `${row.width * 100}%`,
                        backgroundColor: color,
                        opacity: 0.5
                      }}
                    />
                  )}
                  {paired && row.referencePosition !== null && (
                    <View
                      style={{
                        position: 'absolute',
                        top: 7,
                        height: 10,
                        width: 10,
                        marginLeft: -5,
                        left: `${row.referencePosition * 100}%`,
                        borderRadius: 5,
                        borderWidth: 2,
                        borderColor: color,
                        backgroundColor: theme.colors.surface
                      }}
                    />
                  )}
                  {row.valuePosition !== null && (
                    <View
                      style={{
                        position: 'absolute',
                        top: 5,
                        height: 14,
                        width: 14,
                        marginLeft: -7,
                        left: `${row.valuePosition * 100}%`,
                        borderRadius: 7,
                        borderWidth: 2,
                        borderColor: theme.colors.surface,
                        backgroundColor: color
                      }}
                    />
                  )}
                </View>
              </View>
            )
          })}
          {/* The margin matches the rows' padding so each label sits under its track position. */}
          <View style={{ marginHorizontal: 8 }}>
            <LumenChartAxisTicks ticks={axisTicks} />
          </View>
          {showData && <LumenChartStructuredDataList labels={text} rows={rows} />}
        </>
      )}
    </LumenChartFrame>
  )
}

export const LumenLollipopChart = (props: LumenComparisonChartProps): ReactElement => (
  <LumenComparisonChart {...resolveComparisonProps(props)} paired={false} />
)
export const LumenDumbbellChart = (props: LumenComparisonChartProps): ReactElement => (
  <LumenComparisonChart {...resolveComparisonProps(props)} paired />
)

export interface LumenCalendarHeatmapProps extends LumenIntervalChartProps, LumenCalendarHeatmapOptions {
  data: readonly LumenCalendarHeatmapDatum[]
  formatDate?: (date: string) => string
  /**
   * BCP 47 locale for the default month, weekday, date and value formats. Defaults to the device
   * locale; explicit `formatDate`, `formatValue` and `weekdayLabels` still win.
   */
  locale?: string
  weekdayLabels?: readonly string[]
}

const createNativeCalendarDateFormatter =
  (locale: string | undefined) =>
  (date: string): string => {
    const options = { dateStyle: 'medium', timeZone: 'UTC' } as const
    const value = new Date(`${date}T00:00:00Z`)

    try {
      return new Intl.DateTimeFormat(locale, options).format(value)
    } catch {
      return new Intl.DateTimeFormat(undefined, options).format(value)
    }
  }

const nativeCalendarWeekdays = (locale: string | undefined): string[] => {
  const options = { timeZone: 'UTC', weekday: 'short' } as const
  let format: Intl.DateTimeFormat

  try {
    format = new Intl.DateTimeFormat(locale, options)
  } catch {
    format = new Intl.DateTimeFormat(undefined, options)
  }

  return Array.from({ length: 7 }, (_, index) => format.format(new Date(Date.UTC(2023, 0, index + 1))))
}

/** The runtime's resolved locale, so month labels follow the device like the default date format. */
const nativeDefaultLocale = (): string | undefined => {
  try {
    return new Intl.DateTimeFormat().resolvedOptions().locale
  } catch {
    return undefined
  }
}

const calendarMonthFontSize = 11

type NativeCalendarModel = ReturnType<typeof createLumenCalendarHeatmapGeometry>

/**
 * The calendar grid sized from its measured width: week columns share the room after the weekday
 * labels, and only a range too long for readable cells scrolls. Months are named under the grid.
 */
const LumenCalendarHeatmapGrid = ({
  locale,
  model,
  weekdayLabels,
  weekStartsOn
}: {
  locale: string | undefined
  model: NativeCalendarModel
  weekdayLabels: readonly string[]
  weekStartsOn: number
}): ReactElement => {
  const theme = useLumenTheme()
  // Like the other charts, the grid lays out at 320pt until the first measurement arrives.
  const [availableWidth, setAvailableWidth] = useState(320)

  const rows = Array.from({ length: 7 }, (_, day) => ({
    day,
    label: weekdayLabels[(day + weekStartsOn) % 7] ?? ''
  }))

  // As in a contribution graph, every other weekday row is labelled.
  const labelledRows = rows.filter(row => row.day % 2 === 0)

  const labelWidth =
    labelledRows.reduce(
      (widest, row) => Math.max(widest, estimateLumenChartLabelWidth(row.label, calendarMonthFontSize)),
      0
    ) + 8

  const layout = resolveLumenCalendarHeatmapLayout(availableWidth, model.weekCount, labelWidth)

  const months = selectLumenCalendarHeatmapMonthLabels(
    resolveLumenCalendarHeatmapMonthLabels(model, { locale: locale ?? nativeDefaultLocale() }),
    layout.pitch,
    calendarMonthFontSize
  )

  const gap = layout.pitch - layout.cell
  const mark = Math.max(3, Math.round(layout.cell * 0.28))
  const fontFamily = theme.fontFamilies.sans.join(', ')

  const plot = (
    <Svg height={layout.height} width={layout.width}>
      {labelledRows.map(row => (
        <SvgText
          fill={theme.colors.inkMuted}
          fontFamily={fontFamily}
          fontSize={calendarMonthFontSize}
          key={row.day}
          transform={`translate(0 ${row.day * layout.pitch + layout.cell / 2 + 4})`}
        >
          {row.label}
        </SvgText>
      ))}
      {model.cells.map(cell => (
        <G
          key={cell.date}
          transform={`translate(${layout.labelWidth + cell.week * layout.pitch + gap / 2} ${cell.day * layout.pitch})`}
        >
          {cell.ratio === null ? (
            <>
              <Rect
                fill={theme.colors.surfaceMuted}
                height={layout.cell}
                rx={3}
                stroke={theme.colors.line}
                strokeWidth={1}
                width={layout.cell}
              />
              <Path
                d={`M${mark},${mark}L${layout.cell - mark},${layout.cell - mark}M${mark},${layout.cell - mark}L${layout.cell - mark},${mark}`}
                stroke={theme.colors.inkMuted}
                strokeWidth={1}
              />
            </>
          ) : (
            <Rect
              fill={theme.chartColors.series1}
              fillOpacity={getLumenCalendarHeatmapOpacity(cell.ratio)}
              height={layout.cell}
              rx={3}
              width={layout.cell}
            />
          )}
        </G>
      ))}
      {months.map(month => (
        <SvgText
          fill={theme.colors.inkMuted}
          fontFamily={fontFamily}
          fontSize={calendarMonthFontSize}
          key={month.date}
          transform={`translate(${layout.labelWidth + month.week * layout.pitch + gap / 2} ${layout.height - 4})`}
        >
          {month.label}
        </SvgText>
      ))}
    </Svg>
  )

  return (
    <View
      onLayout={event => {
        const measured = event.nativeEvent.layout.width

        if (Number.isFinite(measured) && measured > 0) setAvailableWidth(Math.floor(measured))
      }}
      style={{ alignSelf: 'stretch' }}
    >
      {layout.scrolls ? (
        <ScrollView horizontal showsHorizontalScrollIndicator>
          {plot}
        </ScrollView>
      ) : (
        plot
      )}
    </View>
  )
}

const expandedChartSummary = (valid: boolean, count: number, text: LumenChartLabels): string =>
  valid ? `${text.count}: ${count}.` : text.invalidData

const calendarLegendTextStyle = (theme: LumenNativeChartTheme): TextStyle => ({
  color: theme.colors.inkSoft,
  fontSize: theme.fontSizes.xs,
  fontVariant: ['tabular-nums']
})

/** Web funnel and box plot rows: a 13pt ink-soft label and a 13pt ink tabular value. */
const chartRowLabelStyle = (theme: LumenNativeChartTheme): TextStyle => ({
  color: theme.colors.inkSoft,
  flexShrink: 1,
  fontSize: 13
})

const chartRowValueStyle = (theme: LumenNativeChartTheme): TextStyle => ({
  color: theme.colors.ink,
  fontSize: 13,
  fontVariant: ['tabular-nums'],
  fontWeight: '600'
})

/** A UTC calendar whose week columns fit the card, with month names and an exact date/value disclosure. */
export const LumenCalendarHeatmap = ({
  data,
  startDate,
  endDate,
  weekStartsOn,
  domain,
  formatDate: formatDateOption,
  formatValue: formatValueOption,
  labels,
  locale,
  showData = true,
  summary,
  weekdayLabels: weekdayLabelsOption,
  ...props
}: LumenCalendarHeatmapProps): ReactElement => {
  const theme = useLumenTheme()
  const text = resolveLumenChartLabels(labels)
  const formatDate = formatDateOption ?? createNativeCalendarDateFormatter(locale)
  const formatValue = formatValueOption ?? ((value: number) => formatLumenNativeChartValue(value, locale))
  const model = createLumenCalendarHeatmapGeometry(data, { startDate, endDate, weekStartsOn, domain })
  const available = model.cells.filter(cell => cell.value !== null).length
  const rows = model.cells.map(cell => ({
    id: cell.date,
    label: `${formatDate(cell.date)}: ${cell.value === null ? text.notAvailable : formatValue(cell.value)}.`
  }))

  // Invalid input never reaches application formatters.
  const legend = model.valid
    ? {
        high: `${text.high}: ${formatValue(model.domain.max)}`,
        low: `${text.low}: ${formatValue(model.domain.min)}`,
        missing: `× ${text.notAvailable}`
      }
    : { high: '', low: '', missing: '' }

  return (
    <LumenChartFrame {...props} summary={summary ?? expandedChartSummary(model.valid, available, text)}>
      {model.valid ? (
        <>
          {available === 0 && <Text style={{ color: theme.colors.inkSoft }}>{text.empty}</Text>}
          <Text style={{ color: theme.colors.inkSoft }}>
            {formatDate(startDate)} – {formatDate(endDate)}
          </Text>
          <View
            accessible={!showData}
            accessibilityLabel={rows.map(row => row.label).join(' ')}
            accessibilityElementsHidden={showData}
            importantForAccessibility={showData ? 'no-hide-descendants' : 'yes'}
            aria-hidden={showData}
          >
            <LumenCalendarHeatmapGrid
              locale={locale}
              model={model}
              weekdayLabels={weekdayLabelsOption ?? nativeCalendarWeekdays(locale)}
              weekStartsOn={weekStartsOn ?? 0}
            />
          </View>
          <View
            accessible
            accessibilityLabel={`${text.chartLegend}: ${legend.low}, ${legend.high}. ${legend.missing}`}
            style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}
          >
            <Text style={calendarLegendTextStyle(theme)}>{legend.low}</Text>
            {/* Five discrete swatches that match the cell ramp, instead of a continuous gradient. */}
            <View
              accessibilityElementsHidden
              aria-hidden
              importantForAccessibility="no-hide-descendants"
              style={{ flexDirection: 'row', gap: 3 }}
            >
              {lumenCalendarHeatmapRamp.map(opacity => (
                <View
                  key={opacity}
                  style={{
                    backgroundColor: theme.chartColors.series1,
                    borderRadius: 2,
                    height: 10,
                    opacity,
                    width: 10
                  }}
                />
              ))}
            </View>
            <Text style={calendarLegendTextStyle(theme)}>{legend.high}</Text>
            <Text style={calendarLegendTextStyle(theme)}>{legend.missing}</Text>
          </View>
          {showData && <LumenChartStructuredDataList labels={text} rows={rows} />}
        </>
      ) : (
        <Text accessibilityRole="alert" style={{ color: theme.colors.inkSoft }}>
          {text.invalidData}
        </Text>
      )}
    </LumenChartFrame>
  )
}

export interface LumenFunnelChartProps extends LumenIntervalChartProps {
  data: readonly LumenFunnelDatum[]
}

export const LumenFunnelChart = ({
  data,
  labels,
  formatValue = defaultLumenChartValueFormatter,
  showData = true,
  summary,
  ...props
}: LumenFunnelChartProps): ReactElement => {
  const theme = useLumenTheme()
  const text = resolveLumenChartLabels(labels)
  const model = createLumenFunnelGeometry(data)
  const format = (value: number | null) => (value === null ? text.notAvailable : formatValue(value))
  const rows = model.rows.map(row => ({
    id: row.id,
    label: `${row.label}: ${format(row.value)}.`
  }))

  return (
    <LumenChartFrame
      {...props}
      summary={summary ?? (model.valid ? `${text.count}: ${rows.length}.` : text.invalidData)}
    >
      {!model.valid || !model.rows.length ? (
        <Text style={{ color: theme.colors.inkSoft }}>{model.valid ? text.empty : text.invalidData}</Text>
      ) : (
        <>
          {model.rows.map((row, index) => (
            <View key={row.id} style={{ gap: theme.spacing.xs }}>
              <View
                accessible
                accessibilityLabel={`${row.label}: ${format(row.value)}`}
                style={{
                  alignItems: 'baseline',
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: theme.spacing.sm,
                  justifyContent: 'space-between'
                }}
              >
                <Text style={chartRowLabelStyle(theme)}>{row.label}</Text>
                <Text style={chartRowValueStyle(theme)}>{format(row.value)}</Text>
              </View>
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                aria-hidden
                style={{
                  height: 28,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: theme.colors.surfaceMuted,
                  borderRadius: 4,
                  overflow: 'hidden'
                }}
              >
                {row.ratio === null ? (
                  <Text style={{ color: theme.colors.inkMuted }}>×</Text>
                ) : (
                  <View
                    style={{
                      width: `${row.ratio * 100}%`,
                      height: 28,
                      // Each stage takes the next series color, cycling through the chart palette.
                      backgroundColor: lumenChartToneColor(resolveLumenChartTone(row.tone, index), theme),
                      borderRadius: 4
                    }}
                  />
                )}
              </View>
            </View>
          ))}
          {showData && <LumenChartStructuredDataList labels={text} rows={rows} />}
        </>
      )}
    </LumenChartFrame>
  )
}

export interface LumenBoxPlotProps extends LumenIntervalChartProps, LumenBoxPlotOptions {
  data: readonly LumenBoxPlotDatum[]
  statisticLabels?: Partial<LumenBoxPlotStatisticLabels>
}

export const LumenBoxPlot = ({
  data,
  domain,
  labels,
  statisticLabels,
  formatValue: formatValueOption,
  showData = true,
  summary,
  ...props
}: LumenBoxPlotProps): ReactElement => {
  const theme = useLumenTheme()
  const text = resolveLumenChartLabels(labels)
  const formatValue = resolveLumenChartValueFormatter(formatValueOption)

  const names = {
    min: 'Lower whisker',
    q1: 'First quartile',
    median: 'Median',
    q3: 'Third quartile',
    max: 'Upper whisker',
    outliers: 'Outliers',
    ...statisticLabels
  }

  const model = createLumenBoxPlotGeometry(data, { domain })
  const layout = useLumenChartLayout()
  // Whiskers, caps, and outlier rings stay inset from both plot edges.
  const width = Math.max(1, layout.width - lumenBoxPlotInset * 2)
  const format = (value: number | null) => (value === null ? text.notAvailable : formatValue(value))

  const axisTicks =
    model.valid && model.rows.length > 0
      ? createLumenNativeAxisTicks(formatLumenNativeValueAxis(model.ticks, formatValueOption), model.domain)
      : []

  const rows = model.rows.map(row => ({
    id: row.id,
    label: `${[
      row.label,
      `${names.min}: ${format(row.min)}`,
      `${names.q1}: ${format(row.q1)}`,
      `${names.median}: ${format(row.median)}`,
      `${names.q3}: ${format(row.q3)}`,
      `${names.max}: ${format(row.max)}`,
      `${names.outliers}: ${row.outliers?.length ? row.outliers.map(formatValue).join(', ') : text.notAvailable}`
    ].join('. ')}.`
  }))

  const x = (position: number) => lumenBoxPlotInset + position * width

  return (
    <LumenChartFrame
      {...props}
      summary={summary ?? (model.valid ? `${text.count}: ${rows.length}.` : text.invalidData)}
    >
      {!model.valid || !rows.length ? (
        <Text style={{ color: theme.colors.inkSoft }}>{model.valid ? text.empty : text.invalidData}</Text>
      ) : (
        <>
          {model.rows.map((row, index) => {
            const color = lumenChartToneColor(resolveLumenChartTone(row.tone, index), theme)
            const minimum = row.minPosition ?? 0
            const q1 = row.q1Position ?? 0
            const median = row.medianPosition ?? 0
            const q3 = row.q3Position ?? 0
            const maximum = row.maxPosition ?? 0
            const available = row.minPosition !== null

            return (
              <View
                key={row.id}
                onLayout={layout.onLayout}
                style={{ gap: theme.spacing.xs }}
                accessible={!showData}
                accessibilityLabel={rows[index]?.label}
              >
                <View
                  style={{
                    alignItems: 'baseline',
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: theme.spacing.sm,
                    justifyContent: 'space-between'
                  }}
                >
                  <Text style={chartRowLabelStyle(theme)}>{row.label}</Text>
                  <Text style={chartRowValueStyle(theme)}>{`${names.median}: ${format(row.median)}`}</Text>
                </View>
                <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
                  <Svg width={layout.width} height={44}>
                    {available ? (
                      <G>
                        <Line x1={x(minimum)} x2={x(maximum)} y1={22} y2={22} stroke={color} strokeWidth={2} />
                        {[
                          { id: 'min', position: minimum },
                          { id: 'max', position: maximum }
                        ].map(mark => (
                          <Line
                            key={mark.id}
                            x1={x(mark.position)}
                            x2={x(mark.position)}
                            y1={15}
                            y2={29}
                            stroke={color}
                            strokeWidth={2}
                          />
                        ))}
                        {/* An opaque surface under the 25% tint hides the whisker inside the box. */}
                        <Rect
                          transform={`translate(${x(q1)} 10)`}
                          width={Math.max(1, (q3 - q1) * width)}
                          height={24}
                          rx={3}
                          fill={theme.colors.surface}
                        />
                        <Rect
                          transform={`translate(${x(q1)} 10)`}
                          width={Math.max(1, (q3 - q1) * width)}
                          height={24}
                          rx={3}
                          fill={color}
                          fillOpacity={0.25}
                          stroke={color}
                          strokeWidth={1.5}
                        />
                        <Line x1={x(median)} x2={x(median)} y1={10} y2={34} stroke={theme.colors.ink} strokeWidth={2} />
                        {[...new Set(row.outlierPositions)].map(position => (
                          <Circle
                            key={position}
                            cx={x(position)}
                            cy={22}
                            r={3}
                            fill={theme.colors.surface}
                            stroke={color}
                            strokeWidth={1.5}
                          />
                        ))}
                      </G>
                    ) : (
                      <SvgText transform={`translate(${lumenBoxPlotInset} 28)`} fill={theme.colors.inkMuted}>
                        ×
                      </SvgText>
                    )}
                  </Svg>
                </View>
              </View>
            )
          })}
          {/* The margin matches the plot inset so each label sits under its value. */}
          <View style={{ marginHorizontal: lumenBoxPlotInset }}>
            <LumenChartAxisTicks ticks={axisTicks} />
          </View>
          {showData && <LumenChartStructuredDataList labels={text} rows={rows} />}
        </>
      )}
    </LumenChartFrame>
  )
}
