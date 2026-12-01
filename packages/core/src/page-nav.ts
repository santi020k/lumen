import { resolveLumenMessageOverrides } from './message-template.js'
import { resolveLumenPaginationHref } from './pagination.js'

/** One side of a PageNav: the destination and the title of the page it leads to. */
export interface LumenPageNavLink {
  href: string
  title: string
}

/** Localizable PageNav copy. `label` names the navigation landmark. */
export interface LumenPageNavLabels {
  label?: string
  next?: string
  previous?: string
}

export const lumenPageNavDefaults = {
  label: 'Previous and next pages',
  next: 'Next',
  previous: 'Previous'
} as const

export type LumenPageNavResolvedLabels = { [Key in keyof typeof lumenPageNavDefaults]: string }

/**
 * Validates one side of a PageNav. The title must be nonempty text and the destination must pass
 * the Pagination URL rules (relative references and credential-free http(s) URLs); otherwise the
 * side is omitted rather than rendered as a broken or unsafe link.
 */
export const resolveLumenPageNavLink = (value: unknown): LumenPageNavLink | undefined => {
  if (typeof value !== 'object' || value === null) return undefined

  const title: unknown = Reflect.get(value, 'title')
  const href = resolveLumenPaginationHref(Reflect.get(value, 'href'))

  if (typeof title !== 'string' || !title.trim() || href === undefined) return undefined

  return { href, title: title.trim() }
}

/** Keeps nonempty label overrides; anything else falls back to the English defaults. */
export const resolveLumenPageNavLabels = (labels: unknown): LumenPageNavResolvedLabels => (
  resolveLumenMessageOverrides<LumenPageNavResolvedLabels>(lumenPageNavDefaults, labels)
)
