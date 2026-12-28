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

export type AppearanceMode = (typeof appearanceModes)[number]

export interface SiteLink {
  label: string
  href: string
}

export interface ResolvedSiteConfig {
  /** Selected templates in navigation order. */
  templates: readonly TemplateId[]
  /** The template visitors reach from the home route and the brand link. */
  home: TemplateId
  url: string | undefined
  brand: {
    name: string
    shortName: string
    logo: string | undefined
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
  social: readonly SiteLink[]
  appearance: { theme: string; mode: AppearanceMode }
  features: { rss: boolean; search: boolean }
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
  brand: {
    name: 'Lumen Astro Starter',
    shortName: 'Astro starter',
    logo: undefined,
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
  social: [],
  appearance: { theme: 'harbor', mode: 'system' },
  features: { rss: true, search: true }
}

/**
 * Validates parsed `site.config.json` and fills in defaults. Throws `SiteConfigError` listing every
 * problem, so a mistyped setting stops the build instead of publishing the wrong pages. Unknown keys are
 * ignored here and preserved by `setup.mjs`.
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
  if (url) {
    const origin = URL.canParse(url) ? new URL(url) : undefined
    if (
      !origin ||
      !['http:', 'https:'].includes(origin.protocol) ||
      origin.pathname !== '/' ||
      origin.username ||
      origin.password ||
      origin.search ||
      origin.hash
    ) {
      read.problems.push('url must be an HTTP or HTTPS origin without a path, credentials, query or fragment.')
    }
  }

  const brand = read.object(root.brand, 'brand')
  const logo = read.optionalText(brand.logo, 'brand.logo')
  if (logo && (!logo.startsWith('/') || !isSafeHref(logo))) {
    read.problems.push('brand.logo must be a local path such as /logo.svg.')
  }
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
    brand: {
      logo,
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
    social: read.links(root.social, 'social', defaults.social),
    appearance: { theme, mode },
    features: {
      rss: read.flag(features.rss, 'features.rss', defaults.features.rss),
      search: read.flag(features.search, 'features.search', defaults.features.search)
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
