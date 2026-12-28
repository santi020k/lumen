import { isLumenDefaultAppearance } from './default-appearance.js'
import type { LumenTheme } from './theme.js'

// Web `.ui-switch`: a 2.5rem by 1.4rem track holding a 1rem knob inset 0.16rem from the edge.
export const lumenSwitchMetrics = { knob: 16, trackHeight: 22, trackWidth: 40 } as const

/**
 * How a toggle draws its switch. `standard` (default) keeps the platform switch on iOS and Android; `compact`
 * draws a smaller Lumen switch; `icon` draws a larger Lumen switch whose knob carries a check or cross, so the state
 * never depends on color alone. Every appearance keeps the 44pt row target.
 */
export type LumenToggleAppearance = 'compact' | 'icon' | 'standard'

export interface LumenSwitchMetrics {
  /** Glyph size inside the knob; 0 draws none. */
  glyph: number
  knob: number
  trackHeight: number
  trackWidth: number
}

export const resolveLumenSwitchMetrics = (appearance: LumenToggleAppearance): LumenSwitchMetrics => {
  if (appearance === 'compact') return { glyph: 0, knob: 12, trackHeight: 16, trackWidth: 30 }

  if (appearance === 'icon') return { glyph: 12, knob: 20, trackHeight: 26, trackWidth: 46 }

  return { glyph: 0, ...lumenSwitchMetrics }
}

/** The knob glyph of the `icon` switch: the track color, so it reads against the knob in both states. */
export const resolveLumenSwitchGlyphColor = (theme: LumenTheme, checked: boolean): string =>
  checked ? theme.colors.brandSolid : theme.colors.surfaceStrong

export interface LumenSwitchColors {
  knob: string
  knobShadow: boolean
  track: string
  trackBorder: string
}

/**
 * Switch colors. The checked track fills with brand-solid and carries an on-brand knob that stays
 * visible in dark mode, as web `.ui-switch` does. The unchecked track sits on surface-strong with its
 * edge and knob in ink-muted, so both stand out at 3:1 or more in every theme (WCAG 1.4.11); named
 * themes also raise the knob.
 */
export const resolveLumenSwitchColors = (theme: LumenTheme, checked: boolean): LumenSwitchColors => {
  const { colors } = theme

  if (checked) {
    return { knob: colors.onBrand, knobShadow: false, track: colors.brandSolid, trackBorder: colors.brandSolid }
  }

  return {
    knob: colors.inkMuted,
    knobShadow: !isLumenDefaultAppearance(theme),
    track: colors.surfaceStrong,
    trackBorder: colors.inkMuted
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
