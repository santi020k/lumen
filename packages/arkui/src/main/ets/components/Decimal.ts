import { lumenNumericDigit } from './FormControls'

export enum LumenDecimalKind {
  Empty,
  Incomplete,
  Invalid,
  Valid
}

/** Locale symbols come from HarmonyOS intl.NumberFormat in the view layer. */
export class LumenDecimalSymbols {
  decimal = '.'
  minus = '-'
  digits: string[] = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
}

export class LumenDecimalValue {
  digits = '0'
  negative = false
  scale = 0
}

export interface LumenDecimalDraft {
  kind: LumenDecimalKind
  value?: LumenDecimalValue
}

export interface LumenDecimalConfiguration {
  min?: string
  max?: string
  step?: string
}

interface ResolvedDecimalConfiguration {
  min: LumenDecimalValue | undefined
  max: LumenDecimalValue | undefined
  step: LumenDecimalValue
}

const stripMarks = (value: string): string => {
  let result = ''

  for (const character of value) {
    if (character !== '\u061c' && character !== '\u200e' && character !== '\u200f') result += character
  }

  return result
}

const normalizeDigits = (digits: string): string => {
  let start = 0

  while (start < digits.length - 1 && digits.charAt(start) === '0') start += 1

  return digits.slice(start) || '0'
}

export const lumenParseDecimal = (
  draft: string,
  symbols: LumenDecimalSymbols = new LumenDecimalSymbols()
): LumenDecimalDraft => {
  if (draft.length === 0) return { kind: LumenDecimalKind.Empty }

  if (draft.length > 128) return { kind: LumenDecimalKind.Invalid }

  const clean = stripMarks(draft)

  if (clean.length === 0) return { kind: LumenDecimalKind.Invalid }

  const negative = clean.startsWith(symbols.minus) || clean.startsWith('-')
  const prefix = clean.startsWith(symbols.minus) ? symbols.minus.length : 1
  const unsigned = negative ? clean.slice(prefix) : clean
  let digits = ''
  let scale = 0
  let separatorSeen = false

  for (const character of unsigned) {
    const localized = symbols.digits.indexOf(character)
    const digit = localized < 0 ? lumenNumericDigit(character) : localized

    if (digit !== undefined) {
      digits += String(digit)

      if (separatorSeen) scale += 1
    } else if (character === symbols.decimal && !separatorSeen) separatorSeen = true
    else return { kind: LumenDecimalKind.Invalid }
  }

  if (digits.length === 0 || unsigned.endsWith(symbols.decimal)) return { kind: LumenDecimalKind.Incomplete }

  const value = new LumenDecimalValue()
  value.digits = normalizeDigits(digits)
  value.scale = scale
  value.negative = negative && value.digits !== '0'

  return { kind: LumenDecimalKind.Valid, value }
}

const alignedDigits = (value: LumenDecimalValue, scale: number): string =>
  normalizeDigits(value.digits + '0'.repeat(scale - value.scale))

const compareUnsigned = (left: string, right: string): number => {
  if (left.length !== right.length) return left.length < right.length ? -1 : 1

  if (left === right) return 0

  return left < right ? -1 : 1
}

export const lumenCompareDecimals = (left: LumenDecimalValue, right: LumenDecimalValue): number => {
  if (left.negative !== right.negative) return left.negative ? -1 : 1

  const scale = Math.max(left.scale, right.scale)
  const comparison = compareUnsigned(alignedDigits(left, scale), alignedDigits(right, scale))

  return left.negative ? -comparison : comparison
}

const parseConfiguration = (text: string | undefined): LumenDecimalValue | undefined => {
  if (text === undefined) return undefined

  for (const character of text) {
    if (!'0123456789.-'.includes(character)) throw new RangeError('Decimal configuration must use ASCII digits.')
  }

  const result = lumenParseDecimal(text)

  if (result.kind !== LumenDecimalKind.Valid || result.value === undefined) {
    throw new RangeError('Decimal configuration must be a complete ungrouped decimal of at most 128 characters.')
  }

  return result.value
}

const resolveConfiguration = (configuration: LumenDecimalConfiguration): ResolvedDecimalConfiguration => {
  const min = parseConfiguration(configuration.min)
  const max = parseConfiguration(configuration.max)
  const step = parseConfiguration(configuration.step ?? '1')

  if (step === undefined || step.negative || step.digits === '0') throw new RangeError('Decimal step must be positive.')

  if (min !== undefined && max !== undefined && lumenCompareDecimals(min, max) > 0) {
    throw new RangeError('Decimal minimum must not exceed maximum.')
  }

  return { min, max, step }
}

export const lumenDecimalInBounds = (
  value: string,
  symbols: LumenDecimalSymbols,
  configuration: LumenDecimalConfiguration
): boolean => {
  const bounds = resolveConfiguration(configuration)
  const parsed = lumenParseDecimal(value, symbols)
  const decimal = parsed.value

  return (
    decimal !== undefined &&
    (bounds.min === undefined || lumenCompareDecimals(decimal, bounds.min) >= 0) &&
    (bounds.max === undefined || lumenCompareDecimals(decimal, bounds.max) <= 0)
  )
}

/** Grade-school arithmetic avoids BigInt, which is not supported by ArkTS. Work is bounded to 256 digits. */
const addUnsigned = (left: string, right: string): string => {
  const size = Math.max(left.length, right.length)
  const first = left.padStart(size, '0')
  const second = right.padStart(size, '0')
  let carry = 0
  let result = ''

  for (let index = size - 1; index >= 0; index -= 1) {
    const sum = Number(first.charAt(index)) + Number(second.charAt(index)) + carry
    result = String(sum % 10) + result
    carry = Math.floor(sum / 10)
  }

  return normalizeDigits((carry > 0 ? String(carry) : '') + result)
}

const subtractUnsigned = (left: string, right: string): string => {
  const second = right.padStart(left.length, '0')
  let borrow = 0
  let result = ''

  for (let index = left.length - 1; index >= 0; index -= 1) {
    let difference = Number(left.charAt(index)) - Number(second.charAt(index)) - borrow
    borrow = difference < 0 ? 1 : 0

    if (difference < 0) difference += 10

    result = String(difference) + result
  }

  return normalizeDigits(result)
}

const addStep = (value: LumenDecimalValue, step: LumenDecimalValue, increase: boolean): LumenDecimalValue => {
  const result = new LumenDecimalValue()
  result.scale = Math.max(value.scale, step.scale)
  const left = alignedDigits(value, result.scale)
  const right = alignedDigits(step, result.scale)
  const stepNegative = !increase

  if (value.negative === stepNegative) {
    result.digits = addUnsigned(left, right)
    result.negative = value.negative
  } else if (compareUnsigned(left, right) >= 0) {
    result.digits = subtractUnsigned(left, right)
    result.negative = value.negative
  } else {
    result.digits = subtractUnsigned(right, left)
    result.negative = stepNegative
  }

  if (result.digits === '0') result.negative = false

  return result
}

const localize = (value: string, symbols: LumenDecimalSymbols): string => {
  let result = ''

  for (const character of value) result += symbols.digits[Number(character)] ?? character

  return result
}

const formatDecimal = (value: LumenDecimalValue, symbols: LumenDecimalSymbols): string => {
  const digits = value.digits.padStart(value.scale + 1, '0')
  const integer = value.scale > 0 ? digits.slice(0, -value.scale) : digits
  let fraction = value.scale > 0 ? digits.slice(-value.scale) : ''

  while (fraction.endsWith('0')) fraction = fraction.slice(0, -1)

  return (
    (value.negative ? symbols.minus : '') +
    localize(integer, symbols) +
    (fraction.length > 0 ? symbols.decimal + localize(fraction, symbols) : '')
  )
}

/** Incomplete/invalid drafts are never replaced by step buttons. Bounds are inclusive. */
export const lumenStepDecimal = (
  draft: string,
  increase: boolean,
  symbols: LumenDecimalSymbols,
  configuration: LumenDecimalConfiguration
): string | undefined => {
  const bounds = resolveConfiguration(configuration)
  const parsed = lumenParseDecimal(draft, symbols)
  let start = parsed.value

  if (start === undefined) {
    if (parsed.kind !== LumenDecimalKind.Empty) return undefined

    start = bounds.min ?? (bounds.max?.negative ? bounds.max : new LumenDecimalValue())
  }

  let result = addStep(start, bounds.step, increase)

  if (bounds.min !== undefined && lumenCompareDecimals(result, bounds.min) < 0) result = bounds.min

  if (bounds.max !== undefined && lumenCompareDecimals(result, bounds.max) > 0) result = bounds.max

  if (parsed.value !== undefined && lumenCompareDecimals(result, parsed.value) === 0) return undefined

  const formatted = formatDecimal(result, symbols)

  return formatted.length <= 128 ? formatted : undefined
}

/** Derive locale punctuation without needing formatToParts, absent from the API 12 intl formatter. */
export const lumenDecimalSymbolsFromSamples = (
  digits: string[],
  fraction: string,
  negative: string
): LumenDecimalSymbols => {
  const result = new LumenDecimalSymbols()

  if (digits.length === 10) result.digits = digits.map(stripMarks)

  for (const character of stripMarks(fraction)) {
    if (lumenNumericDigit(character) === undefined) {
      result.decimal = character
      break
    }
  }

  for (const character of stripMarks(negative)) {
    if (lumenNumericDigit(character) === undefined) {
      result.minus = character
      break
    }
  }

  return result
}
