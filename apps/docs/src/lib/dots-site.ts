/**
 * Read PUBLIC_DOTS_URL. Empty keeps Lumen's own /dots page. Anything else must be a bare HTTP(S)
 * origin, so a typo fails the build instead of sending legacy links to an unexpected path.
 */
export const dotsSiteOrigin = (address?: string): string | undefined => {
  const value = address?.trim()
  if (!value) return undefined
  let url: URL
  try {
    url = new URL(value)
  } catch (cause) {
    throw new Error('PUBLIC_DOTS_URL needs an HTTP or HTTPS origin.', { cause })
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
    throw new Error('PUBLIC_DOTS_URL needs an HTTP or HTTPS origin.')
  if (url.pathname !== '/' || url.search || url.hash)
    throw new Error('PUBLIC_DOTS_URL must be an origin without a path, query or fragment.')
  return url.origin
}

// Switch the legacy route and navigation together only when the destination is available.
export const dotsSiteLinks = (address?: string) => {
  const dotsOrigin = dotsSiteOrigin(address)

  // Only build-time gallery presets are public. Shares are transferred in the browser by StudioRedirect.
  const studio = dotsOrigin ? `${dotsOrigin}/studio` : '/dots'
  const studioHref = (preset = '') => `${studio}${preset.replace(/^#/u, '?')}`
  const universeHref = dotsOrigin ? `${dotsOrigin}/explore#universe` : '/dots#universe'

  const dotsDocs = `${dotsOrigin ?? 'https://dots.santi020k.com'}/docs`
  return { dotsDocs, dotsOrigin, studioHref, universeHref }
}

export const { dotsDocs, dotsOrigin, studioHref, universeHref } = dotsSiteLinks(import.meta.env.PUBLIC_DOTS_URL)
