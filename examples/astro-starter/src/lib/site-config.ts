import { findStarterTheme } from '../scripts/themes.ts'

/**
 * Reads and validates `site.config.json`. This module has no dependencies, so the site, `astro.config.mjs`,
 * `setup.mjs` and `production-check.mjs` share it. Keep its syntax erasable: Node runs it by stripping types.
 */

export const templateIds = ['landing', 'ecommerce', 'dashboard', 'portfolio', 'blog'] as const

export type TemplateId = (typeof templateIds)[number]

/** Route of each template below the base path. The landing page is the home route. */
export const templatePaths: Readonly<Record<TemplateId, string>> = {
  landing: '',
  ecommerce: 'ecommerce',
  dashboard: 'dashboard',
  portfolio: 'portfolio',
  blog: 'blog'
}

export const appearanceModes = ['system', 'light', 'dark'] as const

type AppearanceMode = (typeof appearanceModes)[number]

/**
 * `starter` keeps the demo's titles, descriptions, footer copy, and promotional sections. `production` uses the
 * brand's own copy wherever `site.config.json` does not set it, and hides the starter promotion.
 */
export const brandingModes = ['starter', 'production'] as const

export type BrandingMode = (typeof brandingModes)[number]

interface SiteLink {
  label: string
  href: string
}

/** Per-template metadata. Missing values fall back to the branding mode's defaults. */
export interface PageSettings {
  title?: string
  description?: string
  /** Social preview image: a local path such as /social/store.png, or an https URL. */
  image?: string
}

/** Footer copy. `false` hides an item; a missing value uses the branding mode's default. */
export interface FooterSettings {
  tagline?: string | false
  text?: string | false
  colophon?: string | false
  /** Shows the "Made by" credit. Defaults to true. */
  credit?: boolean
}

export interface ResolvedSiteConfig {
  /** Selected templates in navigation order. */
  templates: readonly TemplateId[]
  /** The template visitors reach from the home route and the brand link. */
  home: TemplateId
  url: string | undefined
  branding: BrandingMode
  brand: {
    name: string
    shortName: string
    logo: string | undefined
    /** Browser tab icon. Defaults to the logo, then the Lumen icon. */
    favicon: string | undefined
    /** 180×180 PNG for home screens. Defaults to the generated Lumen icon. */
    touchIcon: string | undefined
    /** Social preview image for every page without its own `pages.<id>.image`. Defaults to generated cards. */
    socialImage: string | undefined
    /** `undefined` keeps the starter's generated description. */
    description: string | undefined
    locale: string
    author: { name: string; url: string }
    /** Name in the footer credit. Defaults to the author name. */
    credit: string
  }
  navigation: {
    labels: Readonly<Partial<Record<TemplateId, string>>>
    footerTitle: string
    footerLinks: readonly SiteLink[]
  }
  /** Only the values set in `site.config.json`; `src/lib/site-metadata.ts` fills in the rest. */
  pages: Readonly<Partial<Record<TemplateId, Readonly<PageSettings>>>>
  /** Only the values set in `site.config.json`; `src/lib/site-metadata.ts` fills in the rest. */
  footer: Readonly<FooterSettings>
  social: readonly SiteLink[]
  appearance: { theme: string; mode: AppearanceMode }
  /** `starterPromo` defaults to true in starter branding and false in production branding. */
  features: { rss: boolean; search: boolean; starterPromo: boolean }
}

export class SiteConfigError extends Error {
  readonly problems: readonly string[]

  constructor(problems: readonly string[], options?: ErrorOptions) {
    super(`site.config.json is invalid:\n- ${problems.join('\n- ')}`, options)
    this.name = 'SiteConfigError'
    this.problems = problems
  }
}

type JsonObject = Record<string, unknown>

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isTemplateId = (value: unknown): value is TemplateId =>
  typeof value === 'string' && (templateIds as readonly string[]).includes(value)

const isMode = (value: unknown): value is AppearanceMode =>
  typeof value === 'string' && (appearanceModes as readonly string[]).includes(value)

const isBrandingMode = (value: unknown): value is BrandingMode =>
  typeof value === 'string' && (brandingModes as readonly string[]).includes(value)

const maxText = 300

/** Accepts root-relative, fragment, `mailto:`, and `http(s):` links. Rejects script and data URLs. */
export const isSafeHref = (href: string): boolean => {
  if (href.length === 0 || href.length > 2048 || href.includes('\\') || href.trim() !== href) return false
  if (href.startsWith('/') || href.startsWith('#')) return !href.startsWith('//')

  try {
    const { protocol } = new URL(href)

    return protocol === 'https:' || protocol === 'http:' || protocol === 'mailto:'
  } catch {
    return false
  }
}

/** A root-relative path to a file in `public/`, such as /favicon.svg. */
export const isLocalPath = (href: string): boolean => {
  if (!href.startsWith('/') || !isSafeHref(href) || href.includes('#')) return false
  try {
    const path = decodeURIComponent(href.split('?')[0] ?? '')
    return (
      !path.includes('\\') &&
      !path.includes('\0') &&
      path
        .slice(1)
        .split('/')
        .every(part => part !== '' && part !== '.' && part !== '..')
    )
  } catch {
    return false
  }
}

export const isSiteOrigin = (value: string): boolean => {
  if (!URL.canParse(value)) return false
  const url = new URL(value)
  return (
    ['http:', 'https:'].includes(url.protocol) &&
    url.pathname === '/' &&
    !url.username &&
    !url.password &&
    !url.search &&
    !url.hash
  )
}

/** A local path or an https URL, for social preview images. */
export const isImageSource = (href: string): boolean =>
  isLocalPath(href) || (isSafeHref(href) && href.startsWith('https://'))

class Reader {
  readonly problems: string[] = []

  object(value: unknown, path: string): JsonObject {
    if (value === undefined) return {}
    if (isObject(value)) return value

    this.problems.push(`${path} must be an object.`)

    return {}
  }

  text(value: unknown, path: string, fallback: string): string {
    if (value === undefined) return fallback
    if (typeof value === 'string' && value.trim() !== '' && value.length <= maxText) return value.trim()

    this.problems.push(`${path} must be non-empty text of at most ${maxText} characters.`)

    return fallback
  }

  optionalText(value: unknown, path: string): string | undefined {
    if (value === undefined || value === null) return undefined

    return this.text(value, path, '')
  }

  /** Text, or `false` to hide the item. */
  textOrHidden(value: unknown, path: string): string | false | undefined {
    if (value === false) return false

    return this.optionalText(value, path)
  }

  flag(value: unknown, path: string, fallback: boolean): boolean {
    if (value === undefined) return fallback
    if (typeof value === 'boolean') return value

    this.problems.push(`${path} must be true or false.`)

    return fallback
  }

  links(value: unknown, path: string, fallback: readonly SiteLink[]): readonly SiteLink[] {
    if (value === undefined) return fallback

    if (!Array.isArray(value)) {
      this.problems.push(`${path} must be a list.`)

      return fallback
    }

    return value.flatMap((item: unknown, index) => {
      const itemPath = `${path}[${index}]`

      if (!isObject(item)) {
        this.problems.push(`${itemPath} must be an object with label and href.`)

        return []
      }

      const label = this.text(item.label, `${itemPath}.label`, '')
      const href = this.text(item.href, `${itemPath}.href`, '')

      if (href && !isSafeHref(href)) {
        this.problems.push(`${itemPath}.href must be a root-relative, #fragment, mailto:, or http(s) URL.`)

        return []
      }

      return label && href ? [{ label, href }] : []
    })
  }
}

/** The starter's shipped settings. A missing key falls back to these values. */
export const defaultSiteConfig: ResolvedSiteConfig = {
  templates: templateIds,
  home: 'landing',
  url: undefined,
  branding: 'starter',
  brand: {
    name: 'Lumen Astro Starter',
    shortName: 'Astro starter',
    logo: undefined,
    favicon: undefined,
    touchIcon: undefined,
    socialImage: undefined,
    description: undefined,
    locale: 'en',
    author: { name: 'Santiago Molina', url: 'https://santi020k.com' },
    credit: 'santi020k'
  },
  navigation: {
    labels: {},
    footerTitle: 'Lumen UI',
    footerLinks: [
      { label: 'Astro documentation', href: 'https://lumen.santi020k.com/docs/frameworks/astro' },
      { label: 'Components', href: 'https://lumen.santi020k.com/docs/components' },
      { label: 'Lumen themes', href: 'https://lumen.santi020k.com/docs/web/themes' },
      { label: 'Astro Themes listing', href: 'https://astro.build/themes/details/lumen-astro-starter/' }
    ]
  },
  pages: {},
  footer: {},
  social: [],
  appearance: { theme: 'harbor', mode: 'system' },
  features: { rss: true, search: true, starterPromo: true }
}

/** A starter default that still shows in production branding, and the value that clears it. */
export interface StarterBrandingLeft {
  path: readonly string[]
  /** Value setup writes to clear it. */
  value: unknown
  description: string
}

/**
 * Lumen and starter-author defaults that production branding still shows: the Lumen documentation links,
 * the "Lumen UI" footer group title, and a credit or copyright line naming the starter author. Setup offers to
 * clear them. Images are not listed: the starter never replaces or removes files in `public/`.
 */
export const starterBrandingLeft = (config: ResolvedSiteConfig, rawFooterLinks?: unknown): StarterBrandingLeft[] => {
  if (config.branding !== 'production') return []

  const defaults = defaultSiteConfig
  const left: StarterBrandingLeft[] = []
  const { footerLinks, footerTitle } = config.navigation

  // The resolver strips custom link fields. Compare the raw list before offering to clear it.
  if (JSON.stringify(rawFooterLinks ?? footerLinks) === JSON.stringify(defaults.navigation.footerLinks)) {
    left.push({
      path: ['navigation', 'footerLinks'],
      value: [],
      description: 'Footer links to the Lumen documentation and the Astro Themes listing'
    })
  } else if (footerLinks.length > 0 && footerTitle === defaults.navigation.footerTitle) {
    left.push({
      path: ['navigation', 'footerTitle'],
      value: 'Links',
      description: `Footer link group titled "${defaults.navigation.footerTitle}"`
    })
  }

  const starterCredit =
    config.brand.credit === defaults.brand.credit || config.brand.credit === defaults.brand.author.name

  if (config.footer.credit !== false && starterCredit) {
    left.push({
      path: ['footer', 'credit'],
      value: false,
      description: `"Made by ${config.brand.credit}" credit linking to ${config.brand.author.url}`
    })
  }

  if (config.footer.colophon === undefined && config.brand.author.name === defaults.brand.author.name) {
    left.push({
      path: ['footer', 'colophon'],
      value: false,
      description: `Copyright line naming ${defaults.brand.author.name}`
    })
  }

  return left
}

/**
 * Validates parsed `site.config.json` and fills in defaults. Throws `SiteConfigError` listing every
 * problem, so a mistyped setting stops the build instead of publishing the wrong pages. Unknown keys, such as
 * `$schema`, are ignored here and preserved by `setup.mjs`. Keep `site.config.schema.json` in step with it.
 */
export const resolveSiteConfig = (raw: unknown): ResolvedSiteConfig => {
  const read = new Reader()
  const defaults = defaultSiteConfig
  const root = read.object(raw, 'The file')

  if (root.version !== undefined && root.version !== 1) read.problems.push('version must be 1.')

  let templates: TemplateId[] = [...defaults.templates]

  if (root.templates !== undefined) {
    if (Array.isArray(root.templates)) {
      templates = []

      for (const [index, id] of root.templates.entries()) {
        if (!isTemplateId(id)) read.problems.push(`templates[${index}] must be one of ${templateIds.join(', ')}.`)
        else if (templates.includes(id)) read.problems.push(`templates lists ${id} more than once.`)
        else templates.push(id)
      }

      if (root.templates.length === 0) read.problems.push('templates must list at least one template.')
    } else {
      read.problems.push('templates must be a list.')
    }
  }

  // With the landing page selected it is always home; otherwise use `home` or the first template.
  let home: TemplateId = templates.includes('landing') ? 'landing' : (templates[0] ?? 'landing')

  if (root.home !== undefined) {
    if (!isTemplateId(root.home) || !templates.includes(root.home)) {
      read.problems.push('home must be one of the selected templates.')
    } else if (templates.includes('landing') && root.home !== 'landing') {
      read.problems.push('home must be landing while the landing template is selected.')
    } else {
      home = root.home
    }
  }

  const url = read.optionalText(root.url, 'url')
  if (url && !isSiteOrigin(url)) {
    read.problems.push('url must be an HTTP or HTTPS origin without a path, credentials, query or fragment.')
  }

  let branding: BrandingMode = defaults.branding

  if (root.branding !== undefined) {
    if (isBrandingMode(root.branding)) {
      branding = root.branding
    } else {
      read.problems.push(`branding must be one of ${brandingModes.join(', ')}.`)
    }
  }

  const brand = read.object(root.brand, 'brand')
  const localFile = (key: string, example: string): string | undefined => {
    const value = read.optionalText(brand[key], `brand.${key}`)

    if (value && !isLocalPath(value)) read.problems.push(`brand.${key} must be a local path such as ${example}.`)

    return value
  }
  const logo = localFile('logo', '/logo.svg')
  const favicon = localFile('favicon', '/favicon.svg')
  const touchIcon = localFile('touchIcon', '/apple-touch-icon.png')
  const socialImage = read.optionalText(brand.socialImage, 'brand.socialImage')

  if (socialImage && !isImageSource(socialImage)) {
    read.problems.push('brand.socialImage must be a local path such as /social.png or an https URL.')
  }

  const rawPages = read.object(root.pages, 'pages')
  const pages: Partial<Record<TemplateId, PageSettings>> = {}

  for (const [id, value] of Object.entries(rawPages)) {
    // File-based pages can keep their own metadata in the raw config.
    if (!isTemplateId(id)) continue

    const entry = read.object(value, `pages.${id}`)
    const settings: PageSettings = {}
    const title = read.optionalText(entry.title, `pages.${id}.title`)
    const description = read.optionalText(entry.description, `pages.${id}.description`)
    const image = read.optionalText(entry.image, `pages.${id}.image`)

    if (title) settings.title = title
    if (description) settings.description = description
    if (image && !isImageSource(image)) {
      read.problems.push(`pages.${id}.image must be a local path such as /social/${id}.png or an https URL.`)
    } else if (image) {
      settings.image = image
    }

    pages[id] = settings
  }

  const rawFooter = read.object(root.footer, 'footer')
  const footer: FooterSettings = {}

  for (const key of ['tagline', 'text', 'colophon'] as const) {
    const value = read.textOrHidden(rawFooter[key], `footer.${key}`)

    if (value !== undefined) footer[key] = value
  }

  if (rawFooter.credit !== undefined) footer.credit = read.flag(rawFooter.credit, 'footer.credit', true)
  const locale = read.text(brand.locale, 'brand.locale', defaults.brand.locale)
  try {
    Intl.getCanonicalLocales(locale)
  } catch {
    read.problems.push('brand.locale must be a language tag such as en or es-CO.')
  }
  const author = read.object(brand.author, 'brand.author')
  const authorName = read.text(author.name, 'brand.author.name', defaults.brand.author.name)
  const authorUrl = read.text(author.url, 'brand.author.url', defaults.brand.author.url)

  if (!isSafeHref(authorUrl)) read.problems.push('brand.author.url must be an http(s) or root-relative URL.')

  const navigation = read.object(root.navigation, 'navigation')
  const rawLabels = read.object(navigation.labels, 'navigation.labels')
  const labels: Partial<Record<TemplateId, string>> = {}

  for (const [id, label] of Object.entries(rawLabels)) {
    if (isTemplateId(id)) labels[id] = read.text(label, `navigation.labels.${id}`, '')
    else read.problems.push(`navigation.labels.${id} is not a template.`)
  }

  const appearance = read.object(root.appearance, 'appearance')
  const theme = read.text(appearance.theme, 'appearance.theme', defaults.appearance.theme)
  if (!findStarterTheme(theme)) read.problems.push('appearance.theme must name a theme in src/scripts/themes.ts.')
  let mode = defaults.appearance.mode

  if (appearance.mode !== undefined) {
    if (isMode(appearance.mode)) mode = appearance.mode
    else read.problems.push(`appearance.mode must be one of ${appearanceModes.join(', ')}.`)
  }

  const features = read.object(root.features, 'features')

  const config: ResolvedSiteConfig = {
    templates,
    home,
    url,
    branding,
    brand: {
      logo,
      favicon,
      touchIcon,
      socialImage,
      name: read.text(brand.name, 'brand.name', defaults.brand.name),
      shortName: read.text(brand.shortName, 'brand.shortName', defaults.brand.shortName),
      description: read.optionalText(brand.description, 'brand.description'),
      locale,
      author: { name: authorName, url: authorUrl },
      credit: read.text(brand.credit, 'brand.credit', brand.author === undefined ? defaults.brand.credit : authorName)
    },
    navigation: {
      labels,
      footerTitle: read.text(navigation.footerTitle, 'navigation.footerTitle', defaults.navigation.footerTitle),
      footerLinks: read.links(navigation.footerLinks, 'navigation.footerLinks', defaults.navigation.footerLinks)
    },
    pages,
    footer,
    social: read.links(root.social, 'social', defaults.social),
    appearance: { theme, mode },
    features: {
      rss: read.flag(features.rss, 'features.rss', defaults.features.rss),
      search: read.flag(features.search, 'features.search', defaults.features.search),
      starterPromo: read.flag(features.starterPromo, 'features.starterPromo', branding === 'starter')
    }
  }

  if (read.problems.length > 0) throw new SiteConfigError(read.problems)

  return config
}

/** The feed exists only with the blog selected and RSS turned on. */
export const isFeedEnabled = (config: ResolvedSiteConfig): boolean =>
  config.features.rss && config.templates.includes('blog')

/** A single selected template owns the home URL. Multi-template sites keep their named paths. */
export const templatePath = (config: ResolvedSiteConfig, id: TemplateId): string =>
  config.templates.length === 1 && config.home === id ? '' : templatePaths[id]

export type StarterSection = 'blog' | 'ecommerce' | 'portfolio'

const rootDetails = { blog: 'posts', ecommerce: 'products', portfolio: 'work' } as const

export const detailPath = (config: ResolvedSiteConfig, section: StarterSection): string =>
  templatePath(config, section) || rootDetails[section]
