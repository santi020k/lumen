export interface LumenProgressValue {
  readonly max: number
  readonly value: number
}

/** Use the same finite range as the other native adapters, including fractional work units. */
export const lumenProgressValue = (value: number, max: number): LumenProgressValue => {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100
  const finiteValue = Number.isFinite(value) ? value : 0

  return { max: safeMax, value: Math.min(safeMax, Math.max(0, finiteValue)) }
}

export const lumenProgressLabel = (label: string): string => (
  label.trim().length > 0 ? label : 'Progress'
)
