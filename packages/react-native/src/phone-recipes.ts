import {
  type LumenPhoneCountry,
  type LumenPhoneCountryOptions,
  type LumenPhoneEngine,
  type LumenPhoneNumber,
  sanitizeLumenPhoneInput
} from '@santi020k/lumen-core/phone-loader'

type ResolvePhoneNumber = LumenPhoneEngine['resolveLumenPhoneNumber']

export const resolveLumenPhoneInputValue = (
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

const unresolvedPhoneNumbers = new WeakSet<LumenPhoneNumber>()

/** Input kept as typed because the phone engine hasn't loaded; it can't be validated yet. */
const createUnresolvedLumenPhoneNumber = (country: LumenPhoneCountry, input: string): LumenPhoneNumber => {
  const value: LumenPhoneNumber = {
    country,
    e164: null,
    isValid: false,
    nationalNumber: sanitizeLumenPhoneInput(input)
  }

  unresolvedPhoneNumbers.add(value)

  return value
}

export const isUnresolvedLumenPhoneNumber = (value: LumenPhoneNumber): boolean => unresolvedPhoneNumbers.has(value)

export interface LumenPhoneResolver {
  /** Whether numbers are validated; false until the phone engine loads. */
  canValidate: boolean
  /** Resolves typed input, keeping a detected country only when `countries` offers it. */
  resolveOffered: (country: LumenPhoneCountry, input: string) => LumenPhoneNumber
}

export const createLumenPhoneResolver = (
  engine: LumenPhoneEngine | null,
  countries: readonly LumenPhoneCountry[],
  options: LumenPhoneCountryOptions
): LumenPhoneResolver => {
  if (!engine) return { canValidate: false, resolveOffered: createUnresolvedLumenPhoneNumber }

  const { resolveLumenPhoneNumber } = engine

  return {
    canValidate: true,
    resolveOffered: (country, input) =>
      resolveLumenPhoneInputValue(resolveLumenPhoneNumber, countries, country, input, options)
  }
}

/** Whether a controlled value was typed before the engine loaded and the engine can now resolve it. */
export const isLumenPhoneValueAwaitingEngine = (resolver: LumenPhoneResolver, value: LumenPhoneNumber): boolean =>
  resolver.canValidate && isUnresolvedLumenPhoneNumber(value)

export const resolveLumenPhoneControlledValue = (
  resolver: LumenPhoneResolver,
  countries: readonly LumenPhoneCountry[],
  value: LumenPhoneNumber
): LumenPhoneNumber => {
  const offered = countries.some(country => country.regionCode === value.country.regionCode)
  const awaitsEngine = isLumenPhoneValueAwaitingEngine(resolver, value)

  if (offered && !awaitsEngine) return value

  // A country the list no longer offers falls back to the first offered country.
  const country = offered ? value.country : countries[0]

  return country ? resolver.resolveOffered(country, value.nationalNumber) : value
}
