import { astroThemesUrl } from './lib/setup'
import { starterThemes } from './scripts/themes'

/**
 * Site-wide settings. Change the name, description, and links here; the header, footer, metadata,
 * sitemap, and feed read them. Set Astro's `site` option in `astro.config.mjs` to your production URL.
 */
export const site = {
  name: 'Lumen Astro Starter',
  shortName: 'Astro starter',
  description: `Five free Astro templates built with Lumen UI: a landing page, storefront, dashboard, portfolio, and blog in ${starterThemes.length} themes.`,
  locale: 'en',
  author: {
    name: 'Santiago Molina',
    url: 'https://santi020k.com'
  },
  sourceUrl: 'https://github.com/santi020k/lumen/tree/main/examples/astro-starter',
  footerLinks: [
    { label: 'Astro documentation', href: 'https://lumen.santi020k.com/docs/frameworks/astro' },
    { label: 'Components', href: 'https://lumen.santi020k.com/docs/components' },
    { label: 'Lumen themes', href: 'https://lumen.santi020k.com/docs/web/themes' },
    { label: 'Astro Themes listing', href: astroThemesUrl }
  ]
} as const

export type StarterPageId = 'blog' | 'dashboard' | 'ecommerce' | 'landing' | 'portfolio'

export interface StarterConfig {
  /**
   * Serve one template at `/` and build nothing else: the other templates leave the routes, navigation,
   * links, search, sitemap, and feed. Leave it `undefined` to build every template in `starterPages`.
   */
  template?: StarterPageId | undefined
  /**
   * Templates to leave out of a multi-template build, such as `['blog']`. Every link, search result, and
   * the feed go with them. When the landing page is left out, the first remaining template moves to `/`.
   */
  omit?: readonly StarterPageId[] | undefined
}

/** Build settings. For example, `template: 'portfolio'` turns the starter into a portfolio site. */
export const starterConfig: StarterConfig = {
  template: undefined,
  omit: []
}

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

/** Every template in navigation order. Remove an entry here to drop a template and every link to it. */
export const starterPages = [
  {
    id: 'landing',
    label: 'Landing',
    path: '',
    title: 'Free Astro Landing Page Template',
    description: `A free Astro landing page template built with Lumen UI, linking store, dashboard, portfolio, and blog templates, in ${starterThemes.length} themes.`
  },
  {
    id: 'ecommerce',
    label: 'Store',
    path: 'ecommerce',
    title: 'Free Astro Ecommerce Template',
    description:
      'A free Astro ecommerce template built with Lumen UI: product categories, quick views, and a working browser cart, ready for your commerce backend.'
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: 'dashboard',
    title: 'Free Astro Dashboard Template',
    description: `A free Astro dashboard template built with Lumen UI: key metrics, revenue and category charts, goals, and a filterable orders table in ${starterThemes.length} themes.`
  },
  {
    id: 'portfolio',
    label: 'Portfolio',
    path: 'portfolio',
    title: 'Free Astro Portfolio Template',
    description:
      'A free Astro portfolio template built with Lumen UI, with filterable projects, services, testimonials, latest writing, and a contact form.'
  },
  {
    id: 'blog',
    label: 'Blog',
    path: 'blog',
    title: 'Notes on making things',
    description:
      'A free Astro blog template built with Lumen UI and content collections, with tag filters, reading time, a table of contents, and RSS.'
  }
] as const satisfies readonly StarterPage[]

const allPages: readonly StarterPage[] = starterPages

/** A template's default title, description, and path, whether or not this build includes it. */
export const findStarterPage = (id: StarterPageId): StarterPage =>
  allPages.find(page => page.id === id) ?? starterPages[0]

/**
 * The templates this build includes, in navigation order, with the paths they are served at. In
 * single-template mode that is one page at the empty path.
 */
export const getStarterPages = (config: StarterConfig = starterConfig): readonly StarterPage[] => {
  if (config.template !== undefined) {
    const only = allPages.find(page => page.id === config.template)

    if (!only) throw new Error(`starterConfig.template is "${config.template}", which is not in starterPages.`)

    return [{ ...only, path: '' }]
  }

  const omitted = new Set(config.omit)
  const pages = allPages.filter(page => !omitted.has(page.id))
  const [first, ...rest] = pages

  if (!first) throw new Error('starterConfig.omit leaves out every template in starterPages.')

  // Something must answer at `/`. Without the landing page, the first remaining template does.
  return pages.some(page => page.path === '') ? pages : [{ ...first, path: '' }, ...rest]
}

/** One template as this build serves it, or `undefined` when the build leaves it out. */
export const getStarterPage = (id: StarterPageId, config: StarterConfig = starterConfig): StarterPage | undefined =>
  getStarterPages(config).find(page => page.id === id)

/** Check before linking from one template to another, so a removed template leaves no dead link. */
export const isStarterPageEnabled = (id: StarterPageId, config: StarterConfig = starterConfig): boolean =>
  getStarterPage(id, config) !== undefined

/** Templates with their own detail pages: posts, case studies, and products. */
export type StarterSection = 'blog' | 'ecommerce' | 'portfolio'

/** Detail folders for a template served at `/`, which has no path of its own to nest them under. */
const rootDetailPaths: Readonly<Record<StarterSection, string>> = {
  blog: 'posts',
  ecommerce: 'products',
  portfolio: 'work'
}

/** Folder of a template's detail pages: `blog`, `ecommerce`, and `portfolio`, or the root folders above. */
export const starterDetailPath = (section: StarterSection, config: StarterConfig = starterConfig): string =>
  (getStarterPage(section, config) ?? findStarterPage(section)).path || rootDetailPaths[section]

/** Joins the base path and a page path into a root-relative URL with no trailing slash. */
export const starterHref = (basePath: string, path = ''): string => {
  const base = basePath.replace(/\/+$/u, '')
  const tail = path.replace(/^\/+|\/+$/gu, '')

  if (!tail) return base || '/'

  return `${base}/${tail}`
}

/** URL of a template in this build, or `undefined` when the build leaves it out. */
export const starterPageHref = (
  basePath: string,
  id: StarterPageId,
  config: StarterConfig = starterConfig
): string | undefined => {
  const page = getStarterPage(id, config)

  return page ? starterHref(basePath, page.path) : undefined
}

/** URL of one post, case study, or product. */
export const starterDetailHref = (
  basePath: string,
  section: StarterSection,
  slug: string,
  config: StarterConfig = starterConfig
): string => starterHref(basePath, `${starterDetailPath(section, config)}/${encodeURIComponent(slug)}`)

/** The blog feed's URL, or `undefined` when the build has no blog. */
export const starterFeedHref = (basePath: string, config: StarterConfig = starterConfig): string | undefined =>
  isStarterPageEnabled('blog', config) ? starterHref(basePath, 'rss.xml') : undefined

/** One route `src/lib/routes.ts` adds to the build. */
export interface StarterRoute {
  /** Astro route pattern below the base path, such as `/products/[slug]`. */
  pattern: string
  /** File in `src/routes/` that renders the route. */
  entrypoint: string
}

const routePattern = (path: string) => `/${path.replace(/^\/+|\/+$/gu, '')}`

/** Every route of the templates in this build. The 404 page and robots.txt live in `src/pages/`. */
export const getStarterRoutes = (config: StarterConfig = starterConfig): StarterRoute[] =>
  getStarterPages(config).flatMap((page): StarterRoute[] => {
    const index = { pattern: routePattern(page.path), entrypoint: `${page.id}.astro` }
    const detail = (section: StarterSection, entrypoint: string) => ({
      pattern: routePattern(`${starterDetailPath(section, config)}/[slug]`),
      entrypoint
    })

    const feed = { pattern: '/rss.xml', entrypoint: 'rss.xml.ts' }

    if (page.id === 'blog') return [index, detail('blog', 'post.astro'), feed]

    if (page.id === 'ecommerce') return [index, detail('ecommerce', 'product.astro')]

    if (page.id === 'portfolio') return [index, detail('portfolio', 'project.astro')]

    return [index]
  })
