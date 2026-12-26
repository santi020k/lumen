/**
 * The DotFlow model: amounts that come in on one side, join, and leave on the other. It has no DOM
 * code, so every adapter writes the same labels and shares, and the canvas reads them from the page.
 */

export const lumenDotFlowStatuses = ['settled', 'pending'] as const

/** `pending` keeps a stream loose, for an amount that is expected but hasn't moved. */
export type LumenDotFlowStatus = (typeof lumenDotFlowStatuses)[number]

export interface LumenDotFlowItem {
  /** Defaults to the label. */
  readonly id?: string
  readonly label: string
  /** Defaults to `settled`. */
  readonly status?: LumenDotFlowStatus
  readonly value: number
  /** The amount as text, such as `€1,200`. Defaults to the plain number. */
  readonly valueLabel?: string
}

export interface LumenDotFlowBand {
  id: string
  label: string
  /** Share of the larger side, from 0 to 1. */
  share: number
  status: LumenDotFlowStatus
  value: number
  valueLabel: string
}

export interface LumenDotFlowModel {
  /** Dots in the stream when both sides are complete. */
  dots: number
  sources: LumenDotFlowBand[]
  targets: LumenDotFlowBand[]
  /** The larger of both sides. What the other side lacks ends or starts where the streams meet. */
  total: number
}

export interface LumenDotFlowInput {
  from: unknown
  to: unknown
  /** Value of one dot. Without it, the total decides. */
  unit?: unknown
}

/** Untrusted input can't request more bands or dots than these. */
export const lumenDotFlowLimits = { bands: 24, dots: 3000 } as const

const automaticDots = 1600

const readBand = (item: unknown): Omit<LumenDotFlowBand, 'share'> | undefined => {
  if (typeof item !== 'object' || item === null) return undefined

  const { id, label, status, value, valueLabel } = item as Partial<Record<keyof LumenDotFlowItem, unknown>>

  if (typeof label !== 'string' || !label.trim()) return undefined
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return undefined

  return {
    id: typeof id === 'string' && id.trim() ? id : label,
    label,
    status: status === 'pending' ? 'pending' : 'settled',
    value,
    valueLabel: typeof valueLabel === 'string' && valueLabel.trim() ? valueLabel : String(value)
  }
}

/** Two amounts can share a name, so a repeated id gets its position. */
const readBands = (items: unknown): Omit<LumenDotFlowBand, 'share'>[] => {
  const seen = new Set<string>()
  const bands: Omit<LumenDotFlowBand, 'share'>[] = []

  for (const [index, item] of (Array.isArray(items) ? items.slice(0, lumenDotFlowLimits.bands) : []).entries()) {
    const band = readBand(item)

    if (!band) continue

    const id = seen.has(band.id) ? `${band.id}-${index}` : band.id

    seen.add(id)

    bands.push({ ...band, id })
  }

  return bands
}

const sum = (bands: readonly { value: number }[]): number => bands.reduce((total, band) => total + band.value, 0)

/** Drops bands without a name or a positive amount and measures the rest against the larger side. */
export const createLumenDotFlowModel = ({ from, to, unit }: LumenDotFlowInput): LumenDotFlowModel => {
  const sources = readBands(from)
  const targets = readBands(to)
  const total = Math.max(sum(sources), sum(targets))
  const requested = typeof unit === 'number' && Number.isFinite(unit) && unit > 0 ? unit : total / automaticDots
  const withShare = (band: Omit<LumenDotFlowBand, 'share'>): LumenDotFlowBand => ({
    ...band,
    share: Math.round((band.value / total) * 1e6) / 1e6
  })

  const dots = total > 0 ? Math.min(lumenDotFlowLimits.dots, Math.max(1, Math.round(total / requested))) : 0

  return {
    dots,
    sources: sources.map(withShare),
    targets: targets.map(withShare),
    total
  }
}
