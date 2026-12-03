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
    { label: 'Themes', href: 'https://lumen.santi020k.com/docs/web/themes' }
  ]
} as const

export type StarterPageId = 'blog' | 'dashboard' | 'ecommerce' | 'landing' | 'portfolio'

interface StarterPage {
  id: StarterPageId
  /** Navigation label. */
  label: string
  /** Path below the base path, without slashes. The landing page is the empty path. */
  path: string
  /** Document title before the site name. */
  title: string
  description: string
}

/** Every template in navigation order. Remove an entry here and its page file to drop a template. */
export const starterPages = [
  {
    id: 'landing',
    label: 'Landing',
    path: '',
    title: 'Make room for your next idea',
    description: site.description
  },
  {
    id: 'ecommerce',
    label: 'Store',
    path: 'ecommerce',
    title: 'Objects for everyday living',
    description: 'A sample storefront with a working cart, built with Astro and Lumen UI.'
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: 'dashboard',
    title: 'A clearer view of your business',
    description: 'A sample analytics dashboard with period filters, charts, and orders, built with Astro and Lumen UI.'
  },
  {
    id: 'portfolio',
    label: 'Portfolio',
    path: 'portfolio',
    title: 'Good design makes space',
    description: 'A sample portfolio with filterable projects and a testimonial, built with Astro and Lumen UI.'
  },
  {
    id: 'blog',
    label: 'Blog',
    path: 'blog',
    title: 'Notes on making things',
    description: 'A sample blog powered by Astro content collections and Lumen UI typography.'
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
