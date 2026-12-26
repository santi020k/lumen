import type { AuditedPage } from '@santi020k/og/audit'

export type SocialCardVisual = 'home' | 'components' | 'themes' | 'charts' | 'ai' | 'docs'

const sections = [
  { prefix: '/blog', badge: 'Blog' },
  { prefix: '/guides', badge: 'Product guides' },
  { prefix: '/templates', badge: 'Templates' },
  { prefix: '/docs/apple', badge: 'SwiftUI' },
  { prefix: '/docs/android', badge: 'Android / Compose' },
  { prefix: '/docs/react-native', badge: 'React Native' },
  { prefix: '/docs/components', badge: 'Web components' },
  { prefix: '/docs/frameworks/dioxus', badge: 'Dioxus / Rust' },
  { prefix: '/docs/frameworks/gpui', badge: 'GPUI / Rust' },
  { prefix: '/docs/frameworks/tauri', badge: 'Tauri / Rust' },
  { prefix: '/docs/frameworks', badge: 'Web frameworks' },
  { prefix: '/docs', badge: 'Documentation' }
]

const isWithinRoute = (pathname: string, route: string) => pathname === route || pathname.startsWith(`${route}/`)

const getBadge = (pathname: string) => {
  if (pathname === '/') return 'Lumen UI'

  return sections.find(section => isWithinRoute(pathname, section.prefix))?.badge ?? 'Community & resources'
}

const getCardTitle = (pathname: string, title: string) =>
  pathname === '/' ? 'A shared language. Every interface.' : title.replace(/\s[-–—]\sLumen (?:UI|templates)$/, '')

/**
 * Drop a lead-in that repeats the card heading, such as "Timer for SwiftUI: ", so the card text
 * adds information instead of restating the title right above it. The page description is unchanged.
 */
const getCardDescription = (cardTitle: string, description: string) => {
  const separator = description.indexOf(': ')

  if (separator <= 0) return description

  const leadIn = description.slice(0, separator).toLocaleLowerCase('en')
  const heading = cardTitle.toLocaleLowerCase('en')
  const rest = description.slice(separator + 2).trim()

  return rest && (heading === leadIn || heading.startsWith(`${leadIn} `)) ? rest : description
}

/** Keep rendered image metadata and the generated route manifest aligned. */
export const getSocialCardAlt = (pathname: string, title: string) =>
  `${getCardTitle(pathname, title)} — ${getBadge(pathname)} social preview from Lumen UI`

const componentRoutes = [
  '/docs/components',
  '/docs/apple/components',
  '/docs/android/components',
  '/docs/react-native/components',
  '/docs/react-native/demos'
]

const themeRoutes = [
  '/docs/fonts',
  '/docs/palettes',
  '/docs/theme-packs',
  '/docs/theme-playground',
  '/docs/dots',
  '/docs/classic',
  '/docs/web/themes'
]

const chartComponents = new Set(['box-plot', 'calendar-heatmap', 'chart-motion', 'heatmap', 'histogram', 'sparkline'])

const getVisual = (pathname: string): SocialCardVisual => {
  if (pathname === '/') return 'home'

  if (themeRoutes.some(route => isWithinRoute(pathname, route))) return 'themes'

  if (['/docs/web/data-visualization', '/docs/web/reporting'].some(route => isWithinRoute(pathname, route))) {
    return 'charts'
  }

  if (['/docs/mcp', '/docs/ai-skill'].some(route => isWithinRoute(pathname, route))) return 'ai'

  if (componentRoutes.some(route => isWithinRoute(pathname, route))) {
    const component = pathname.split('/').filter(Boolean).at(-1)

    if (component && (component.endsWith('-chart') || chartComponents.has(component))) return 'charts'

    if (component === 'theme') return 'themes'

    return 'components'
  }

  return 'docs'
}

const eyebrows = {
  ai: 'AI & developer tools',
  charts: 'Charts & reporting',
  components: 'Accessible components',
  docs: 'Accessible web & native UI',
  home: 'Accessible web & native UI',
  themes: 'Shared themes & typography'
} satisfies Record<SocialCardVisual, string>

/** Final rendered metadata is the source for both share cards and their manifest. */
export const getSocialCardMetadata = (page: AuditedPage) => {
  if (!page.title?.trim() || !page.description?.trim() || !page.canonical) {
    throw new Error(`Missing social-card metadata for ${page.route}`)
  }

  const pathname = new URL(page.canonical).pathname
  const visual = getVisual(pathname)
  const cardTitle = getCardTitle(pathname, page.title)
  const cardDescription =
    visual === 'home'
      ? 'Accessible components, shared themes, and tools for building with AI.'
      : getCardDescription(cardTitle, page.description)
  const badge = getBadge(pathname)

  return {
    alt: getSocialCardAlt(pathname, page.title),
    badge,
    cardDescription,
    cardTitle,
    description: page.description,
    eyebrow: eyebrows[visual],
    pathname,
    title: page.title,
    visual
  }
}
