import { formatLumenMessageTemplate } from './message-template.js'

/** Most slots a segmented Meter draws. Larger counts fall back to a continuous bar. */
export const lumenMeterMaxSegments = 24

/**
 * Default Meter value text when it is segmented. The default counts from `min`, so it reads
 * `value - min` of `max - min` and matches the filled share (a 10 to 20 meter at 15 reads "5 of 10").
 * A custom `valueLabel` receives the raw locale-formatted `{value}`, `{min}`, and `{max}` instead.
 */
export const lumenMeterDefaultValueLabel = '{value} of {max}'

/** Text FormattedNumber shows when its value is not a finite number. */
export const lumenFormattedNumberFallback = '—'

export const lumenNumberFormats = ['decimal', 'currency', 'percent', 'unit'] as const

export type LumenNumberFormat = (typeof lumenNumberFormats)[number]

export const lumenNumberNotations = ['standard', 'scientific', 'engineering', 'compact'] as const

export type LumenNumberNotation = (typeof lumenNumberNotations)[number]

export const lumenNumberSignDisplays = ['auto', 'always', 'exceptZero', 'never'] as const

export type LumenNumberSignDisplay = (typeof lumenNumberSignDisplays)[number]

export const lumenCurrencyDisplays = ['symbol', 'narrowSymbol', 'code', 'name'] as const

export type LumenCurrencyDisplay = (typeof lumenCurrencyDisplays)[number]

export const lumenUnitDisplays = ['short', 'narrow', 'long'] as const

export type LumenUnitDisplay = (typeof lumenUnitDisplays)[number]

/**
 * When FormattedNumber reads the full currency name to assistive technology: `auto` does it only
 * for symbols that several currencies share, such as `$`, `¥`, `£`, or `kr`.
 */
export const lumenCurrencyNameModes = ['auto', 'always', 'never'] as const

export type LumenCurrencyNameMode = (typeof lumenCurrencyNameModes)[number]

export interface LumenNumberFormatOptions {
  /** ISO 4217 code such as `USD`. Required for the `currency` format, which otherwise falls back to `decimal`. */
  currency?: string
  currencyDisplay?: LumenCurrencyDisplay
  currencyName?: LumenCurrencyNameMode
  /** Number style. Named `format` because `style` is the CSS attribute in every adapter. */
  format?: LumenNumberFormat
  /** BCP 47 locale. Invalid or unsupported tags fall back to `en` so server and client output match. */
  locale?: string
  maximumFractionDigits?: number
  minimumFractionDigits?: number
  notation?: LumenNumberNotation
  signDisplay?: LumenNumberSignDisplay
  /** Sanctioned `Intl` unit such as `kilobyte` or `kilometer-per-hour`. Required for the `unit` format. */
  unit?: string
  unitDisplay?: LumenUnitDisplay
}

/** Untrusted options, such as attribute strings from markup. Every field is validated before use. */
export type LumenNumberFormatInput = { readonly [Key in keyof LumenNumberFormatOptions]?: unknown }

export interface LumenFormattedNumber {
  /** Fuller reading for assistive technology, present only when it differs from `text`. */
  accessibleText?: string
  /** Visible text. */
  text: string
  /** False when the input was not a finite number and `text` is the fallback. */
  valid: boolean
  /** Machine-readable value for `<data value>`, or undefined when the input was invalid. */
  value?: string
}

export interface LumenMeterValueTextOptions {
  locale?: string | undefined
  max?: unknown
  min?: unknown
  /** Applies the default text, counted from `min`, when no `valueLabel` is given. */
  segmented?: boolean | undefined
  value?: unknown
  /** Template with `{value}`, `{min}`, and `{max}` placeholders. */
  valueLabel?: string | undefined
}

export interface LumenMeterRange {
  max: number
  min: number
  value: number
}

const maxNumericTextLength = 64
const maxFractionDigits = 20

const isNumericCharacter = (code: number): boolean =>
  (code >= 48 && code <= 57) || code === 43 || code === 45 || code === 46 || code === 69 || code === 101

/**
 * Reads a finite number from a number or a plain decimal string such as `"-1234.5"` or `"2e3"`.
 * Hexadecimal, `Infinity`, empty strings, and strings longer than 64 characters are rejected.
 */
export const parseLumenNumber = (value: unknown): number | undefined => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined

  if (typeof value !== 'string') return undefined

  const trimmed = value.trim()

  if (trimmed.length === 0 || trimmed.length > maxNumericTextLength) return undefined

  for (let index = 0; index < trimmed.length; index += 1) {
    if (!isNumericCharacter(trimmed.charCodeAt(index))) return undefined
  }

  const parsed = Number(trimmed)

  return Number.isFinite(parsed) ? parsed : undefined
}

const pick = <Value extends string>(options: readonly Value[], value: unknown, fallback: Value): Value =>
  options.find(option => option === value) ?? fallback

/** Resolves a usable `Intl.NumberFormat` locale; anything invalid or unsupported becomes `en`. */
export const resolveLumenNumberLocale = (locale: unknown): string => {
  if (typeof locale !== 'string') return 'en'

  const trimmed = locale.trim()

  if (!trimmed || trimmed.length > maxNumericTextLength) return 'en'

  try {
    return Intl.NumberFormat.supportedLocalesOf([trimmed])[0] ?? 'en'
  } catch {
    return 'en'
  }
}

const resolveCurrencyCode = (currency: unknown): string | undefined => {
  if (typeof currency !== 'string' || currency.length !== 3) return undefined

  for (let index = 0; index < 3; index += 1) {
    const code = currency.charCodeAt(index)

    if (!((code >= 65 && code <= 90) || (code >= 97 && code <= 122))) return undefined
  }

  return currency.toUpperCase()
}

const resolveFractionDigits = (value: unknown): number | undefined => {
  const parsed = parseLumenNumber(value)

  return parsed === undefined ? undefined : Math.min(maxFractionDigits, Math.max(0, Math.floor(parsed)))
}

const resolveUnit = (unit: unknown): string | undefined => {
  if (typeof unit !== 'string' || unit.length > maxNumericTextLength) return undefined

  const trimmed = unit.trim()

  return trimmed || undefined
}

/** Currency and unit options for the requested format, or undefined when its required code is missing. */
const resolveFormatSpecificOptions = (
  format: LumenNumberFormat,
  options: LumenNumberFormatInput
): Intl.NumberFormatOptions | undefined => {
  if (format === 'currency') {
    const currency = resolveCurrencyCode(options.currency)

    return currency === undefined
      ? undefined
      : { currency, currencyDisplay: pick(lumenCurrencyDisplays, options.currencyDisplay, 'symbol'), style: format }
  }

  if (format === 'unit') {
    const unit = resolveUnit(options.unit)

    return unit === undefined
      ? undefined
      : { style: format, unit, unitDisplay: pick(lumenUnitDisplays, options.unitDisplay, 'short') }
  }

  return { style: format }
}

/** Clamps fraction digits to 0-20 and raises a maximum below the minimum. */
const resolveFractionOptions = (options: LumenNumberFormatInput): Intl.NumberFormatOptions => {
  const minimumFractionDigits = resolveFractionDigits(options.minimumFractionDigits)
  const maximumFractionDigits = resolveFractionDigits(options.maximumFractionDigits)
  const result: Intl.NumberFormatOptions = {}

  if (minimumFractionDigits !== undefined) result.minimumFractionDigits = minimumFractionDigits

  if (maximumFractionDigits !== undefined) {
    result.maximumFractionDigits = Math.max(maximumFractionDigits, minimumFractionDigits ?? 0)
  }

  return result
}

/** Normalizes untrusted options into `Intl.NumberFormat` options. Invalid enum values use the Intl default. */
export const resolveLumenNumberFormatOptions = (options: LumenNumberFormatInput = {}): Intl.NumberFormatOptions => ({
  notation: pick(lumenNumberNotations, options.notation, 'standard'),
  signDisplay: pick(lumenNumberSignDisplays, options.signDisplay, 'auto'),
  ...(resolveFormatSpecificOptions(pick(lumenNumberFormats, options.format, 'decimal'), options) ?? {
    style: 'decimal'
  }),
  ...resolveFractionOptions(options)
})

interface LumenNumberFormatter {
  formatter: Intl.NumberFormat
  options: Intl.NumberFormatOptions
}

/**
 * Builds a formatter, retrying without fraction limits and then as a plain decimal when the
 * runtime rejects a combination such as an unknown unit.
 */
const createFormatter = (locale: string, options: Intl.NumberFormatOptions): LumenNumberFormatter => {
  const withoutDigits: Intl.NumberFormatOptions = { ...options }
  const decimal: Intl.NumberFormatOptions = {}

  delete withoutDigits.maximumFractionDigits

  delete withoutDigits.minimumFractionDigits

  if (options.notation !== undefined) decimal.notation = options.notation

  if (options.signDisplay !== undefined) decimal.signDisplay = options.signDisplay

  for (const candidate of [options, withoutDigits]) {
    try {
      return { formatter: new Intl.NumberFormat(locale, candidate), options: candidate }
    } catch {
      // Try the next, simpler candidate.
    }
  }

  return { formatter: new Intl.NumberFormat(locale, decimal), options: decimal }
}

/** Currency symbols that several currencies display the same way in at least one locale. */
const ambiguousCurrencySymbols = new Set([
  '$',
  '¥',
  '￥',
  '£',
  '₩',
  '₨',
  'kr',
  'kr.',
  'Kr',
  'Kr.',
  'Rs',
  'Rs.',
  'Fr',
  'Fr.',
  'L',
  'R',
  '元',
  '円'
])

const currencySymbol = (formatter: Intl.NumberFormat, value: number): string | undefined =>
  formatter
    .formatToParts(value)
    .find(part => part.type === 'currency')
    ?.value.trim()

/** Options for the long reading: full compact words, unit names, and ambiguous currency names. */
const resolveAccessibleOptions = (
  formatter: Intl.NumberFormat,
  used: Intl.NumberFormatOptions,
  number: number,
  currencyName: LumenCurrencyNameMode
): Intl.NumberFormatOptions => {
  const accessible: Intl.NumberFormatOptions = { ...used }

  if (used.notation === 'compact') accessible.compactDisplay = 'long'

  if (used.style === 'unit') accessible.unitDisplay = 'long'

  if (used.style !== 'currency' || used.currencyDisplay === 'name' || currencyName === 'never') return accessible

  const symbol = currencySymbol(formatter, number)

  if (currencyName === 'always' || (symbol !== undefined && ambiguousCurrencySymbols.has(symbol))) {
    accessible.currencyDisplay = 'name'
  }

  return accessible
}

const formatOrUndefined = (locale: string, options: Intl.NumberFormatOptions, number: number): string | undefined => {
  try {
    return new Intl.NumberFormat(locale, options).format(number)
  } catch {
    return undefined
  }
}

/**
 * Formats a display-only number. Invalid input renders `fallback`. For compact notation, units,
 * and ambiguous currency symbols it also returns the long reading for assistive technology,
 * such as "1.2 thousand US dollars" for a visible "$1.2K".
 */
export const formatLumenNumber = (
  value: unknown,
  options: LumenNumberFormatInput = {},
  fallback: string = lumenFormattedNumberFallback
): LumenFormattedNumber => {
  const number = parseLumenNumber(value)

  if (number === undefined) return { text: fallback, valid: false }

  const locale = resolveLumenNumberLocale(options.locale)
  const { formatter, options: used } = createFormatter(locale, resolveLumenNumberFormatOptions(options))
  const text = formatter.format(number)
  const currencyName = pick(lumenCurrencyNameModes, options.currencyName, 'auto')
  const accessibleOptions = resolveAccessibleOptions(formatter, used, number, currencyName)
  const accessibleText = formatOrUndefined(locale, accessibleOptions, number)

  return {
    ...(accessibleText !== undefined && accessibleText !== text ? { accessibleText } : {}),
    text,
    valid: true,
    value: String(number)
  }
}

/**
 * Resolves a segment count for Meter: an integer from 2 to 24. Anything else, including counts
 * above the cap, returns undefined so the meter renders as a continuous bar.
 */
export const resolveLumenMeterSegments = (value: unknown): number | undefined => {
  const parsed = parseLumenNumber(value)

  if (parsed === undefined || !Number.isInteger(parsed)) return undefined

  return parsed >= 2 && parsed <= lumenMeterMaxSegments ? parsed : undefined
}

/**
 * Normalizes a Meter range the way the native element does: min defaults to 0, max to 100 and
 * never below min, and value clamps into the range.
 */
export const resolveLumenMeterRange = (options: { max?: unknown; min?: unknown; value?: unknown }): LumenMeterRange => {
  const min = parseLumenNumber(options.min) ?? 0
  const max = Math.max(min, parseLumenNumber(options.max) ?? (min < 100 ? 100 : min + 1))
  const value = Math.min(max, Math.max(min, parseLumenNumber(options.value) ?? min))

  return { max, min, value }
}

/**
 * Text for a Meter's `aria-valuetext`, such as "3 of 5". Returns undefined for a continuous
 * meter without a `valueLabel`, which keeps the native percentage reading.
 */
export const resolveLumenMeterValueText = (options: LumenMeterValueTextOptions): string | undefined => {
  const label = typeof options.valueLabel === 'string' && options.valueLabel.trim() ? options.valueLabel : undefined

  if (label === undefined && options.segmented !== true) return undefined

  const range = resolveLumenMeterRange(options)
  const formatter = new Intl.NumberFormat(resolveLumenNumberLocale(options.locale))

  if (label === undefined) {
    return formatLumenMessageTemplate(lumenMeterDefaultValueLabel, {
      max: formatter.format(range.max - range.min),
      value: formatter.format(range.value - range.min)
    })
  }

  return formatLumenMessageTemplate(label, {
    max: formatter.format(range.max),
    min: formatter.format(range.min),
    value: formatter.format(range.value)
  })
}
