'use client'

import {
  createLumenDotChartModel,
  createLumenDotFlowModel,
  createLumenDotGlobeModel,
  createLumenDotProgressModel,
  encodeLumenDotChartData,
  formatLumenDotWavePeaks,
  formatLumenDotWaveTime,
  formatLumenMessageTemplate,
  type LumenDotChartItem,
  type LumenDotFlowBand,
  type LumenDotFlowItem,
  type LumenDotGlobeLabels,
  type LumenDotGlobeRoute,
  type LumenDotImageVariant,
  type LumenDotTone,
  type LumenDotWaveLabels,
  lumenDotChartStyleCount,
  lumenDotProgressDefaultPath,
  lumenDotWaveLabels,
  normalizeLumenDotCount,
  normalizeLumenDotImageVariant,
  resolveLumenMessageOverrides
} from '@santi020k/lumen-core'
import { Pause, Play } from '@santi020k/lumen-core/component-icons'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithoutRef, type CSSProperties, useMemo, useRef } from 'react'

import { IconView } from './icon-view.js'
import { useDots } from './use-dots.js'

type PictureAttributes = ComponentPropsWithoutRef<'img'>

export interface DotImageProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** Describes the picture. Use an empty string when it is decoration. */
  alt: string
  /** Needed to read the colors of a picture from another origin, which must also allow it. */
  crossOrigin?: PictureAttributes['crossOrigin']
  decoding?: PictureAttributes['decoding']
  fetchPriority?: PictureAttributes['fetchPriority']
  height?: PictureAttributes['height']
  /** Lets the pointer pull the dots apart around it. */
  interactive?: boolean
  loading?: PictureAttributes['loading']
  sizes?: PictureAttributes['sizes']
  src: string
  srcSet?: PictureAttributes['srcSet']
  /** Color of the `theme` variant. */
  tone?: LumenDotTone
  /** `photo` settles into the picture, `dots` keeps its colors as dots, `theme` uses one theme color. */
  variant?: LumenDotImageVariant
  width?: PictureAttributes['width']
}

/** A picture that arrives as loose dots and settles into the photo. */
export const DotImage = ({
  alt,
  className,
  crossOrigin,
  decoding = 'async',
  fetchPriority,
  height,
  interactive = true,
  loading = 'lazy',
  sizes,
  src,
  srcSet,
  tone = 'brand',
  variant = 'photo',
  width,
  ...props
}: DotImageProps) => {
  const ref = useRef<HTMLDivElement>(null)

  useDots(ref, 'bindLumenDotImage')

  return (
    <div
      {...props}
      ref={ref}
      className={composeClassName('ui-dot-image', className)}
      data-interactive={interactive ? '' : undefined}
      data-slot="dot-image"
      data-tone={tone}
      data-variant={normalizeLumenDotImageVariant(variant)}
    >
      <img
        alt={alt}
        className="ui-dot-image__image"
        crossOrigin={crossOrigin}
        data-slot="dot-image-image"
        decoding={decoding}
        fetchPriority={fetchPriority}
        height={height}
        loading={loading}
        sizes={sizes}
        src={src}
        srcSet={srcSet}
        width={width}
      />
    </div>
  )
}

type DotProgressStyle = CSSProperties & {
  '--ui-dot-progress-value': string
  '--ui-dot-progress-waiting': string
}

export interface DotProgressProps extends ComponentPropsWithoutRef<'div'> {
  /** Exact number of dots, for example one for each seat. Defaults to what the size needs. */
  count?: number
  /** Names what is filling up, such as "Trip savings". */
  label?: string
  max?: number
  /** Amount on its way that hasn't arrived. Its dots stay loose above the level. */
  pending?: number
  tone?: LumenDotTone
  value?: number
  /** Spoken value, such as "€620 of €1,000, €80 on the way". Defaults to the percentage. */
  valueLabel?: string
}

/** A goal that fills with dots. Pass one inline `<svg>` to fill a shape of your own. */
export const DotProgress = ({
  children,
  className,
  count,
  label,
  max,
  pending,
  style,
  tone = 'brand',
  value,
  valueLabel,
  ...props
}: DotProgressProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const model = createLumenDotProgressModel({ max, pending, value })
  const levelStyle: DotProgressStyle = {
    ...style,
    '--ui-dot-progress-value': `${model.percentage}%`,
    '--ui-dot-progress-waiting': `${model.percentage + model.pendingPercentage}%`
  }

  useDots(ref, 'bindLumenDotProgress')

  return (
    <div
      aria-label={label}
      {...props}
      ref={ref}
      aria-valuemax={model.max}
      aria-valuemin={0}
      aria-valuenow={model.value}
      aria-valuetext={valueLabel}
      className={composeClassName('ui-dot-progress', className)}
      data-count={normalizeLumenDotCount(count)}
      data-pending={model.pending}
      data-slot="dot-progress"
      data-tone={tone}
      role="progressbar"
      style={levelStyle}
    >
      {children ?? (
        <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
          <path d={lumenDotProgressDefaultPath} />
        </svg>
      )}
    </div>
  )
}

export interface DotGlobeProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** Country names by id, for other languages. */
  countryLabels?: Readonly<Record<string, string>>
  /** Lets people turn the globe by dragging or with the arrow keys. */
  interactive?: boolean
  /** Names the globe, such as "Flights this year". */
  label: string
  labels?: Partial<LumenDotGlobeLabels>
  routes: readonly LumenDotGlobeRoute[]
  /** Id of the route to turn to. */
  selected?: string | undefined
  tone?: LumenDotTone
}

/** A globe of dots with routes. Done routes are settled lines, and planned ones flow. */
export const DotGlobe = ({
  className,
  countryLabels,
  interactive = true,
  label,
  labels,
  routes,
  selected,
  tone = 'brand',
  ...props
}: DotGlobeProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const model = useMemo(
    () => createLumenDotGlobeModel({ countryLabels, labels, routes }),
    [countryLabels, labels, routes]
  )

  useDots(ref, 'bindLumenDotGlobe')

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for form controls, and this groups a drawing with its list.
    <div
      {...props}
      ref={ref}
      aria-label={label}
      className={composeClassName('ui-dot-globe', className)}
      data-interactive={interactive ? '' : undefined}
      data-selected={selected}
      data-slot="dot-globe"
      data-tone={tone}
      role="group"
    >
      {/* biome-ignore lint/a11y/noRedundantRoles: Safari drops list semantics from lists styled with list-style: none. */}
      <ul aria-label={model.labels.list} className="ui-dot-globe__routes" data-slot="dot-globe-routes" role="list">
        {model.routes.map(route => (
          <li
            data-from={route.from}
            data-points={route.points}
            data-route={route.id}
            data-status={route.status}
            data-tag={route.tag}
            data-to={route.to}
            key={route.id}
          >
            {route.label}
          </li>
        ))}
      </ul>
      <span aria-hidden="true" className="ui-dot-globe__tag" data-slot="dot-globe-tag" hidden />
    </div>
  )
}

export interface DotFlowProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** Amounts that come in. */
  from: readonly LumenDotFlowItem[]
  /** Names the list of incoming amounts. */
  fromLabel?: string
  /** Lets people choose a target to follow its stream. */
  interactive?: boolean
  /** Names the whole flow, such as "Budget for July". */
  label: string
  /** Shown under an amount that hasn't moved yet. */
  pendingLabel?: string
  /** Amounts that go out. */
  to: readonly LumenDotFlowItem[]
  /** Names the list of outgoing amounts. */
  toLabel?: string
  tone?: LumenDotTone
  /** Value of one dot. Without it, the total decides. */
  unit?: number
}

type DotFlowStyle = CSSProperties & { '--ui-dot-flow-share': number }

const DotFlowText = ({ band, pendingLabel }: { band: LumenDotFlowBand; pendingLabel: string }) => (
  <>
    <span className="ui-dot-flow__label">{band.label}</span>
    <span className="ui-dot-flow__value">{band.valueLabel}</span>
    {band.status === 'pending' && <span className="ui-dot-flow__status">{pendingLabel}</span>}
  </>
)

const DotFlowBands = ({
  bands,
  interactive,
  pendingLabel
}: {
  bands: readonly LumenDotFlowBand[]
  interactive: boolean
  pendingLabel: string
}) =>
  bands.map(band => {
    const shareStyle: DotFlowStyle = { '--ui-dot-flow-share': band.share }
    const text = <DotFlowText band={band} pendingLabel={pendingLabel} />

    return (
      <li data-share={band.share} data-status={band.status} key={band.id} style={shareStyle}>
        {interactive ? (
          <button aria-pressed="false" className="ui-dot-flow__item" type="button">
            {text}
          </button>
        ) : (
          <span className="ui-dot-flow__item">{text}</span>
        )}
      </li>
    )
  })

/** Where an amount comes from and where it goes, as one stream of dots. */
export const DotFlow = ({
  className,
  from,
  fromLabel = 'From',
  interactive = true,
  label,
  pendingLabel = 'Pending',
  to,
  toLabel = 'To',
  tone = 'brand',
  unit,
  ...props
}: DotFlowProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const model = useMemo(() => createLumenDotFlowModel({ from, to, unit }), [from, to, unit])

  useDots(ref, 'bindLumenDotFlow')

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for form controls, and this groups two lists.
    <div
      {...props}
      ref={ref}
      aria-label={label}
      className={composeClassName('ui-dot-flow', className)}
      data-dot-count={model.dots}
      data-slot="dot-flow"
      data-tone={tone}
      role="group"
    >
      {/* biome-ignore lint/a11y/noRedundantRoles: Safari drops list semantics from lists styled with list-style: none. */}
      <ul aria-label={fromLabel} className="ui-dot-flow__sources" data-slot="dot-flow-sources" role="list">
        <DotFlowBands bands={model.sources} interactive={false} pendingLabel={pendingLabel} />
      </ul>
      <div aria-hidden="true" className="ui-dot-flow__plot" data-slot="dot-flow-plot" />
      {/* biome-ignore lint/a11y/noRedundantRoles: Safari drops list semantics from lists styled with list-style: none. */}
      <ul aria-label={toLabel} className="ui-dot-flow__targets" data-slot="dot-flow-targets" role="list">
        <DotFlowBands bands={model.targets} interactive={interactive} pendingLabel={pendingLabel} />
      </ul>
    </div>
  )
}

export interface DotChartProps extends ComponentPropsWithoutRef<'figure'> {
  /** Field that picks each dot's color and shape. */
  colorBy?: string
  /** One dot for each item, up to 2,000. */
  data: readonly LumenDotChartItem[]
  /** Field that gathers the dots. Without it they form one group. */
  groupBy?: string
  /** Names the chart, such as "Replies by city". */
  label: string
  /** Group for the items without the field. */
  otherLabel?: string
  /** Explains the loose dots in the legend. */
  pendingLabel?: string
  tone?: LumenDotTone
  /** Name of the single group. */
  totalLabel?: string
}

type DotChartStyle = CSSProperties & { '--ui-dot-chart-count': number }

/** One dot for each item. A new `groupBy` sends the same dots to their new groups. */
export const DotChart = ({
  children,
  className,
  colorBy,
  data,
  groupBy,
  label,
  otherLabel = 'Other',
  pendingLabel = 'Pending',
  tone = 'brand',
  totalLabel = 'Total',
  ...props
}: DotChartProps) => {
  const ref = useRef<HTMLElement>(null)
  const model = useMemo(
    () => createLumenDotChartModel({ colorBy, data, groupBy, otherLabel, totalLabel }),
    [colorBy, data, groupBy, otherLabel, totalLabel]
  )
  const items = useMemo(
    () => encodeLumenDotChartData({ data, fields: [groupBy, colorBy], otherLabel }),
    [colorBy, data, groupBy, otherLabel]
  )

  useDots(ref, 'bindLumenDotChart')

  return (
    <figure
      {...props}
      ref={ref}
      aria-label={label}
      className={composeClassName('ui-dot-chart', className)}
      data-color-by={colorBy}
      data-group-by={groupBy}
      data-items={items}
      data-other-label={otherLabel}
      data-slot="dot-chart"
      data-tone={tone}
      data-total-label={totalLabel}
    >
      <div className="ui-dot-chart__plot" data-slot="dot-chart-plot">
        {/* biome-ignore lint/a11y/noRedundantRoles: Safari drops list semantics from lists styled with list-style: none. */}
        <ul className="ui-dot-chart__groups" data-slot="dot-chart-groups" role="list">
          {model.groups.map(group => {
            const countStyle: DotChartStyle = { '--ui-dot-chart-count': group.count }

            return (
              <li data-count={group.count} data-group={group.name} key={group.name} style={countStyle}>
                <strong aria-hidden="true">{group.count}</strong> <span aria-hidden="true">{group.name}</span>
                <span className="ui-sr-only">{`${group.count} ${group.name}`}</span>
              </li>
            )
          })}
        </ul>
        <span aria-hidden="true" className="ui-dot-chart__tag" data-slot="dot-chart-tag" hidden />
      </div>
      {(model.series.length > 0 || model.hasPending) && (
        // biome-ignore lint/a11y/noRedundantRoles: Safari drops list semantics from lists styled with list-style: none.
        <ul className="ui-dot-chart__legend" data-slot="dot-chart-legend" role="list">
          {model.series.map((name, index) => (
            <li data-style={index % lumenDotChartStyleCount} key={name}>
              {name}
            </li>
          ))}
          {model.hasPending && <li data-style="pending">{pendingLabel}</li>}
        </ul>
      )}
      {children}
    </figure>
  )
}

export interface DotWaveProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** Length in seconds, to show it before the sound has loaded. */
  duration?: number
  /** Names the sound, such as "Rain in the old town". */
  label: string
  labels?: Partial<LumenDotWaveLabels>
  /** Loudness from 0 to 1 along the sound. Without it the browser downloads the sound to measure it. */
  peaks?: readonly number[]
  preload?: 'auto' | 'metadata' | 'none'
  src: string
  tone?: LumenDotTone
}

/** An audio player whose wave is dots. The part you have heard is settled. */
export const DotWave = ({
  className,
  duration = 0,
  label,
  labels: labelOverrides,
  peaks,
  preload = 'metadata',
  src,
  tone = 'brand',
  ...props
}: DotWaveProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const labels = resolveLumenMessageOverrides({ ...lumenDotWaveLabels }, labelOverrides)
  const encodedPeaks = useMemo(() => formatLumenDotWavePeaks(peaks), [peaks])
  const position = formatLumenMessageTemplate(labels.position, {
    current: formatLumenDotWaveTime(0),
    duration: formatLumenDotWaveTime(duration)
  })

  useDots(ref, 'bindLumenDotWave')

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for form controls, and this groups one player.
    <div
      {...props}
      ref={ref}
      aria-label={label}
      className={composeClassName('ui-dot-wave', className)}
      data-duration={duration > 0 ? duration : undefined}
      data-pause-label={labels.pause}
      data-peaks={encodedPeaks}
      data-play-label={labels.play}
      data-position-label={labels.position}
      data-slot="dot-wave"
      data-tone={tone}
      role="group"
    >
      <button aria-label={labels.play} className="ui-dot-wave__play" data-slot="dot-wave-play" type="button">
        <IconView className="ui-dot-wave__play-icon" icon={Play} />
        <IconView className="ui-dot-wave__pause-icon" icon={Pause} />
      </button>
      <div className="ui-dot-wave__track" data-slot="dot-wave-track">
        <input
          aria-label={labels.seek}
          aria-valuetext={position}
          className="ui-dot-wave__seek"
          data-slot="dot-wave-seek"
          defaultValue={0}
          max={duration > 0 ? duration : 1}
          min={0}
          step="any"
          type="range"
        />
      </div>
      <span aria-hidden="true" className="ui-dot-wave__time" data-slot="dot-wave-time">
        {position}
      </span>
      {/* biome-ignore lint/a11y/useMediaCaption: the player takes any sound, and its page provides the transcript. */}
      <audio className="ui-dot-wave__audio" controls data-slot="dot-wave-audio" preload={preload} src={src} />
    </div>
  )
}
