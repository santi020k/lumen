import { resolveLumenPaginationHref } from './pagination.js'

export const lumenErrorStateKinds = ['error', 'offline', 'not-found'] as const

export type LumenErrorStateKind = (typeof lumenErrorStateKinds)[number]

export const lumenErrorStateLayouts = ['compact', 'default', 'page'] as const

export type LumenErrorStateLayout = (typeof lumenErrorStateLayouts)[number]

export const lumenErrorStateAnnouncements = ['assertive', 'off', 'polite'] as const

export type LumenErrorStateAnnouncement = (typeof lumenErrorStateAnnouncements)[number]

export interface LumenErrorStateContent {
  description?: string
  kind?: LumenErrorStateKind
  reference?: string
  title: string
}

/**
 * English copy for `kind="not-found"`. The `title`, `description` and `homeLabel` props override
 * each string, so a localized page passes its own.
 */
export const lumenErrorStateNotFoundDefaults = {
  description: 'This page does not exist or has moved.',
  title: 'Page not found'
} as const

/** Text of the home link that `homeHref` adds, in every kind. */
export const lumenErrorStateHomeLabel = 'Go to the home page'

/** The catalog icon a not-found ErrorState draws in place of an illustration. */
export const lumenErrorStateNotFoundIcon = 'file-question-mark'

/** Unknown kinds render as the generic `error` kind. */
export const resolveLumenErrorStateKind = (value: unknown): LumenErrorStateKind =>
  lumenErrorStateKinds.find(kind => kind === value) ?? 'error'

export interface LumenErrorStateCopyOptions {
  description?: string | undefined
  homeHref?: string | undefined
  homeLabel?: string | undefined
  kind?: LumenErrorStateKind | undefined
  title?: string | undefined
}

export interface LumenErrorStateCopy {
  /** The description to render, or `undefined` for none. */
  description: string | undefined
  /** The home link, present only when `homeHref` is a safe destination. */
  home: { href: string; label: string } | undefined
  kind: LumenErrorStateKind
  title: string
}

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim().length > 0 ? value : undefined

/**
 * Resolves the visible copy of an ErrorState. A not-found state fills a missing or blank title and
 * a missing description with {@link lumenErrorStateNotFoundDefaults}; pass `description=""` to show
 * none. Other kinds keep the title and description as given; adapters render a description only
 * when it is nonempty. `homeHref` adds a home link in every kind when it is a relative reference or
 * a credential-free http(s) URL; unsafe values add nothing.
 */
export const resolveLumenErrorStateCopy = ({
  description,
  homeHref,
  homeLabel,
  kind,
  title
}: LumenErrorStateCopyOptions = {}): LumenErrorStateCopy => {
  const resolvedKind = resolveLumenErrorStateKind(kind)
  const notFound = resolvedKind === 'not-found'
  const href = resolveLumenPaginationHref(homeHref)

  let resolvedDescription = description

  if (notFound) {
    resolvedDescription = description === undefined ? lumenErrorStateNotFoundDefaults.description : text(description)
  }

  return {
    description: resolvedDescription,
    home: href === undefined ? undefined : { href, label: text(homeLabel) ?? lumenErrorStateHomeLabel },
    kind: resolvedKind,
    title: notFound ? (text(title) ?? lumenErrorStateNotFoundDefaults.title) : (title ?? '')
  }
}
