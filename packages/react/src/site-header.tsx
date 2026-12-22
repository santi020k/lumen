'use client'

import {
  createLumenSiteHeaderController,
  type LumenSiteHeaderCollapse,
  type LumenSiteHeaderItem,
  resolveLumenOptionalText,
  resolveLumenSiteHeaderCollapse,
  resolveLumenSiteHeaderItems
} from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithRef, type ReactNode, useEffect, useId, useMemo, useRef } from 'react'

import { composeRefs } from './primitive-surface.js'

export interface SiteHeaderProps extends ComponentPropsWithRef<'header'> {
  /** Theme toggle, repository link, or call to action. Collapses with the navigation. */
  actions?: ReactNode
  /** Logo lockup, usually a link to the home page. */
  brand?: ReactNode
  /** Alternate links for the collapsed navigation. */
  collapsed?: ReactNode
  currentPath?: string | undefined
  items?: readonly LumenSiteHeaderItem[] | undefined
  /** Accessible name of the close button inside the open sheet. Used with `collapse="sheet"`. */
  closeLabel?: string
  /**
   * How the navigation and actions collapse below 40rem: `panel` (default) opens them inline below
   * the brand; `sheet` opens them in an off-canvas native popover from the inline-end edge.
   */
  collapse?: LumenSiteHeaderCollapse
  /** Accessible name of the collapsed-menu toggle. */
  menuLabel?: string
  /** Accessible name of the primary navigation landmark. */
  navLabel?: string
  /** Keep the header pinned to the top of the viewport while the page scrolls. */
  sticky?: boolean
  /**
   * Slide a sticky header out of view while the page scrolls down and back on any scroll up. It
   * stays in view while it holds focus or its menu is open.
   */
  hideOnScroll?: boolean
}

const navigationLink = (link: { current: boolean; href: string; label: string }) => (
  <a aria-current={link.current ? 'page' : undefined} href={link.href} key={link.href}>
    {link.label}
  </a>
)

const hasSlotContent = (node: ReactNode): boolean => node !== undefined && node !== null && node !== false

/** The same native popover and progressively enhanced panel as Astro and Elements. */
export const SiteHeader = ({
  actions,
  brand,
  children,
  className,
  closeLabel = 'Close menu',
  collapse,
  collapsed,
  currentPath,
  hideOnScroll = false,
  id,
  items,
  menuLabel = 'Menu',
  navLabel = 'Main',
  ref,
  sticky = true,
  ...props
}: SiteHeaderProps) => {
  const sheet = resolveLumenSiteHeaderCollapse(collapse) === 'sheet'
  const navigation = resolveLumenSiteHeaderItems(items, currentPath)
  const hasCollapsed = hasSlotContent(collapsed)
  const generatedId = useId()
  const panelId = `${id ?? `ui-site-header-${generatedId.replaceAll(':', '')}`}-panel`
  const rootRef = useRef<HTMLElement | null>(null)

  const setRootRef = useMemo(() => composeRefs(rootRef, ref), [ref])

  useEffect(() => {
    const root = rootRef.current

    if (!root || sheet !== (root.dataset.collapse === 'sheet')) return

    const controller = createLumenSiteHeaderController(root)

    return controller.destroy
  }, [sheet])

  return (
    <header
      key={sheet ? 'sheet' : 'panel'}
      className={composeClassName(
        'ui-site-header',
        sticky && 'ui-site-header--sticky',
        sheet && 'ui-site-header--sheet',
        className
      )}
      data-collapse={sheet ? 'sheet' : undefined}
      data-hide-on-scroll={hideOnScroll && sticky ? '' : undefined}
      data-slot="site-header"
      data-sticky={sticky ? 'true' : 'false'}
      data-ui-owner="react"
      data-ui-site-header
      id={id}
      ref={setRootRef}
      {...props}
    >
      <div className="ui-site-header__inner" data-slot="site-header-inner">
        {hasSlotContent(brand) ? (
          <div className="ui-site-header__brand" data-slot="site-header-brand">
            {brand}
          </div>
        ) : null}
        <button
          aria-controls={panelId}
          aria-expanded={sheet ? undefined : false}
          className="ui-site-header__toggle"
          data-slot="site-header-toggle"
          data-ui-site-header-toggle
          hidden={!sheet}
          popoverTarget={sheet ? panelId : undefined}
          type="button"
        >
          <span aria-hidden="true" className="ui-site-header__toggle-icon" />
          <span className="ui-site-header__toggle-label">{resolveLumenOptionalText(menuLabel) ?? 'Menu'}</span>
        </button>
        <div
          className="ui-site-header__panel"
          data-slot="site-header-panel"
          id={panelId}
          popover={sheet ? 'auto' : undefined}
        >
          {sheet && (
            <button
              className="ui-site-header__close"
              data-slot="site-header-close"
              popoverTarget={panelId}
              popoverTargetAction="hide"
              type="button"
            >
              <span aria-hidden="true" className="ui-site-header__toggle-icon" />
              <span className="ui-site-header__toggle-label">
                {resolveLumenOptionalText(closeLabel) ?? 'Close menu'}
              </span>
            </button>
          )}
          <nav
            aria-label={resolveLumenOptionalText(navLabel) ?? 'Main'}
            className="ui-site-header__nav"
            data-slot="site-header-nav"
            data-has-collapsed={hasCollapsed ? '' : undefined}
          >
            {navigation.map(item =>
              'children' in item ? (
                <details key={item.label} className="ui-site-header__submenu" data-slot="site-header-submenu">
                  <summary>{item.label}</summary>
                  <div>{item.children.map(navigationLink)}</div>
                </details>
              ) : (
                navigationLink(item)
              )
            )}
            {children}
          </nav>
          {hasCollapsed && (
            <nav
              className="ui-site-header__collapsed"
              data-slot="site-header-collapsed"
              aria-label={resolveLumenOptionalText(navLabel) ?? 'Main'}
            >
              {collapsed}
            </nav>
          )}
          {hasSlotContent(actions) ? (
            <div className="ui-site-header__actions" data-slot="site-header-actions">
              {actions}
            </div>
          ) : null}
        </div>
      </div>
    </header>
  )
}
