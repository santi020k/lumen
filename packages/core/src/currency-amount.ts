import {
  formatLumenAmountDraft,
  getLumenAmountValue,
  type LumenAmountOptions,
  parseLumenAmountDraft
} from './amount-field.js'

/**
 * Localized currency editing on top of the exact amount drafts. Values stay ASCII decimal strings
 * (or `bigint` minor units); nothing passes through a floating-point number.
 */
export type LumenCurrencySymbolDisplay = 'code' | 'narrowSymbol' | 'symbol'

export interface LumenCurrencyAmountOptions {
  /** ISO 4217 code such as `USD`, `EUR` or `JPY`. Case-insensitive. */
  currency: string
  /** BCP 47 tag. Malformed tags fall back to `en-US`, matching the amount helpers. */
  locale?: string
  /** Overrides the currency's minor units (0–20), for example four digits for unit prices. */
  fractionDigits?: number
  allowNegative?: boolean
  /** Symbol shown in formatted drafts. Parsing accepts every display plus the ISO code. */
  currencyDisplay?: LumenCurrencySymbolDisplay
}

export interface LumenCurrencyAffixes {
  prefix: string
  suffix: string
}

export interface LumenCurrencyFormat {
  currency: string
  locale: string
  /** Digits allowed after the decimal separator: the override or the currency's minor units. */
  fractionDigits: number
  /** The currency's own minor units according to `Intl.NumberFormat`. */
  minorUnits: number
  positive: LumenCurrencyAffixes
  /** Negative affixes, including the locale's minus sign. */
  negative: LumenCurrencyAffixes
  /** Accepted currency markers, longest first. */
  symbols: readonly string[]
}

const currencyLimit = 1024
const cacheLimit = 32
const formatCache = new Map<string, Omit<LumenCurrencyFormat, 'fractionDigits'>>()
const numericParts = new Set(['decimal', 'fraction', 'group', 'integer'])
const minusSigns = ['-', '−']
const spaceCharacters = new Set([' ', ' ', ' '])

/** Arabic letter mark, left-to-right mark and right-to-left mark. */
const directionalMarks = new Set(['\u061C', '\u200E', '\u200F'])

/** Removes the directional marks `Intl.NumberFormat` emits around signs and symbols. */
const stripMarks = (value: string): string => {
  let result = ''

  for (const character of value) {
    if (!directionalMarks.has(character)) result += character
  }

  return result
}

/**
 * Returns the cached value for `key` or creates and stores it, evicting the least recently used
 * entry beyond `cacheLimit` so arbitrary locale or currency input cannot grow memory without limit.
 */
const remember = <Value>(cache: Map<string, Value>, key: string, create: () => Value): Value => {
  const cached = cache.get(key)

  if (cached !== undefined) {
    cache.delete(key)

    cache.set(key, cached)

    return cached
  }

  const value = create()

  if (cache.size >= cacheLimit) {
    const oldest = cache.keys().next()

    if (!oldest.done) cache.delete(oldest.value)
  }

  cache.set(key, value)

  return value
}

const normalizeCurrencyCode = (currency: string): string => {
  const code = currency.trim().toUpperCase()

  if (!/^[A-Z]{3}$/u.test(code)) throw new RangeError('Currency must be a three-letter ISO 4217 code.')

  return code
}

const currencyFormatter = (locale: string, currency: string, display: LumenCurrencySymbolDisplay) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: display })

const affixes = (formatter: Intl.NumberFormat, value: number): LumenCurrencyAffixes => {
  const parts = formatter.formatToParts(value)
  const first = parts.findIndex(part => numericParts.has(part.type))
  let last = first

  for (let index = 0; index < parts.length; index += 1) {
    if (numericParts.has(parts[index]?.type ?? '')) last = index
  }

  return {
    prefix: parts
      .slice(0, Math.max(first, 0))
      .map(part => part.value)
      .join(''),
    suffix: parts
      .slice(last + 1)
      .map(part => part.value)
      .join('')
  }
}

const currencySymbols = (locale: string, currency: string): string[] => {
  const symbols = new Set<string>([currency])

  for (const display of ['symbol', 'narrowSymbol', 'code'] as const) {
    try {
      for (const part of currencyFormatter(locale, currency, display).formatToParts(1)) {
        const symbol = stripMarks(part.value).trim()

        if (part.type === 'currency' && symbol) symbols.add(symbol)
      }
    } catch {
      // Older engines may not support narrowSymbol; the remaining displays still apply.
    }
  }

  return [...symbols].sort((left, right) => right.length - left.length)
}

const baseFormat = (options: LumenCurrencyAmountOptions): Omit<LumenCurrencyFormat, 'fractionDigits'> => {
  const currency = normalizeCurrencyCode(options.currency)
  const display = options.currencyDisplay ?? 'symbol'
  const requested = options.locale ?? 'en-US'

  return remember(formatCache, `${requested}|${currency}|${display}`, () => {
    let locale = requested
    let formatter: Intl.NumberFormat

    try {
      formatter = currencyFormatter(locale, currency, display)
    } catch {
      locale = 'en-US'

      formatter = currencyFormatter(locale, currency, display)
    }

    return {
      currency,
      locale,
      minorUnits: formatter.resolvedOptions().maximumFractionDigits ?? 2,
      positive: affixes(formatter, 1),
      negative: affixes(formatter, -1),
      symbols: currencySymbols(locale, currency)
    }
  })
}

/** Resolves locale fallback, minor units and display affixes for a currency. */
export const resolveLumenCurrencyFormat = (options: LumenCurrencyAmountOptions): LumenCurrencyFormat => {
  const base = baseFormat(options)
  const fractionDigits = options.fractionDigits ?? base.minorUnits

  if (!Number.isInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 20) {
    throw new RangeError('Currency fractionDigits must be an integer from 0 to 20.')
  }

  return { ...base, fractionDigits }
}

const amountOptions = (format: LumenCurrencyFormat, options: LumenCurrencyAmountOptions): LumenAmountOptions => ({
  locale: format.locale,
  fractionDigits: format.fractionDigits,
  allowNegative: options.allowNegative ?? false
})

/**
 * Formats an ASCII amount draft (including intermediate `-` and `12.` drafts) with the currency
 * symbol and grouping of the locale. Throws RangeError for drafts beyond the configured precision.
 */
export const formatLumenCurrencyDraft = (draft: string, options: LumenCurrencyAmountOptions): string => {
  const format = resolveLumenCurrencyFormat(options)
  const amount = amountOptions(format, options)

  formatLumenAmountDraft(draft, amount)

  if (draft === '') return ''

  const negative = draft.startsWith('-')
  const body = formatLumenAmountDraft(negative ? draft.slice(1) : draft, { ...amount, allowNegative: false })
  const affix = negative ? format.negative : format.positive

  return `${affix.prefix}${body}${affix.suffix}`
}

interface LocaleSeparators {
  minus: string
  group: string | undefined
}

/** Minus and group separators per resolved locale, bounded like the currency format cache. */
const separatorCache = new Map<string, LocaleSeparators>()

const localeSeparators = (locale: string): LocaleSeparators =>
  remember(separatorCache, locale, () => ({
    minus: stripMarks(
      new Intl.NumberFormat(locale).formatToParts(-1).find(part => part.type === 'minusSign')?.value ?? '-'
    ),
    group: new Intl.NumberFormat(locale, { useGrouping: true })
      .formatToParts(1000000)
      .find(part => part.type === 'group')?.value
  }))

const localeMinus = (locale: string): string => localeSeparators(locale).minus

const localeGroup = (locale: string): string | undefined => localeSeparators(locale).group

interface PeeledCurrency {
  body: string
  negative: boolean
}

const matchAt = (text: string, tokens: readonly string[], atEnd: boolean): string | undefined =>
  tokens.find(token => token !== '' && (atEnd ? text.endsWith(token) : text.startsWith(token)))

/** Removes leading and trailing currency markers, whitespace and at most one minus sign. */
const peelCurrency = (source: string, format: LumenCurrencyFormat): PeeledCurrency | undefined => {
  const minus = [localeMinus(format.locale), ...minusSigns]
  let text = source
  let negative = false
  let symbolSeen = false

  for (const atEnd of [false, true]) {
    let changed = true

    while (changed && text !== '') {
      changed = false

      const edge = atEnd ? text.charAt(text.length - 1) : text.charAt(0)

      if (spaceCharacters.has(edge)) {
        text = atEnd ? text.slice(0, -1) : text.slice(1)

        changed = true

        continue
      }

      const symbol = matchAt(text, format.symbols, atEnd)

      if (symbol) {
        if (symbolSeen) return undefined

        symbolSeen = true

        text = atEnd ? text.slice(0, -symbol.length) : text.slice(symbol.length)

        changed = true

        continue
      }

      const sign = matchAt(text, minus, atEnd)

      if (sign) {
        if (negative) return undefined

        negative = true

        text = atEnd ? text.slice(0, -sign.length) : text.slice(sign.length)

        changed = true
      }
    }
  }

  return { body: text, negative }
}

/** Typed spaces stand in for locales whose group separator is a no-break space. */
const normalizeSpaces = (body: string, group: string | undefined): string => {
  if (!group || !spaceCharacters.has(group)) return body

  let result = ''

  for (const character of body) result += spaceCharacters.has(character) ? group : character

  return result
}

/**
 * Parses typed or pasted currency text into an ASCII amount draft. Accepts the locale's symbol,
 * narrow symbol or ISO code on either side, the locale's or an ASCII minus, accounting parentheses
 * and localized digits. Returns `undefined` for text that cannot be kept exactly within the precision.
 */
export const parseLumenCurrencyDraft = (
  source: string,
  options: LumenCurrencyAmountOptions,
  strictGrouping = true
): string | undefined => {
  if (source.length > currencyLimit) return undefined

  const format = resolveLumenCurrencyFormat(options)
  let text = stripMarks(source).trim()
  let parenthesized = false

  if (text.startsWith('(') && text.endsWith(')')) {
    parenthesized = true

    text = text.slice(1, -1).trim()
  }

  const peeled = peelCurrency(text, format)

  if (!peeled || (peeled.negative && parenthesized)) return undefined

  const negative = peeled.negative || parenthesized

  if (negative && !options.allowNegative) return undefined

  if (peeled.body === '') return negative ? '-' : ''

  const amount = amountOptions(format, options)
  const parsed = parseLumenAmountDraft(normalizeSpaces(peeled.body, localeGroup(format.locale)), amount, strictGrouping)

  if (parsed === undefined || parsed.startsWith('-')) return undefined

  return negative ? `-${parsed}` : parsed
}

/**
 * Completes a draft for storage: trims a trailing decimal point and leading zeros, pads the fraction
 * to the configured digits and turns negative zero into zero. Excess precision returns `undefined`
 * instead of rounding.
 */
export const normalizeLumenCurrencyValue = (value: string, options: LumenCurrencyAmountOptions): string | undefined => {
  const { fractionDigits } = resolveLumenCurrencyFormat(options)
  const draft = value.endsWith('.') ? value.slice(0, -1) : value

  if (getLumenAmountValue(draft) === undefined) return undefined

  const negative = draft.startsWith('-')

  if (negative && !options.allowNegative) return undefined

  const [rawInteger = '0', fraction = ''] = (negative ? draft.slice(1) : draft).split('.')

  if (fraction.length > fractionDigits) return undefined

  let start = 0

  while (start < rawInteger.length - 1 && rawInteger.charAt(start) === '0') start += 1

  const integer = rawInteger.slice(start)
  const padded = fraction.padEnd(fractionDigits, '0')
  const zero = integer === '0' && !/[1-9]/u.test(padded)

  return `${negative && !zero ? '-' : ''}${integer}${fractionDigits > 0 ? `.${padded}` : ''}`
}

/** Converts a complete amount to integer minor units, such as cents. Excess precision returns `undefined`. */
export const toLumenCurrencyMinorUnits = (value: string, options: LumenCurrencyAmountOptions): bigint | undefined => {
  const normalized = normalizeLumenCurrencyValue(value, { ...options, allowNegative: true })

  if (normalized === undefined || (normalized.startsWith('-') && !options.allowNegative)) return undefined

  return BigInt(normalized.split('.').join(''))
}

/** Converts integer minor units back to a padded ASCII decimal string. */
export const fromLumenCurrencyMinorUnits = (units: bigint, options: LumenCurrencyAmountOptions): string => {
  const { fractionDigits } = resolveLumenCurrencyFormat(options)
  const negative = units < 0n
  const digits = (negative ? -units : units).toString().padStart(fractionDigits + 1, '0')
  const integer = digits.slice(0, digits.length - fractionDigits)
  const fraction = digits.slice(digits.length - fractionDigits)

  return `${negative ? '-' : ''}${integer}${fractionDigits > 0 ? `.${fraction}` : ''}`
}
