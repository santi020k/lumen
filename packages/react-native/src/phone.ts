// `@santi020k/lumen-react-native/phone`: the phone field, flags and country helpers. The root entry
// leaves them out, so an app without a phone field never loads phone code. Each flag and the phone
// engine, libphonenumber-js with its metadata, load on demand when a field first shows them.
export {
  createEmptyLumenPhoneNumber,
  getLoadedLumenPhoneEngine,
  getLumenPhoneCountries,
  getLumenPhoneCountry,
  type LumenPhoneCountry,
  type LumenPhoneCountryOptions,
  type LumenPhoneEngine,
  type LumenPhoneNumber,
  loadLumenPhoneEngine
} from '@santi020k/lumen-core/phone-loader'
export {
  LumenCountryFlag,
  type LumenCountryFlagProps,
  LumenPhoneInput,
  type LumenPhoneInputProps,
  LumenPhoneNumberView
} from './phone-components.js'
