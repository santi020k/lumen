import type { NativePlatformId } from '../data/native-components'

/** Suffix every documentation page title ends with. */
export const siteTitleSuffix = ' - Lumen UI'

/** Lengths search results show before truncating, in characters. */
export const metadataLimits = { description: 160, title: 65 } as const

/** Framework names searchers use for each native platform. */
export const nativePlatformSearchLabels: Record<NativePlatformId, string> = {
  android: 'Jetpack Compose',
  apple: 'SwiftUI',
  'react-native': 'React Native'
}

/**
 * Routes kept out of search results and the sitemap. Fixtures under `/internal/` exist for tests, and
 * React Native demos repeat the live preview already embedded in each component's documentation, and
 * the Dot Studio embed is a standalone iframe document.
 */
const noindexPathPrefixes = ['/internal/', '/docs/react-native/demos/'] as const
const noindexPaths = new Set(['/dots/embed', '/dots/embed/'])
// Once the Dots site is live, /dots only forwards legacy links there and carries `noindex`.
const movedDotsPaths = new Set(['/dots', '/dots/'])

export const isIndexablePath = (pathname: string, { dotsMoved = false }: { dotsMoved?: boolean } = {}): boolean =>
  !noindexPaths.has(pathname) &&
  !(dotsMoved && movedDotsPaths.has(pathname)) &&
  !noindexPathPrefixes.some(prefix => pathname.startsWith(prefix))

const endsSentence = (text: string): boolean => ['.', '!', '?'].some(mark => text.endsWith(mark))

/** Appends the first sentence from `additions` that keeps the description within the limit. */
export const composeDescription = (
  base: string,
  additions: readonly string[],
  limit: number = metadataLimits.description
): string => {
  const trimmed = base.trim()
  const trimmedBase = trimmed === '' || endsSentence(trimmed) ? trimmed : `${trimmed}.`

  for (const addition of additions) {
    const candidate = `${trimmedBase} ${addition.trim()}`

    if (candidate.length <= limit) return candidate
  }

  return trimmedBase
}

/** Builds a title from a subject, the first qualifier that fits within the limit, and the site suffix. */
export const composeTitle = (
  subject: string,
  qualifiers: readonly string[] = [],
  limit: number = metadataLimits.title
): string => {
  const trimmedSubject = subject.trim()

  for (const qualifier of qualifiers) {
    const candidate = `${trimmedSubject} ${qualifier.trim()}${siteTitleSuffix}`

    if (candidate.length <= limit) return candidate
  }

  return `${trimmedSubject}${siteTitleSuffix}`
}
