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

/** A controlled form may copy the pending edit before passing it back to this field. */
const isUnresolvedLumenPhoneNumber = (value: LumenPhoneNumber, pending?: LumenPhoneNumber): boolean =>
  unresolvedPhoneNumbers.has(value) ||
  (pending !== undefined &&
    value.e164 === null &&
    !value.isValid &&
    value.country.regionCode === pending.country.regionCode &&
    value.nationalNumber === pending.nationalNumber)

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
export const isLumenPhoneValueAwaitingEngine = (
  resolver: LumenPhoneResolver,
  value: LumenPhoneNumber,
  pending?: LumenPhoneNumber
): boolean => resolver.canValidate && isUnresolvedLumenPhoneNumber(value, pending)

export const resolveLumenPhoneControlledValue = (
  resolver: LumenPhoneResolver,
  countries: readonly LumenPhoneCountry[],
  value: LumenPhoneNumber,
  awaitsEngine = isLumenPhoneValueAwaitingEngine(resolver, value)
): LumenPhoneNumber => {
  // An empty list disables country selection but still lets the user edit the current number.
  const keepsCountry =
    countries.length === 0 || countries.some(country => country.regionCode === value.country.regionCode)

  if (keepsCountry && !awaitsEngine) return value

  // A country the list no longer offers falls back to the first offered country.
  const country = keepsCountry ? value.country : countries[0]

  return country ? resolver.resolveOffered(country, value.nationalNumber) : value
}
