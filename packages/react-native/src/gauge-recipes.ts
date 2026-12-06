import { resolveLumenMeterSegments } from '@santi020k/lumen-core/status-display'

export interface LumenGaugeArc {
  start: number
  end: number
  filledEnd: number
}

/** Fractions of a ring. Segments cut gaps from the continuous fill without rounding its value. */
export const resolveLumenGaugeArcs = (fraction: number, segments?: number): readonly LumenGaugeArc[] => {
  const count = resolveLumenMeterSegments(segments)
  const value = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0
  if (count === undefined) return [{ start: 0, end: 1, filledEnd: value }]

  return Array.from({ length: count }, (_unused, index) => {
    const start = index / count + 0.005
    const end = (index + 1) / count - 0.005
    return { start, end, filledEnd: Math.max(start, Math.min(end, value)) }
  })
}
