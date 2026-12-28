import { detailPath, isFeedEnabled, type StarterSection, type TemplateId, templatePath } from './lib/site-config'
import { footerCopy, pageMetadata, siteDescription } from './lib/site-metadata'
import { siteSettings } from './lib/site-settings'
import { defaultStarterTheme, findStarterTheme } from './scripts/themes'

const { brand, navigation } = siteSettings
export const initialTheme = findStarterTheme(siteSettings.appearance.theme) ?? defaultStarterTheme

/**
 * Site-wide settings from `site.config.json`. Change them there or with `npm run setup`; the header, footer,
 * metadata, sitemap, and feed read them. Set `PUBLIC_SITE_URL` or Astro's `site` option to your production URL.
 * Titles and descriptions come from `pages` and `branding` in the config; see `src/lib/site-metadata.ts`.
 */
export const site = {
  name: brand.name,
  logo: brand.logo,
  /** Browser tab icon; falls back to the logo, then the Lumen icon. */
  favicon: brand.favicon ?? brand.logo,
  /** Home-screen icon; `undefined` uses the generated `apple-touch-icon.png`. */
  touchIcon: brand.touchIcon,
  shortName: brand.shortName,
  description: siteDescription(siteSettings),
  locale: brand.locale,
  author: brand.author,
  /** Name in the footer credit. */
  credit: brand.credit,
  /** Social preview image for pages without their own; `undefined` uses the generated cards. */
  socialImage: brand.socialImage,
  sourceUrl: 'https://github.com/santi020k/lumen/tree/main/examples/astro-starter',
  footerTitle: navigation.footerTitle,
  footerLinks: navigation.footerLinks,
  /** Footer tagline, text, colophon, and credit after `footer` settings and branding defaults. */
  footer: footerCopy(siteSettings),
  /** Profile links shown in the footer when the list is not empty. */
  socialLinks: siteSettings.social,
  /** `system` follows the device until the visitor picks a mode. */
  appearanceMode: siteSettings.appearance.mode,
  features: {
    /** The blog's RSS feed, its links, and its `rss.xml` route. */
    rss: isFeedEnabled(siteSettings),
    /** The ⌘K command menu and its header button. */
    search: siteSettings.features.search,
    /** The starter's own pitch: setup commands, FAQ, and "Use this starter" links. */
    starterPromo: siteSettings.features.starterPromo
  }
}

export type StarterPageId = TemplateId

export interface StarterPage {
  id: StarterPageId
  /** Navigation label. */
  label: string
  /** Path below the base path, without slashes. The landing page is the empty path. */
  path: string
  /**
   * Document title before the site name. Lead with what the page is, so search results name it; the
   * blog also shows its title as the page heading.
   */
  title: string
  description: string
  /** Social preview image from `pages.<id>.image` or `brand.socialImage`. `undefined` uses the generated card. */
  image: string | undefined
}

const configuredPage = (id: TemplateId): StarterPage => ({
  id,
  path: templatePath(siteSettings, id),
  ...pageMetadata(siteSettings, id)
})

/** Navigation, command menu and generated social cards share the selected pages and their order. */
export const starterPages = siteSettings.templates.map(configuredPage)

export const isStarterPageEnabled = (id: StarterPageId): boolean => siteSettings.templates.includes(id)

export const findStarterPage = (id: StarterPageId): StarterPage =>
  starterPages.find(page => page.id === id) ?? configuredPage(id)

/** The template the brand link and the home route lead to. */
export const homePage: StarterPage = findStarterPage(siteSettings.home)

/** Joins the base path and a page path into a root-relative URL with no trailing slash. */
export const starterHref = (basePath: string, path = ''): string => {
  const base = basePath.replace(/\/+$/u, '')
  const tail = path.replace(/^\/+|\/+$/gu, '')

  if (!tail) return base || '/'

  return `${base}/${tail}`
}

/**
 * Site-relative links in the config follow the deployment directory. Preserve links that
 * already include the base and keep the original trailing slash, query and fragment.
 */
export const configuredHref = (basePath: string, href: string): string => {
  if (!href.startsWith('/') || href.startsWith('//')) return href

  const base = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath
  const path = href.split(/[?#]/u, 1)[0]

  if (!base || path === base || href.startsWith(`${base}/`)) return href

  return `${base}${href}`
}

/** URL of the home template. Equals the home route unless the landing page is left out. */
export const starterHomeHref = (basePath: string): string => starterHref(basePath, homePage.path)

export const starterPageHref = (basePath: string, id: StarterPageId): string | undefined =>
  isStarterPageEnabled(id) ? starterHref(basePath, findStarterPage(id).path) : undefined

export const starterDetailPath = (section: StarterSection): string => detailPath(siteSettings, section)

export const starterDetailHref = (basePath: string, section: StarterSection, slug: string): string =>
  starterHref(basePath, `${starterDetailPath(section)}/${encodeURIComponent(slug)}`)

export const starterFeedHref = (basePath: string): string | undefined =>
  site.features.rss ? starterHref(basePath, 'rss.xml') : undefined
