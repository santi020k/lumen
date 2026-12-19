import { resolveLumenPaginationHref } from './pagination.js'

/** One link in a SiteFooterGroup. */
export interface LumenSiteFooterLink {
  href: string
  label: string
}

/**
 * Validates SiteFooterGroup links. Each label must be nonempty text and each destination must pass
 * the Pagination URL rules (relative references and credential-free http(s) URLs); other entries
 * are dropped rather than rendered as broken or unsafe links.
 */
export const resolveLumenSiteFooterLinks = (links: unknown): LumenSiteFooterLink[] => {
  if (!Array.isArray(links)) return []

  const resolved: LumenSiteFooterLink[] = []

  for (const link of links) {
    if (typeof link !== 'object' || link === null) continue

    const label: unknown = Reflect.get(link, 'label')
    const href = resolveLumenPaginationHref(Reflect.get(link, 'href'))

    if (typeof label === 'string' && label.trim() && href !== undefined) resolved.push({ href, label: label.trim() })
  }

  return resolved
}
