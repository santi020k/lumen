import { resolveLumenPaginationHref } from './pagination.js'

export interface LumenSidebarItemState {
  current?: boolean | null | undefined
  disabled?: boolean | null | undefined
  href?: string | null | undefined
}

export interface LumenSidebarItemLinkAttributes {
  'aria-current': 'page' | undefined
  'aria-disabled': 'true' | undefined
  href: string | undefined
  role: 'link' | undefined
}

/**
 * Resolves the link attributes for a SidebarItem. A disabled item drops its href so it
 * cannot navigate or take focus, and keeps the link role with `aria-disabled` so
 * assistive technology still announces it as an unavailable link. A current item is
 * marked with `aria-current="page"`.
 */
export const resolveLumenSidebarItemLink = ({
  current,
  disabled,
  href
}: LumenSidebarItemState): LumenSidebarItemLinkAttributes => {
  const isDisabled = disabled === true
  // Same destination policy as PageNav and Pagination: executable schemes and credentials are dropped.
  const resolvedHref = resolveLumenPaginationHref(href)

  return {
    'aria-current': current === true ? 'page' : undefined,
    'aria-disabled': isDisabled ? 'true' : undefined,
    href: isDisabled ? undefined : resolvedHref,
    role: isDisabled ? 'link' : undefined
  }
}

/** Normalizes a SidebarItem badge or count. Blank strings render nothing; zero is kept. */
export const resolveLumenSidebarItemBadge = (value: unknown): string => {
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : ''

  return typeof value === 'string' ? value.trim() : ''
}
