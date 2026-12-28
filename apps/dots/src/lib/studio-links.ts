// Only public gallery links have a mode or named preset. Pass the raw query through once.
const presetSearch = (search: string) => {
  if (search.length > 590000) return ''
  const params = new URLSearchParams(search)
  return params.has('mode') || params.has('preset') ? search : ''
}

/**
 * Translate a link from Lumen's original /dots page to a path on the Dots site.
 * Use the browser URL. The server never receives the fragment, which can hold
 * a drawing or a sequence of scenes with their own encoded parameters.
 *
 * A query with a `mode` or `preset` parameter is a public preset and moves unchanged, still encoded and in its
 * original order. A query without one, such as a tracking parameter, is dropped. The fragment is never
 * turned into a query, and the result always starts with `/`, so neither part can choose another site.
 */
export const legacyStudioPath = ({ pathname, search, hash }: URL): string | undefined => {
  if (pathname !== '/dots' && pathname !== '/dots/') return undefined

  if (hash === '#universe' || hash === '#charts' || hash === '#effects') return `/explore${hash}`

  return `/studio${presetSearch(search)}${hash}`
}
