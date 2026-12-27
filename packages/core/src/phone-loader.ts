import type { resolveLumenPhoneNumber } from './phone.js'

export {
  createEmptyLumenPhoneNumber,
  formatLumenPhoneNumber,
  getLumenPhoneCaret,
  getLumenPhoneCountries,
  getLumenPhoneCountry,
  getLumenPhoneFlag,
  type LumenPhoneCountry,
  type LumenPhoneCountryOptions,
  type LumenPhoneEdit,
  type LumenPhoneNumber,
  resolveLumenPhoneBackspace,
  sanitizeLumenPhoneInput
} from './phone-countries.js'

/** The parts of `@santi020k/lumen-core/phone` that need libphonenumber-js. */
export interface LumenPhoneEngine {
  resolveLumenPhoneNumber: typeof resolveLumenPhoneNumber
}

let engine: LumenPhoneEngine | null = null
let request: Promise<LumenPhoneEngine | null> | undefined

/**
 * Returns the phone engine once `loadLumenPhoneEngine` has loaded it, or `null` before then.
 * Components use it to format a number without waiting when the engine is ready.
 */
export const getLoadedLumenPhoneEngine = (): LumenPhoneEngine | null => engine

const requestEngine = async (): Promise<LumenPhoneEngine> => {
  const phone = await import('./phone.js')

  engine = { resolveLumenPhoneNumber: phone.resolveLumenPhoneNumber }

  return engine
}

/**
 * Loads the phone engine, libphonenumber-js with its full metadata, about 53 KB gzip. Bundlers split
 * it into its own chunk, so a page downloads it only when a phone input needs it. Resolves to `null`
 * when the chunk fails to load; a later call retries.
 */
export const loadLumenPhoneEngine = (): Promise<LumenPhoneEngine | null> => {
  request ??= requestEngine().catch(() => {
    request = undefined

    return null
  })

  return request
}
