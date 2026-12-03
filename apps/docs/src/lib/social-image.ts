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

/** Keep generator dimensions, social metadata, and structured data in agreement, including the 404 fallback. */
export const getSocialImageSize = (pathname: string, overridePath?: string) => {
  const imagePath = new URL(overridePath ?? getSocialImagePath(pathname), defaultSiteUrl).pathname

  return imagePath === '/og/pages/index.webp' ? { width: 2400, height: 1260 } : { width: 1200, height: 630 }
}
