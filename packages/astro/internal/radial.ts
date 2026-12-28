import type { LumenChartTone } from '@santi020k/lumen-core'

export interface RadialProps {
  label: string
  value: number
  min?: number
  max?: number
  tone?: LumenChartTone
  formatValue?: (value: number) => string
  class?: string
}

export function radialReading({ value, min = 0, max = 100, formatValue }: RadialProps) {
  const span = max - min
  if (!Number.isFinite(span) || span <= 0 || !Number.isFinite(value)) return null
  const current = Math.max(min, Math.min(max, value))
  const percent = ((current - min) / span) * 100
  const text = formatValue ? formatValue(current) : `${Math.round(percent * 10) / 10}%`
  return { current, min, max, percent, text }
}
