import { isLumenDefaultAppearance } from './default-appearance.js'
import type { LumenTheme } from './theme.js'

// Web `.ui-switch`: a 2.5rem by 1.4rem track holding a 1rem knob inset 0.16rem from the edge.
export const lumenSwitchMetrics = { knob: 16, trackHeight: 22, trackWidth: 40 } as const

export interface LumenSwitchColors {
  knob: string
  knobShadow: boolean
  track: string
  trackBorder: string
}

/**
 * Switch colors shared with web `.ui-switch`: the checked track fills with brand-solid and carries an
 * on-brand knob that stays visible in dark mode. The unchecked track sits on surface-strong; the
 * default Lumen theme draws its edge in ink-muted with a flat knob, named themes keep the line edge
 * and the raised knob.
 */
export const resolveLumenSwitchColors = (theme: LumenTheme, checked: boolean): LumenSwitchColors => {
  const { colors } = theme

  if (checked) {
    return { knob: colors.onBrand, knobShadow: false, track: colors.brandSolid, trackBorder: colors.brandSolid }
  }

  const defaultAppearance = isLumenDefaultAppearance(theme)

  return {
    knob: colors.surface,
    knobShadow: !defaultAppearance,
    track: colors.surfaceStrong,
    trackBorder: defaultAppearance ? colors.inkMuted : colors.line
  }
}

export interface LumenSearchFieldState {
  showClearAction: boolean
}

/** Disabled and read-only search fields restyle through the field chrome, so state only gates clearing. */
export const resolveLumenSearchFieldState = (value: string, editable: boolean): LumenSearchFieldState => ({
  showClearAction: editable && value.length > 0
})

export interface LumenDateRangeValue {
  end: Date | null
  start: Date | null
}

export const isValidLumenDate = (value: Date | null | undefined): value is Date =>
  value !== null && value !== undefined && Number.isFinite(value.getTime())

const normalizeLumenDate = (value: Date): Date =>
  isValidLumenDate(value) ? new Date(value.getFullYear(), value.getMonth(), value.getDate()) : new Date(0)

export const formatLumenDateDisplayValue = (
  value: Date | null,
  placeholder: string,
  formatter: (date: Date) => string
): string => (isValidLumenDate(value) ? formatter(value) : placeholder)

const padLumenDatePart = (value: number): string => String(value).padStart(2, '0')

export const formatLumenDateInputValue = (value: Date): string => {
  const normalized = normalizeLumenDate(value)

  return `${normalized.getFullYear()}-${padLumenDatePart(normalized.getMonth() + 1)}-${padLumenDatePart(normalized.getDate())}`
}

export const parseLumenDateInputValue = (value: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)

  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  const date = new Date(year, month, day)

  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null

  return date
}

export interface LumenDateBounds {
  maximumDate?: Date
  minimumDate?: Date
}

export const resolveLumenDateBounds = (minimumDate?: Date, maximumDate?: Date): LumenDateBounds => {
  const bounds: LumenDateBounds = {}

  if (isValidLumenDate(minimumDate)) bounds.minimumDate = normalizeLumenDate(minimumDate)

  if (isValidLumenDate(maximumDate)) bounds.maximumDate = normalizeLumenDate(maximumDate)

  if (bounds.minimumDate && bounds.maximumDate && bounds.maximumDate < bounds.minimumDate) {
    bounds.maximumDate = bounds.minimumDate
  }

  return bounds
}

export const clampLumenDate = (value: Date, minimumDate?: Date, maximumDate?: Date): Date => {
  const normalizedValue = normalizeLumenDate(value)

  const { maximumDate: normalizedMaximum, minimumDate: normalizedMinimum } = resolveLumenDateBounds(
    minimumDate,
    maximumDate
  )

  if (normalizedMinimum && normalizedValue < normalizedMinimum) return normalizedMinimum

  if (normalizedMaximum && normalizedValue > normalizedMaximum) return normalizedMaximum

  return normalizedValue
}

export const resolveLumenDatePickerValue = (
  value: Date | null,
  minimumDate?: Date,
  maximumDate?: Date,
  fallback = new Date()
): Date => clampLumenDate(isValidLumenDate(value) ? value : fallback, minimumDate, maximumDate)

export const resolveLumenDateRangeEndMinimum = (start: Date | null, minimumDate?: Date): Date | undefined => {
  if (!start) return minimumDate

  if (!minimumDate || start > minimumDate) return start

  return minimumDate
}

export const resolveLumenDateRangeStartChange = (
  value: LumenDateRangeValue,
  start: Date,
  minimumDate?: Date,
  maximumDate?: Date
): LumenDateRangeValue => {
  const nextStart = clampLumenDate(start, minimumDate, maximumDate)
  const nextEnd = value.end && normalizeLumenDate(value.end) < nextStart ? nextStart : value.end

  return { end: nextEnd, start: nextStart }
}

export const resolveLumenDateRangeEndChange = (
  value: LumenDateRangeValue,
  end: Date,
  minimumDate?: Date,
  maximumDate?: Date
): LumenDateRangeValue => {
  const effectiveMinimum = resolveLumenDateRangeEndMinimum(value.start, minimumDate)

  return {
    end: clampLumenDate(end, effectiveMinimum, maximumDate),
    start: value.start
  }
}
