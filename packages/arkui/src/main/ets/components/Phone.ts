import {
  type LumenPhoneRegionMetadata,
  lumenPhoneCallingCodes,
  lumenPhoneRegions
} from '../phone/PhoneMetadata.generated'

export interface LumenPhoneCountry {
  regionCode: string
  callingCode: string
}

export interface LumenPhoneNumber {
  country: LumenPhoneCountry
  nationalNumber: string
  e164: string | null
  isValid: boolean
}

export const lumenPhoneCountries = (allowed: string[] = []): LumenPhoneCountry[] => {
  const selected = new Set(allowed.map(code => code.toUpperCase()))
  for (const region of selected) {
    if (!lumenPhoneRegions.some(candidate => candidate.regionCode === region))
      throw new RangeError('Unsupported phone country.')
  }
  return lumenPhoneRegions
    .filter(region => selected.size === 0 || selected.has(region.regionCode))
    .map(
      (region: LumenPhoneRegionMetadata): LumenPhoneCountry => ({
        regionCode: region.regionCode,
        callingCode: `+${region.callingCode}`
      })
    )
}

const regionFor = (country: string): LumenPhoneRegionMetadata => {
  const region = lumenPhoneRegions.find(candidate => candidate.regionCode === country.toUpperCase())
  if (region === undefined) throw new RangeError('Unsupported phone country.')
  return region
}

export const lumenEmptyPhoneNumber = (country = 'CO'): LumenPhoneNumber => {
  const region = regionFor(country)
  return {
    country: { regionCode: region.regionCode, callingCode: `+${region.callingCode}` },
    nationalNumber: '',
    e164: null,
    isValid: false
  }
}

/** Untrusted drafts are capped before regex work. ASCII normalization follows the shared core contract. */
export const lumenSanitizePhone = (input: string): string => {
  if (input.length > 256) return input
  let result = ''
  for (const character of input.trim()) {
    if (character >= '0' && character <= '9') result += character
    else if (character === '+' && result.length === 0) result += character
  }
  return result
}

const matches = (digits: string, pattern: string): boolean =>
  digits.length <= 18 && new RegExp(`^(?:${pattern})$`).test(digits)

const startsWith = (digits: string, pattern: string): boolean =>
  digits.length <= 18 && new RegExp(`^(?:${pattern})`).test(digits)

const validNational = (digits: string, region: LumenPhoneRegionMetadata): boolean =>
  digits.length + region.callingCode.length <= 15 &&
  region.possibleLengths.includes(digits.length) &&
  matches(digits, region.nationalPattern) &&
  (region.typePatterns.length === 0 || region.typePatterns.some(pattern => matches(digits, pattern)))

/** Expand metadata's numbered capture references without regex replacement-string semantics. */
const expandTemplate = (template: string, captures: string[]): string => {
  let result = ''
  for (let index = 0; index < template.length; index += 1) {
    const character = template.charAt(index)
    const next = template.charAt(index + 1)
    if (character === '$' && next >= '1' && next <= '9') {
      result += captures[Number(next)] ?? ''
      index += 1
    } else result += character
  }
  return result
}

const formatTemplate = (template: string, prefix: string | null): string => {
  if (prefix === null) return template
  for (let index = 0; index < template.length - 1; index += 1) {
    const next = template.charAt(index + 1)
    if (template.charAt(index) === '$' && next >= '1' && next <= '9') {
      const reference = template.slice(index, index + 2)
      return template.slice(0, index) + expandTemplate(prefix, ['', reference]) + template.slice(index + 2)
    }
  }
  return template
}

const extractNational = (digits: string, region: LumenPhoneRegionMetadata): string => {
  if (digits.length > 18 || region.nationalPrefixForParsing === null) return digits
  const match = new RegExp(`^(?:${region.nationalPrefixForParsing})`).exec(digits)
  if (match === null) return digits
  const hasCapture = match.length > 1 && match[match.length - 1] !== undefined
  const suffix = digits.slice((match[0] ?? '').length)
  const extracted =
    region.nationalPrefixTransformRule !== null && hasCapture
      ? expandTemplate(region.nationalPrefixTransformRule, match) + suffix
      : suffix
  if (
    extracted === digits ||
    !region.possibleLengths.includes(extracted.length) ||
    (matches(digits, region.nationalPattern) && !matches(extracted, region.nationalPattern))
  )
    return digits
  return extracted
}

const formatNational = (digits: string, region: LumenPhoneRegionMetadata): string => {
  if (digits.length > 15) return digits
  for (const format of region.formats) {
    const leading = format.leadingDigits[format.leadingDigits.length - 1]
    if (leading !== undefined && !startsWith(digits, leading)) continue
    const match = new RegExp(`^(?:${format.pattern})$`).exec(digits)
    if (match !== null)
      return expandTemplate(formatTemplate(format.template, format.nationalPrefixFormattingRule), match)
  }
  return digits
}

interface InternationalPhone {
  region: LumenPhoneRegionMetadata
  digits: string
}

const internationalPhone = (digits: string): InternationalPhone | undefined => {
  for (let length = Math.min(3, digits.length); length >= 1; length -= 1) {
    const callingCode = lumenPhoneCallingCodes.find(item => item.callingCode === digits.slice(0, length))
    if (callingCode === undefined) continue
    const national = digits.slice(length)
    const candidates = callingCode.regions.map(regionFor)
    const leading = candidates.filter(
      region => region.leadingDigits === null || startsWith(national, region.leadingDigits)
    )
    const available = leading.length > 0 ? leading : candidates
    const region = available.find(candidate => validNational(national, candidate)) ?? available[0]
    if (region !== undefined) return { region, digits: national }
  }
  return undefined
}

export const lumenResolvePhoneInput = (country: string, input: string, allowed: string[] = []): LumenPhoneNumber => {
  const countries = lumenPhoneCountries(allowed)
  const fallback = countries.find(candidate => candidate.regionCode === country.toUpperCase()) ?? countries[0]
  if (fallback === undefined) throw new RangeError('Phone input requires at least one supported country.')
  const normalized = lumenSanitizePhone(input)
  if (normalized.length === 0) return lumenEmptyPhoneNumber(fallback.regionCode)
  if (normalized === '+') return { country: fallback, nationalNumber: '+', e164: null, isValid: false }
  if (normalized.length > 18) return { country: fallback, nationalNumber: input, e164: null, isValid: false }
  let region = regionFor(fallback.regionCode)
  let digits = normalized
  if (normalized.startsWith('+')) {
    const detected = internationalPhone(normalized.slice(1))
    if (detected !== undefined) {
      if (!countries.some(candidate => candidate.regionCode === detected.region.regionCode)) {
        return { country: fallback, nationalNumber: input, e164: null, isValid: false }
      }
      digits = detected.digits
      region = detected.region
    }
  } else digits = extractNational(digits, region)
  const valid = validNational(digits, region)
  return {
    country: { regionCode: region.regionCode, callingCode: `+${region.callingCode}` },
    nationalNumber: formatNational(digits, region),
    e164: valid ? `+${region.callingCode}${digits}` : null,
    isValid: valid
  }
}

/** Explicit country changes retain national drafts; an international prefix must match the chosen country. */
export const lumenChangePhoneCountry = (
  value: LumenPhoneNumber,
  country: string,
  allowed: string[] = []
): LumenPhoneNumber => {
  const countries = lumenPhoneCountries(allowed)
  const selected = countries.find(candidate => candidate.regionCode === country.toUpperCase()) ?? countries[0]
  if (selected === undefined) throw new RangeError('Phone input requires at least one supported country.')
  return lumenResolvePhoneInput(selected.regionCode, value.nationalNumber, [selected.regionCode])
}
