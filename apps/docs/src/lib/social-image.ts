const defaultSiteUrl = 'https://lumen.santi020k.com/'

const safeDecodeURIComponent = (value: string) => {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

const getSocialImageSlug = (pathname: string) =>
  pathname
    .replaceAll(/^\/+|\/+$/g, '')
    .split('/')
    .filter(Boolean)
    .map(segment => encodeURIComponent(safeDecodeURIComponent(segment)).replaceAll('%', '~'))
    .join('--')

const getSocialImagePath = (pathname: string) => {
  const slug = getSocialImageSlug(pathname)

  return `/og/pages/${slug || 'index'}.webp`
}

export const getSocialImageUrl = (pathname: string, baseUrl: string | URL | undefined, overridePath?: string) =>
  new URL(overridePath ?? getSocialImagePath(pathname), baseUrl ?? defaultSiteUrl).href

/**
 * Every social card is 1200 × 630, the size feeds display and the build's og audit requires. The
 * generator, Open Graph metadata, and structured data all read it from here.
 */
export const socialImageSize = { height: 630, width: 1200 } as const

/**
 * Social image props for the hosted Astro starter demo. The starter omits dimensions for a custom
 * image it cannot measure, so the docs pass the generated card's size along with its URL.
 */
export const getStarterSocialImage = (pathname: string, baseUrl: string | URL | undefined) => ({
  socialImage: getSocialImageUrl(pathname, baseUrl),
  socialImageHeight: socialImageSize.height,
  socialImageWidth: socialImageSize.width
})
