/** A rendered pagination entry: a page target or a collapsed run of hidden pages. */
export type LumenPaginationItem =
  { type: 'page', page: number, current: boolean } |
  { type: 'ellipsis', key: 'ellipsis-start' | 'ellipsis-end' }

export interface LumenPaginationOptions {
  /** Pages pinned at each end of the range. Defaults to 1; clamped to 0–100. */
  boundaries?: number
  /** One-based current page. Clamped into `1..total`; non-finite values become 1. */
  current: number
  /** Pages shown on each side of the current page. Defaults to 1; clamped to 0–100. */
  siblings?: number
  /** Total page count. Non-integers are truncated; values below 1 yield no items. */
  total: number
}

const maxWindowRadius = 100

const normalizeCount = (value: unknown, fallback: number): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback

  return Math.min(maxWindowRadius, Math.max(0, Math.trunc(value)))
}

/** Normalize a page total. Returns 0 when the input cannot describe any page. */
export const normalizeLumenPaginationTotal = (value: unknown): number => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 1) return 0

  return Math.min(Number.MAX_SAFE_INTEGER, Math.trunc(value))
}

/** Clamp a page number into `1..total`. Non-finite input becomes the first page. */
export const normalizeLumenPaginationPage = (value: unknown, total: number): number => {
  if (total < 1) return 1

  if (typeof value !== 'number' || !Number.isFinite(value)) return 1

  return Math.min(total, Math.max(1, Math.trunc(value)))
}

type PageRange = [start: number, end: number]

const mergeRanges = (candidates: PageRange[]): PageRange[] => {
  const ranges: PageRange[] = []
  const sorted = candidates.filter(([start, end]) => start <= end).sort((left, right) => left[0] - right[0])

  for (const [start, end] of sorted) {
    const previous = ranges.at(-1)

    // A gap of exactly one page is cheaper to show than to hide behind an ellipsis.
    if (previous && start <= previous[1] + 2) previous[1] = Math.max(previous[1], end)
    else ranges.push([start, end])
  }

  return ranges
}

/**
 * Return the pagination entries to render: boundary pages at each end, a window around the
 * current page, and an ellipsis for every hidden run longer than one page between them. With
 * `boundaries: 0` there are no edge pages and no edge ellipses: only the window is returned.
 *
 * Work is proportional to the visible window rather than the total, so very large totals are safe.
 */
export const getLumenPaginationItems = ({
  boundaries = 1,
  current,
  siblings = 1,
  total
}: LumenPaginationOptions): LumenPaginationItem[] => {
  const pageCount = normalizeLumenPaginationTotal(total)

  if (pageCount === 0) return []

  const page = normalizeLumenPaginationPage(current, pageCount)
  const edge = normalizeCount(boundaries, 1)
  const radius = normalizeCount(siblings, 1)

  const ranges = mergeRanges([
    [1, Math.min(edge, pageCount)],
    [Math.max(1, page - radius), Math.min(pageCount, page + radius)],
    [Math.max(1, pageCount - edge + 1), pageCount]
  ])

  const items: LumenPaginationItem[] = []

  for (const [index, [start, end]] of ranges.entries()) {
    if (index > 0) items.push({ key: start > page ? 'ellipsis-end' : 'ellipsis-start', type: 'ellipsis' })

    for (let value = start; value <= end; value++) items.push({ current: value === page, page: value, type: 'page' })
  }

  return items
}

const hasUnsafeHrefCharacter = (value: string): boolean => {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index)

    if (code <= 32 || code === 127 || code === 92) return true
  }

  return false
}

/** Index of the first `:` that appears before any `/`, `?`, or `#`, or -1 for a scheme-less reference. */
const schemeSeparatorIndex = (value: string): number => {
  for (let index = 0; index < value.length; index++) {
    const character = value[index]

    if (character === ':') return index

    if (character === '/' || character === '?' || character === '#') return -1
  }

  return -1
}

/**
 * Accept pagination destinations: scheme-less relative references (`?page=2`, `2/`, `/blog/2/`)
 * and credential-free http(s) URLs. Protocol-relative and executable schemes are rejected.
 */
const webHref = (value: string): string | undefined => {
  try {
    const url = new URL(value)

    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) return url.href
  } catch {
    return undefined
  }

  return undefined
}

const isPlausibleHref = (value: unknown): value is string => (
  typeof value === 'string' && value.length > 0 && value.length <= 2048 &&
  !hasUnsafeHrefCharacter(value) && !value.startsWith('//')
)

export const resolveLumenPaginationHref = (value: unknown): string | undefined => {
  if (!isPlausibleHref(value)) return undefined

  return schemeSeparatorIndex(value) === -1 ? value : webHref(value)
}

export const lumenPaginationPagePlaceholder = '{page}'

const fillPagePlaceholder = (template: string, page: number): string => (
  template.split(lumenPaginationPagePlaceholder).join(encodeURIComponent(String(page)))
)

/** Expand an `href-template` containing `{page}` and validate the result. */
export const resolveLumenPaginationTemplateHref = (template: unknown, page: number): string | undefined => {
  if (typeof template !== 'string' || !template.includes(lumenPaginationPagePlaceholder)) return undefined

  return resolveLumenPaginationHref(fillPagePlaceholder(template, page))
}

export interface LumenPaginationLabels {
  /** Visible text for the next-page control. */
  next?: string
  /** Accessible name for the navigation landmark. */
  navigation?: string
  /** Accessible name for a page link; a string may contain `{page}`. */
  page?: string | ((page: number) => string)
  /** Visible text for the previous-page control. */
  previous?: string
}

export interface ResolvedLumenPaginationLabels {
  next: string
  navigation: string
  page: (page: number) => string
  previous: string
}

const nonEmpty = (value: string | undefined, fallback: string): string => (
  value !== undefined && value.trim().length > 0 ? value : fallback
)

export const resolveLumenPaginationLabels = (labels: LumenPaginationLabels = {}): ResolvedLumenPaginationLabels => {
  const { page } = labels
  let pageLabel: (value: number) => string

  if (typeof page === 'function') pageLabel = page
  else {
    const template = nonEmpty(page, 'Page {page}')

    pageLabel = value => template.split(lumenPaginationPagePlaceholder).join(String(value))
  }

  return {
    navigation: nonEmpty(labels.navigation, 'Pagination'),
    next: nonEmpty(labels.next, 'Next'),
    page: pageLabel,
    previous: nonEmpty(labels.previous, 'Previous')
  }
}

export type LumenPaginationModelItem =
  { type: 'page', current: boolean, href: string | undefined, label: string, page: number } |
  { type: 'ellipsis', key: 'ellipsis-start' | 'ellipsis-end' }

export interface LumenPaginationStep {
  /** Validated destination; undefined means the control renders disabled. */
  href: string | undefined
  label: string
  page: number | undefined
  rel: 'prev' | 'next'
}

export interface LumenPaginationModel {
  current: number
  items: LumenPaginationModelItem[]
  label: string
  next: LumenPaginationStep
  previous: LumenPaginationStep
  total: number
}

export interface LumenPaginationModelOptions extends LumenPaginationOptions {
  /** Build a page destination. Results are validated with `resolveLumenPaginationHref`. */
  href: (page: number) => unknown
  labels?: LumenPaginationLabels
}

const safeHref = (href: (page: number) => unknown, page: number): string | undefined => {
  try {
    return resolveLumenPaginationHref(href(page))
  } catch {
    return undefined
  }
}

/** A throwing consumer label function must not break rendering; fall back to the English label. */
const safePageLabel = (label: (page: number) => string, page: number): string => {
  try {
    const value = label(page)

    return value.trim() ? value : `Page ${page}`
  } catch {
    return `Page ${page}`
  }
}

/** Build the framework-neutral render model shared by Astro, React, and Elements adapters. */
export const createLumenPaginationModel = ({
  href,
  labels,
  ...options
}: LumenPaginationModelOptions): LumenPaginationModel => {
  const resolved = resolveLumenPaginationLabels(labels)
  const total = normalizeLumenPaginationTotal(options.total)
  const current = normalizeLumenPaginationPage(options.current, total)
  const previousPage = current > 1 ? current - 1 : undefined
  const nextPage = current < total ? current + 1 : undefined

  const items = getLumenPaginationItems(options).map((item): LumenPaginationModelItem => (
    item.type === 'page' ?
      { ...item, href: safeHref(href, item.page), label: safePageLabel(resolved.page, item.page) } :
      item
  ))

  return {
    current,
    items,
    label: resolved.navigation,
    next: {
      href: nextPage === undefined ? undefined : safeHref(href, nextPage),
      label: resolved.next,
      page: nextPage,
      rel: 'next'
    },
    previous: {
      href: previousPage === undefined ? undefined : safeHref(href, previousPage),
      label: resolved.previous,
      page: previousPage,
      rel: 'prev'
    },
    total
  }
}
