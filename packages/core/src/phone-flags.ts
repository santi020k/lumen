import { lumenPhoneFlagLoaders } from './phone-flag-loaders.generated.js'

const pending = new Map<string, Promise<string | null>>()
const loaded = new Map<string, string>()

const normalizeRegion = (regionCode: string): string => regionCode.toUpperCase()

/** Whether Lumen bundles flag artwork for a region. Doesn't load the artwork. */
export const hasLumenPhoneFlag = (regionCode: string): boolean =>
  Object.hasOwn(lumenPhoneFlagLoaders, normalizeRegion(regionCode))

/**
 * Returns a region's flag artwork once `loadLumenPhoneFlagSource` has loaded it, or `null` before
 * then. Components use it to show a loaded flag without waiting, and a server that awaits the
 * loader before rendering can put the flag in its HTML.
 */
export const getLoadedLumenPhoneFlagSource = (regionCode: string): string | null =>
  loaded.get(normalizeRegion(regionCode)) ?? null

/**
 * Loads one region's offline flag artwork as a data URI. Each flag is its own module, so bundlers
 * split it into a chunk of about a kilobyte that downloads only when a flag is shown. Resolves to
 * `null` for a region without artwork, or when the chunk fails to load; a later call retries.
 */
export const loadLumenPhoneFlagSource = (regionCode: string): Promise<string | null> => {
  const region = normalizeRegion(regionCode)

  if (!Object.hasOwn(lumenPhoneFlagLoaders, region)) return Promise.resolve(null)

  const existing = pending.get(region)

  if (existing) return existing

  const load = lumenPhoneFlagLoaders[region]
  const request = load
    ? load().then(module => {
        loaded.set(region, module.source)

        return module.source
      })
    : Promise.resolve(null)

  const settled = request.catch(() => {
    pending.delete(region)

    return null
  })

  pending.set(region, settled)

  return settled
}
