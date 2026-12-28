import { starterThemes } from '../scripts/themes.ts'
import type { ResolvedSiteConfig, TemplateId } from './site-config.ts'

/**
 * Titles, descriptions, and footer copy for each branding mode. Dependency-free like `site-config.ts`, so the
 * site, `setup.mjs`, and `production-check.mjs` all show the same metadata. Override any value in
 * `site.config.json` (`pages.<id>`, `brand.description`, `footer`) instead of editing it here.
 */

interface PageDefaults {
  label: string
  /** Document title before the site name, as the starter demo ships it. */
  title: string
  description: string
}

/** The starter demo's metadata. `production-check.mjs` reports any of it that reaches production. */
export const starterPageDefaults: Readonly<Record<TemplateId, PageDefaults>> = {
  landing: {
    label: 'Landing',
    title: 'Free Astro Landing Page Template',
    description: `A free Astro landing page template built with Lumen UI, linking store, dashboard, portfolio, and blog templates, in ${starterThemes.length} themes.`
  },
  ecommerce: {
    label: 'Store',
    title: 'Free Astro Ecommerce Template',
    description:
      'A free Astro ecommerce template built with Lumen UI: product categories, quick views, and a working browser cart, ready for your commerce backend.'
  },
  dashboard: {
    label: 'Dashboard',
    title: 'Free Astro Dashboard Template',
    description: `A free Astro dashboard template built with Lumen UI: key metrics, revenue and category charts, goals, and a filterable orders table in ${starterThemes.length} themes.`
  },
  portfolio: {
    label: 'Portfolio',
    title: 'Free Astro Portfolio Template',
    description:
      'A free Astro portfolio template built with Lumen UI, with filterable projects, services, testimonials, latest writing, and a contact form.'
  },
  blog: {
    label: 'Blog',
    title: 'Notes on making things',
    description:
      'A free Astro blog template built with Lumen UI and content collections, with tag filters, reading time, a table of contents, and RSS.'
  }
}

export const starterSiteDescription = `Five free Astro templates built with Lumen UI: a landing page, storefront, dashboard, portfolio, and blog in ${starterThemes.length} themes.`

export const starterFooter = {
  tagline: 'Make it yours.',
  colophon: 'MIT license · Built with Astro and Lumen UI',
  text: (pages: number) =>
    `${pages} ${pages === 1 ? 'template' : 'templates'}, ${starterThemes.length} themes, light and dark. Free for personal and commercial projects.`
} as const

/** Site description: `brand.description`, else the starter's in starter branding, else the site name. */
export const siteDescription = (config: ResolvedSiteConfig): string =>
  config.brand.description ?? (config.branding === 'starter' ? starterSiteDescription : config.brand.name)

export interface PageMetadata {
  label: string
  title: string
  description: string
  /** Social preview image from `pages.<id>.image`, else `brand.socialImage`. `undefined` uses generated cards. */
  image: string | undefined
}

/**
 * Effective metadata of one template. Production branding drops the starter's marketing titles: the title
 * becomes the navigation label and the description becomes the site description.
 */
export const pageMetadata = (config: ResolvedSiteConfig, id: TemplateId): PageMetadata => {
  const defaults = starterPageDefaults[id]
  const custom = config.pages[id] ?? {}
  const label = config.navigation.labels[id] ?? defaults.label
  const starter = config.branding === 'starter'

  return {
    label,
    title: custom.title ?? (starter ? defaults.title : label),
    description: custom.description ?? (starter ? defaults.description : siteDescription(config)),
    image: custom.image ?? config.brand.socialImage
  }
}

export interface FooterCopy {
  tagline: string | undefined
  text: string | undefined
  colophon: string | undefined
  credit: boolean
}

/** Footer copy after `footer` settings and branding defaults. `undefined` hides an item. */
export const footerCopy = (config: ResolvedSiteConfig, year = new Date().getFullYear()): FooterCopy => {
  const { footer } = config
  const starter = config.branding === 'starter'
  const pick = (value: string | false | undefined, fallback: string | undefined) =>
    value === false ? undefined : (value ?? fallback)

  return {
    tagline: pick(footer.tagline, starter ? starterFooter.tagline : config.brand.name),
    text: pick(footer.text, starter ? starterFooter.text(config.templates.length) : config.brand.description),
    colophon: pick(footer.colophon, starter ? starterFooter.colophon : `© ${year} ${config.brand.author.name}`),
    credit: footer.credit ?? true
  }
}
