import {
  detailPath,
  isFeedEnabled,
  type StarterSection,
  type TemplateId,
  templatePath,
  templatePaths
} from './lib/site-config'
import { siteSettings } from './lib/site-settings'
import { defaultStarterTheme, findStarterTheme, starterThemes } from './scripts/themes'

const { brand, navigation } = siteSettings
export const initialTheme = findStarterTheme(siteSettings.appearance.theme) ?? defaultStarterTheme

/**
 * Site-wide settings from `site.config.json`. Change them there or with `npm run setup`; the header, footer,
 * metadata, sitemap, and feed read them. Set `PUBLIC_SITE_URL` or Astro's `site` option to your production URL.
 */
export const site = {
  name: brand.name,
  logo: brand.logo,
  shortName: brand.shortName,
  description:
    brand.description ??
    `Five free Astro templates built with Lumen UI: a landing page, storefront, dashboard, portfolio, and blog in ${starterThemes.length} themes.`,
  locale: brand.locale,
  author: brand.author,
  /** Name in the footer credit. */
  credit: brand.credit,
  sourceUrl: 'https://github.com/santi020k/lumen/tree/main/examples/astro-starter',
  footerTitle: navigation.footerTitle,
  footerLinks: navigation.footerLinks,
  /** Profile links shown in the footer when the list is not empty. */
  socialLinks: siteSettings.social,
  /** `system` follows the device until the visitor picks a mode. */
  appearanceMode: siteSettings.appearance.mode,
  features: {
    /** The blog's RSS feed, its links, and its `rss.xml` route. */
    rss: isFeedEnabled(siteSettings),
    /** The ⌘K command menu and its header button. */
    search: siteSettings.features.search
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
}

/** Every template the starter ships, in its default order. Choose the published ones in `site.config.json`. */
export const allStarterPages = [
  {
    id: 'landing',
    label: 'Landing',
    path: templatePaths.landing,
    title: 'Free Astro Landing Page Template',
    description: `A free Astro landing page template built with Lumen UI, linking store, dashboard, portfolio, and blog templates, in ${starterThemes.length} themes.`
  },
  {
    id: 'ecommerce',
    label: 'Store',
    path: templatePaths.ecommerce,
    title: 'Free Astro Ecommerce Template',
    description:
      'A free Astro ecommerce template built with Lumen UI: product categories, quick views, and a working browser cart, ready for your commerce backend.'
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: templatePaths.dashboard,
    title: 'Free Astro Dashboard Template',
    description: `A free Astro dashboard template built with Lumen UI: key metrics, revenue and category charts, goals, and a filterable orders table in ${starterThemes.length} themes.`
  },
  {
    id: 'portfolio',
    label: 'Portfolio',
    path: templatePaths.portfolio,
    title: 'Free Astro Portfolio Template',
    description:
      'A free Astro portfolio template built with Lumen UI, with filterable projects, services, testimonials, latest writing, and a contact form.'
  },
  {
    id: 'blog',
    label: 'Blog',
    path: templatePaths.blog,
    title: 'Notes on making things',
    description:
      'A free Astro blog template built with Lumen UI and content collections, with tag filters, reading time, a table of contents, and RSS.'
  }
] as const satisfies readonly StarterPage[]

/**
 * Published templates in navigation order, from `templates` in `site.config.json`. Navigation, the
 * command menu, social cards, and the sitemap only list these, so no link points to a left-out page.
 */
export const starterPages: readonly StarterPage[] = siteSettings.templates.flatMap(id => {
  const page = allStarterPages.find(entry => entry.id === id)

  return page ? [{ ...page, path: templatePath(siteSettings, id), label: navigation.labels[id] ?? page.label }] : []
})

export const isStarterPageEnabled = (id: StarterPageId): boolean => siteSettings.templates.includes(id)

export const findStarterPage = (id: StarterPageId): StarterPage =>
  starterPages.find(page => page.id === id) ?? allStarterPages.find(page => page.id === id) ?? allStarterPages[0]

/** The template the brand link and the home route lead to. */
export const homePage: StarterPage = findStarterPage(siteSettings.home)

/** Joins the base path and a page path into a root-relative URL with no trailing slash. */
export const starterHref = (basePath: string, path = ''): string => {
  const base = basePath.replace(/\/+$/u, '')
  const tail = path.replace(/^\/+|\/+$/gu, '')

  if (!tail) return base || '/'

  return `${base}/${tail}`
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
