/**
 * Translate a link from Lumen's original /dots page to a path on the Dots site.
 * Use the browser URL. The server never receives the fragment, which can hold
 * a drawing or a sequence of scenes with their own encoded parameters.
 */
export const legacyStudioPath = ({ pathname, hash }: URL): string | undefined => {
  if (pathname !== '/dots' && pathname !== '/dots/') return undefined

  if (hash === '#universe' || hash === '#effects') return `/explore${hash}`

  return `/studio${hash}`
}
