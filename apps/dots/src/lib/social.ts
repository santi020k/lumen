/** Every social card is 1200 × 630. The generator, Open Graph tags and structured data read it here. */
export const socialImageSize = { height: 630, width: 1200 } as const

export const socialImageType = 'image/webp'

const decodeSegment = (segment: string): string => {
  try {
    return decodeURIComponent(segment)
  } catch {
    return segment
  }
}

/**
 * The generated card for a page: `/` is `/og/pages/home.webp` and `/docs/api` is
 * `/og/pages/docs--api.webp`. Segments are re-encoded so a card name never holds a slash or a dot path.
 */
export const socialPath = (pathname: string): string => {
  const slug = pathname
    .split('/')
    .filter(Boolean)
    .map(segment => encodeURIComponent(decodeSegment(segment)).replaceAll('%', '~').replaceAll('.', '~2E'))
    .join('--')

  return `/og/pages/${slug || 'home'}.webp`
}

/** Alt text for a card, built from the full rendered page title. */
export const socialAlt = (title: string): string => `${title.trim()} — Lumen Dots social preview`
