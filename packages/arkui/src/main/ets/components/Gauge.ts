/** Gauges reserve enough room for their native ring and readable value. */
export const lumenGaugeDiameter = (diameter: number): number =>
  Number.isFinite(diameter) && diameter >= 80 ? diameter : 160

export interface LumenGaugeSegment {
  id: string
  track: string
  value: string
  fraction: number
}
export const lumenGaugeSegmentCount = (segments: number | undefined): number =>
  segments !== undefined && Number.isInteger(segments) && segments >= 2 && segments <= 24 ? segments : 0

const arc = (start: number, end: number): string => {
  const x1 = 50 + 42 * Math.cos(start)
  const y1 = 50 + 42 * Math.sin(start)
  const x2 = 50 + 42 * Math.cos(end)
  const y2 = 50 + 42 * Math.sin(end)
  return `M${x1} ${y1}A42 42 0 ${end - start > Math.PI ? 1 : 0} 1 ${x2} ${y2}`
}

/** Each partial segment retains its exact fraction; invalid segment counts use the continuous native ring. */
export function lumenGaugeSegments(segments: number | undefined, ratio: number): LumenGaugeSegment[] {
  const count = lumenGaugeSegmentCount(segments)
  if (count === 0) return []
  const safeRatio = Number.isFinite(ratio) ? Math.max(0, Math.min(1, ratio)) : 0
  const sweep = (Math.PI * 2) / count
  const gap = Math.min(Math.PI / 45, sweep * 0.2)
  const result: LumenGaugeSegment[] = []
  for (let index = 0; index < count; index++) {
    const start = -Math.PI / 2 + sweep * index + gap / 2
    const usable = sweep - gap
    const fraction = Math.max(0, Math.min(1, safeRatio * count - index))
    result.push({
      id: String(index),
      track: arc(start, start + usable),
      value: fraction > 0 ? arc(start, start + usable * fraction) : '',
      fraction
    })
  }
  return result
}
