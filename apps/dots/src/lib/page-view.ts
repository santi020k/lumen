import type { DotsAnalyticsEvent } from './analytics'
import { dotsCatalog, dotsComponentsPath } from './dots-catalog'

const componentSlugs = new Set(dotsCatalog.map(entry => entry.slug))

/** The view event for a page, or `undefined` for pages that aren't counted. */
export const pageViewEvent = (
  pathname: string
): Exclude<DotsAnalyticsEvent, { event: 'studio-export' }> | undefined => {
  const path = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname

  if (path === '/studio') return { event: 'studio-view' }

  const prefix = `${dotsComponentsPath}/`

  if (!path.startsWith(prefix)) return undefined

  const slug = path.slice(prefix.length)

  return componentSlugs.has(slug) ? { event: 'component-view', component: slug } : undefined
}
