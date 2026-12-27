// Switch the legacy route and navigation together only when the destination is available.
export const dotsSiteLinks = (address?: string) => {
  const url = address?.trim() ? new URL(address.trim()) : undefined
  if (url && !['http:', 'https:'].includes(url.protocol))
    throw new Error('PUBLIC_DOTS_URL needs an HTTP or HTTPS origin.')
  const dotsOrigin = url?.origin

  // Only build-time gallery presets are public. Shares are transferred in the browser by StudioRedirect.
  const studio = dotsOrigin ? `${dotsOrigin}/studio` : '/dots'
  const studioHref = (preset = '') => `${studio}${preset.replace(/^#/u, '?')}`
  const universeHref = dotsOrigin ? `${dotsOrigin}/explore#universe` : '/dots#universe'

  const dotsDocs = `${dotsOrigin ?? 'https://dots.santi020k.com'}/docs`
  return { dotsDocs, dotsOrigin, studioHref, universeHref }
}

export const { dotsDocs, dotsOrigin, studioHref, universeHref } = dotsSiteLinks(import.meta.env.PUBLIC_DOTS_URL)
