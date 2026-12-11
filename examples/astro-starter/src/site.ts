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

interface StarterPage {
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

/** Every template in navigation order. Remove an entry here and its page file to drop a template. */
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

export const findStarterPage = (id: StarterPageId) => starterPages.find(page => page.id === id) ?? starterPages[0]

/** Joins the base path and a page path into a root-relative URL with no trailing slash. */
export const starterHref = (basePath: string, path = ''): string => {
  const base = basePath.replace(/\/+$/u, '')
  const tail = path.replace(/^\/+|\/+$/gu, '')

  if (!tail) return base || '/'

  return `${base}/${tail}`
}
