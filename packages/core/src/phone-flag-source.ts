import { lumenPhoneFlagSources } from './phone-flags.generated.js'

// The artwork stays out of phone.ts, so bundlers can load it apart from the phone metadata.

/** Bundled, offline flag artwork shared by the web and React Native adapters. */
export const getLumenPhoneFlagSource = (regionCode: string): string | null =>
  lumenPhoneFlagSources[regionCode.toUpperCase()] ?? null
