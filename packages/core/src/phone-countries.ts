import type { CountryCode } from 'libphonenumber-js/max'

import { lumenPhoneCallingCodes } from './phone-countries.generated.js'

// Country helpers that need no phone engine: browsers can list countries and show numbers without
// loading libphonenumber-js and its metadata, about 53 KB gzip. Formatting and validation live in
// `@santi020k/lumen-core/phone`, which `loadLumenPhoneEngine` loads on demand.

const regionalIndicatorA = 0x1f1e6

export interface LumenPhoneCountry {
  callingCode: `+${string}`
  displayName: string
  flag: string
  pickerLabel: string
  regionCode: CountryCode
}

export interface LumenPhoneNumber {
  country: LumenPhoneCountry
  e164: string | null
  isValid: boolean
  nationalNumber: string
}

export interface LumenPhoneCountryOptions {
  locale?: string | readonly string[]
}

const getRegionDisplayNames = (locale: string | readonly string[] | undefined): Intl.DisplayNames | null => {
  if (typeof Intl.DisplayNames !== 'function') return null

  try {
    return new Intl.DisplayNames(locale, { type: 'region' })
  } catch {
    return null
  }
}

export const getLumenPhoneFlag = (regionCode: string): string => {
  const normalizedRegion = regionCode.toUpperCase()

  if (!/^[A-Z]{2}$/.test(normalizedRegion)) return ''

  const first = String.fromCodePoint(regionalIndicatorA + normalizedRegion.charCodeAt(0) - 65)
  const second = String.fromCodePoint(regionalIndicatorA + normalizedRegion.charCodeAt(1) - 65)

  return first + second
}

export const getLumenPhoneCountry = (
  regionCode: string,
  options: LumenPhoneCountryOptions = {}
): LumenPhoneCountry | null => {
  const normalizedRegion = regionCode.toUpperCase()

  const countryCallingCode = Object.hasOwn(lumenPhoneCallingCodes, normalizedRegion)
    ? lumenPhoneCallingCodes[normalizedRegion]
    : undefined

  if (!countryCallingCode) return null

  const displayNames = getRegionDisplayNames(options.locale)
  const displayName = displayNames?.of(normalizedRegion) ?? normalizedRegion
  const callingCode = `+${countryCallingCode}` as const
  const flag = getLumenPhoneFlag(normalizedRegion)

  return {
    callingCode,
    displayName,
    flag,
    pickerLabel: `${flag} ${displayName} (${callingCode})`,
    // The generated table holds exactly the regions libphonenumber-js supports.
    regionCode: normalizedRegion as CountryCode
  }
}

const createPhoneCollator = (locale: string | readonly string[] | undefined): Intl.Collator => {
  try {
    return new Intl.Collator(locale)
  } catch {
    return new Intl.Collator('en')
  }
}

export const getLumenPhoneCountries = (options: LumenPhoneCountryOptions = {}): readonly LumenPhoneCountry[] => {
  const collator = createPhoneCollator(options.locale)

  return Object.keys(lumenPhoneCallingCodes)
    .map(regionCode => getLumenPhoneCountry(regionCode, options))
    .filter((country): country is LumenPhoneCountry => country !== null)
    .sort((left, right) => collator.compare(left.displayName, right.displayName))
}

export const createEmptyLumenPhoneNumber = (country: LumenPhoneCountry): LumenPhoneNumber => ({
  country,
  e164: null,
  isValid: false,
  nationalNumber: ''
})

export const sanitizeLumenPhoneInput = (input: string): string => {
  let normalized = ''

  for (const character of input.trim()) {
    if (character >= '0' && character <= '9') {
      normalized += character
    } else if (character === '+' && normalized.length === 0) {
      normalized = character
    }
  }

  return normalized
}

const isPhoneDigit = (character: string): boolean => character >= '0' && character <= '9'

/** A phone field value and caret after an edit. */
export interface LumenPhoneEdit {
  caret: number
  value: string
}

/**
 * Backspace that removed only formatting, such as the `)` in `(213)`, also removes the digit before
 * the caret. Without this, reformatting restores the character and Backspace can't get past it.
 * Returns `null` when the edit removed a digit or added text, so normal editing stays unchanged.
 */
export const resolveLumenPhoneBackspace = (previous: string, value: string, caret: number): LumenPhoneEdit | null => {
  if (value.length >= previous.length || sanitizeLumenPhoneInput(value) !== sanitizeLumenPhoneInput(previous)) {
    return null
  }

  for (let index = Math.min(Math.max(caret, 0), value.length) - 1; index >= 0; index -= 1) {
    if (isPhoneDigit(value.charAt(index)))
      return { caret: index, value: value.slice(0, index) + value.slice(index + 1) }
  }

  return null
}

/**
 * Maps a caret in an edited value to the reformatted value, keeping it after the same number of
 * digits and leading plus sign, so editing inside a number doesn't jump the caret to the end.
 */
export const getLumenPhoneCaret = (value: string, caret: number, formatted: string): number => {
  let kept = 0

  for (let index = 0; index < Math.min(caret, value.length); index += 1) {
    const character = value.charAt(index)

    if (isPhoneDigit(character) || character === '+') kept += 1
  }

  let index = 0

  for (; index < formatted.length && kept > 0; index += 1) {
    const character = formatted.charAt(index)

    if (isPhoneDigit(character) || character === '+') kept -= 1
  }

  return index
}

/** A complete number for read-only presentation; incomplete input stays editable. */
export const formatLumenPhoneNumber = (value: LumenPhoneNumber): string =>
  value.isValid && value.e164 ? value.e164 : value.nationalNumber
