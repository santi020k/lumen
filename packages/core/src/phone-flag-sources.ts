import { lumenPhoneFlagSources } from './phone-flag-sources.generated.js'

/**
 * Returns a region's offline flag artwork synchronously. This imports every flag (about 200 KB
 * gzip), so use it only where size doesn't reach the browser: server rendering and native apps.
 * Browser code should call `loadLumenPhoneFlagSource` from `@santi020k/lumen-core/phone-flags`.
 */
export const getLumenPhoneFlagSource = (regionCode: string): string | null => {
  const region = regionCode.toUpperCase()

  return Object.hasOwn(lumenPhoneFlagSources, region) ? (lumenPhoneFlagSources[region] ?? null) : null
}
