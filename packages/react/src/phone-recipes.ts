import {
  getLumenPhoneCountry,
  type LumenPhoneCountry,
  type LumenPhoneCountryOptions,
  type LumenPhoneEngine,
  type LumenPhoneNumber,
  sanitizeLumenPhoneInput
} from '@santi020k/lumen-core/phone-loader'

type ResolvePhoneNumber = LumenPhoneEngine['resolveLumenPhoneNumber']

export const resolveReactPhoneInputValue = (
  resolvePhoneNumber: ResolvePhoneNumber,
  countries: readonly LumenPhoneCountry[],
  country: LumenPhoneCountry,
  input: string,
  options: LumenPhoneCountryOptions
): LumenPhoneNumber => {
  const detectedNumber = resolvePhoneNumber(country, input, options)

  const detectedCountryIsAllowed = countries.some(
    candidate => candidate.regionCode === detectedNumber.country.regionCode
  )

  if (detectedCountryIsAllowed) return detectedNumber

  const allowedCountryInput = detectedNumber.nationalNumber.startsWith('+')
    ? detectedNumber.nationalNumber.slice(1)
    : detectedNumber.nationalNumber

  return resolvePhoneNumber(country, allowedCountryInput, options)
}

export const resolveReactPhoneInputCountry = (
  countries: readonly LumenPhoneCountry[],
  defaultCountryValue: string,
  locale: LumenPhoneCountryOptions['locale'],
  value: LumenPhoneNumber | undefined
): LumenPhoneCountry => {
  const requestedCountry = value?.country

  const country =
    countries.find(candidate => candidate.regionCode === requestedCountry?.regionCode) ??
    countries.find(candidate => candidate.callingCode === requestedCountry?.callingCode) ??
    countries.find(candidate => candidate.regionCode === defaultCountryValue) ??
    countries.find(candidate => candidate.callingCode === defaultCountryValue) ??
    countries[0] ??
    getLumenPhoneCountry('US', { ...(locale === undefined ? {} : { locale }) })

  if (!country) throw new Error('PhoneInput requires at least one supported country.')

  return country
}

const unresolvedPhoneNumbers = new WeakSet<LumenPhoneNumber>()

/** Input kept as typed because the phone engine hasn't loaded; it can't be validated yet. */
const createUnresolvedReactPhoneNumber = (country: LumenPhoneCountry, input: string): LumenPhoneNumber => {
  const value: LumenPhoneNumber = {
    country,
    e164: null,
    isValid: false,
    nationalNumber: sanitizeLumenPhoneInput(input)
  }

  unresolvedPhoneNumbers.add(value)

  return value
}

/** A controlled form may copy the pending edit before passing it back to this field. */
export const isUnresolvedReactPhoneNumber = (value: LumenPhoneNumber, pending?: LumenPhoneNumber): boolean =>
  unresolvedPhoneNumbers.has(value) ||
  (pending !== undefined &&
    value.e164 === null &&
    !value.isValid &&
    value.country.regionCode === pending.country.regionCode &&
    value.nationalNumber === pending.nationalNumber)

export interface ReactPhoneResolver {
  /** Whether numbers are validated; false until the phone engine loads. */
  canValidate: boolean
  /** Resolves input for a country, as choosing that country does. */
  resolve: (country: LumenPhoneCountry, input: string) => LumenPhoneNumber
  /** Resolves typed input, keeping a detected country only when `countries` offers it. */
  resolveOffered: (country: LumenPhoneCountry, input: string) => LumenPhoneNumber
}

export const createReactPhoneResolver = (
  engine: LumenPhoneEngine | null,
  countries: readonly LumenPhoneCountry[],
  options: LumenPhoneCountryOptions
): ReactPhoneResolver => {
  if (!engine) {
    return {
      canValidate: false,
      resolve: createUnresolvedReactPhoneNumber,
      resolveOffered: createUnresolvedReactPhoneNumber
    }
  }

  const { resolveLumenPhoneNumber } = engine

  return {
    canValidate: true,
    resolve: (country, input) => resolveLumenPhoneNumber(country, input, options),
    resolveOffered: (country, input) =>
      resolveReactPhoneInputValue(resolveLumenPhoneNumber, countries, country, input, options)
  }
}
