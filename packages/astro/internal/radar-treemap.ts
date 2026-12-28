export interface LumenSummaryDatum {
  label: string
  value: number
}

export interface LumenColorScaleStop {
  label: string
  color: string
}

const DEFAULT_RADAR_MAX = 100
const RADAR_CENTER = 100
const RADAR_RADIUS = 68
const RADAR_LABEL_RADIUS = 84
const RADAR_RINGS = [0.25, 0.5, 0.75, 1] as const
const MAX_COLOR_LENGTH = 200

const round = (value: number): number => Math.round(value * 1000) / 1000

export const defaultSummaryFormat = (value: number): string => new Intl.NumberFormat('en-US').format(value)

export interface LumenRadarAxis {
  label: string
  value: number
  ratio: number
  x: number
  y: number
  axisX: number
  axisY: number
  labelX: number
  labelY: number
  anchor: 'start' | 'middle' | 'end'
}

export interface LumenRadarGeometry {
  valid: boolean
  max: number
  axes: LumenRadarAxis[]
  points: string
  rings: string[]
  center: number
}

const toPoint = (angle: number, radius: number): { x: number; y: number } => ({
  x: round(RADAR_CENTER + Math.cos(angle) * radius),
  y: round(RADAR_CENTER + Math.sin(angle) * radius)
})

const angleAt = (index: number, count: number): number => -Math.PI / 2 + (index / count) * Math.PI * 2

/** Resolves the radar maximum; anything but a positive finite number falls back to 100. */
export const resolveRadarMax = (max: number | undefined): number =>
  typeof max === 'number' && Number.isFinite(max) && max > 0 ? max : DEFAULT_RADAR_MAX

/**
 * Places each datum on its own spoke of a 200 × 200 view box. Values are clamped to `[0, max]`.
 * A radar needs at least three finite values to draw an area, so other input is marked invalid.
 */
export const createRadarGeometry = (data: readonly LumenSummaryDatum[], max?: number): LumenRadarGeometry => {
  const resolvedMax = resolveRadarMax(max)
  const count = data.length
  const valid = count >= 3 && data.every(datum => Number.isFinite(datum.value))

  if (!valid) return { valid: false, max: resolvedMax, axes: [], points: '', rings: [], center: RADAR_CENTER }

  const axes = data.map((datum, index): LumenRadarAxis => {
    const angle = angleAt(index, count)
    const ratio = Math.min(Math.max(datum.value / resolvedMax, 0), 1)
    const point = toPoint(angle, ratio * RADAR_RADIUS)
    const axis = toPoint(angle, RADAR_RADIUS)
    const label = toPoint(angle, RADAR_LABEL_RADIUS)
    const cos = Math.cos(angle)
    let anchor: LumenRadarAxis['anchor'] = 'middle'

    if (cos > 0.2) anchor = 'start'
    else if (cos < -0.2) anchor = 'end'

    return {
      label: datum.label,
      value: datum.value,
      ratio: round(ratio),
      x: point.x,
      y: point.y,
      axisX: axis.x,
      axisY: axis.y,
      labelX: label.x,
      labelY: label.y,
      anchor
    }
  })

  const rings = RADAR_RINGS.map(ring =>
    Array.from({ length: count }, (_, index) => {
      const point = toPoint(angleAt(index, count), ring * RADAR_RADIUS)

      return `${point.x},${point.y}`
    }).join(' ')
  )

  return {
    valid: true,
    max: resolvedMax,
    axes,
    points: axes.map(axis => `${axis.x},${axis.y}`).join(' '),
    rings,
    center: RADAR_CENTER
  }
}

export interface LumenTreemapTile {
  key: number
  index: number
  label: string
  value: number
  share: number
  x: number
  y: number
  width: number
  height: number
}

export interface LumenTreemapLayout {
  valid: boolean
  total: number
  tiles: LumenTreemapTile[]
}

interface TreemapTask {
  start: number
  end: number
  x: number
  y: number
  width: number
  height: number
}

/** Finds the split index in `(start, end)` that best balances the two halves of a prefix-summed range. */
const findBalancedSplit = (prefix: readonly number[], start: number, end: number): number => {
  const base = prefix[start] ?? 0
  const half = ((prefix[end] ?? 0) - base) / 2
  let low = start + 1
  let high = end - 1

  while (low < high) {
    const middle = (low + high) >>> 1

    if ((prefix[middle] ?? 0) - base < half) low = middle + 1
    else high = middle
  }

  const before = low - 1

  if (before > start && half - ((prefix[before] ?? 0) - base) < (prefix[low] ?? 0) - base - half) return before

  return low
}

/**
 * Lays out positive values as a flat treemap in percentages of the container. Items are sorted by
 * value, then split into two groups of near-equal sums along the longer side until each group holds
 * one item. The work uses an explicit stack and prefix sums, so it stays `O(n log n)` for any input.
 */
export const createTreemapLayout = (data: readonly LumenSummaryDatum[], aspect = 1.6): LumenTreemapLayout => {
  if (data.some(datum => !Number.isFinite(datum.value) || datum.value < 0)) return { valid: false, total: 0, tiles: [] }

  const items = data
    .map((datum, index) => ({ ...datum, index }))
    .filter(item => item.value > 0)
    .sort((left, right) => right.value - left.value || left.index - right.index)
  const prefix = [0]

  for (const item of items) prefix.push((prefix.at(-1) ?? 0) + item.value)

  const total = prefix.at(-1) ?? 0

  if (items.length === 0 || total <= 0 || !Number.isFinite(total)) return { valid: true, total: 0, tiles: [] }

  const ratio = Number.isFinite(aspect) && aspect > 0 ? aspect : 1
  const tiles: LumenTreemapTile[] = []
  const stack: TreemapTask[] = [{ start: 0, end: items.length, x: 0, y: 0, width: 100, height: 100 }]

  for (let task = stack.pop(); task; task = stack.pop()) {
    const { start, end, x, y, width, height } = task

    if (end - start === 1) {
      const item = items[start]

      if (item) {
        tiles.push({
          key: start + 1,
          index: item.index,
          label: item.label,
          value: item.value,
          share: item.value / total,
          x: round(x),
          y: round(y),
          width: round(width),
          height: round(height)
        })
      }

      continue
    }

    const split = findBalancedSplit(prefix, start, end)
    const sum = (prefix[end] ?? 0) - (prefix[start] ?? 0)
    // Tiny values can vanish next to a large running sum; split those groups by count instead.
    const fraction = sum > 0 ? ((prefix[split] ?? 0) - (prefix[start] ?? 0)) / sum : (split - start) / (end - start)

    if (width * ratio >= height) {
      const first = width * fraction

      stack.push({ start: split, end, x: x + first, y, width: width - first, height })
      stack.push({ start, end: split, x, y, width: first, height })
    } else {
      const first = height * fraction

      stack.push({ start: split, end, x, y: y + first, width, height: height - first })
      stack.push({ start, end: split, x, y, width, height: first })
    }
  }

  tiles.sort((left, right) => left.key - right.key)

  return { valid: true, total, tiles }
}

const isSafeColorCharacter = (code: number): boolean =>
  (code >= 48 && code <= 57) ||
  (code >= 65 && code <= 90) ||
  (code >= 97 && code <= 122) ||
  code === 32 ||
  code === 35 ||
  code === 37 ||
  code === 40 ||
  code === 41 ||
  code === 44 ||
  code === 45 ||
  code === 46 ||
  code === 47

/**
 * Accepts a CSS color expression only when it uses color syntax characters, so a stop can't close
 * the gradient declaration or load a resource. Returns `undefined` for anything else.
 */
export const sanitizeScaleColor = (color: string): string | undefined => {
  const trimmed = color.trim()

  if (trimmed.length === 0 || trimmed.length > MAX_COLOR_LENGTH) return undefined

  for (let index = 0; index < trimmed.length; index += 1) {
    if (!isSafeColorCharacter(trimmed.charCodeAt(index))) return undefined
  }

  const lower = trimmed.toLowerCase()

  if (lower.includes('url') || lower.includes('image') || lower.includes('expression')) return undefined

  return trimmed
}

export interface LumenColorScaleModel {
  valid: boolean
  gradient: string
  stops: { label: string; color: string; position: number }[]
}

/** Spreads the stops evenly across a left-to-right gradient. Needs two or more safe colors. */
export const createColorScale = (stops: readonly LumenColorScaleStop[]): LumenColorScaleModel => {
  const colors = stops.map(stop => sanitizeScaleColor(stop.color))

  if (stops.length < 2 || colors.some(color => color === undefined)) return { valid: false, gradient: '', stops: [] }

  const last = stops.length - 1
  const resolved = stops.map((stop, index) => ({
    label: stop.label,
    color: colors[index] ?? '',
    position: round((index / last) * 100)
  }))

  return {
    valid: true,
    gradient: `linear-gradient(to right, ${resolved.map(stop => `${stop.color} ${stop.position}%`).join(', ')})`,
    stops: resolved
  }
}
