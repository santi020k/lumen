'use client'

import {
  createLumenSiteHeaderController,
  isLumenSiteHeaderScrolled,
  type LumenSiteHeaderCollapse,
  type LumenSiteHeaderScrollHideState,
  resolveLumenOptionalText,
  resolveLumenSiteHeaderCollapse,
  resolveLumenSiteHeaderScrollHide
} from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import {
  type ComponentPropsWithRef,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore
} from 'react'

import { composeRefs } from './primitive-surface.js'

export interface SiteHeaderProps extends ComponentPropsWithRef<'header'> {
  /** Theme toggle, repository link, or call to action. Collapses with the navigation. */
  actions?: ReactNode
  /** Logo lockup, usually a link to the home page. */
  brand?: ReactNode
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

const subscribeNothing = (): (() => void) => () => undefined

const subscribeScroll = (onChange: () => void): (() => void) => {
  window.addEventListener('scroll', onChange, { passive: true })

  return () => {
    window.removeEventListener('scroll', onChange)
  }
}

const readScrolled = (): boolean => isLumenSiteHeaderScrolled(window.scrollY)

/** Panel-mode hide on scroll, mirroring the core controller that the sheet mode uses. */
const useScrollHidden = (enabled: boolean, rootRef: RefObject<HTMLElement | null>): boolean => {
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    const root = rootRef.current

    if (!enabled || !root) return

    let state: LumenSiteHeaderScrollHideState = { anchor: window.scrollY, hidden: false }

    const update = (): void => {
      state = resolveLumenSiteHeaderScrollHide(state, {
        headerHeight: root.offsetHeight,
        pinned: root.dataset.state === 'open' || root.matches(':focus-within'),
        scrollY: window.scrollY
      })

      setHidden(state.hidden)
    }

    window.addEventListener('scroll', update, { passive: true })
    root.addEventListener('focusin', update)

    return () => {
      window.removeEventListener('scroll', update)
      root.removeEventListener('focusin', update)
      setHidden(false)
    }
  }, [enabled, rootRef])

  return enabled && hidden
}

type SetOpen = (open: boolean) => void

const hasSlotContent = (node: ReactNode): boolean => node !== undefined && node !== null && node !== false

interface SiteHeaderRootState {
  enhanced: boolean
  open: boolean
  scrolled: boolean
  sticky: boolean
}

/** Root data hooks shared with the Astro and Elements markup. */
const siteHeaderRootData = ({ enhanced, open, scrolled, sticky }: SiteHeaderRootState) => {
  let state: 'closed' | 'open' | undefined

  if (enhanced) state = open ? 'open' : 'closed'

  return {
    'data-collapsible': enhanced ? 'true' : undefined,
    'data-scrolled': scrolled ? '' : undefined,
    'data-state': state,
    'data-sticky': sticky ? 'true' : 'false'
  }
}

/** Escape closes the menu and restores focus; following a menu link closes it. */
const useSiteHeaderDismissal = (
  innerRef: RefObject<HTMLDivElement | null>,
  toggleRef: RefObject<HTMLButtonElement | null>,
  setOpen: SetOpen
): void => {
  useEffect(() => {
    const inner = innerRef.current

    if (!inner) return

    // Escape anywhere inside the header closes the menu and returns focus to its toggle.
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented || event.isComposing || event.key !== 'Escape') return

      const toggle = toggleRef.current

      if (toggle?.getAttribute('aria-expanded') !== 'true') return

      event.preventDefault()

      setOpen(false)

      toggle.focus({ preventScroll: true })
    }

    // Following a link inside the menu should leave the page with the menu closed.
    const handleClick = (event: MouseEvent): void => {
      if (!(event.target instanceof Element)) return

      const link = event.target.closest('a[href]')

      if (link?.closest('[data-slot="site-header-panel"]')) setOpen(false)
    }

    inner.addEventListener('keydown', handleKeyDown)

    inner.addEventListener('click', handleClick)

    return () => {
      inner.removeEventListener('keydown', handleKeyDown)

      inner.removeEventListener('click', handleClick)
    }
  }, [innerRef, setOpen, toggleRef])
}

/** Closes the menu once CSS hides the toggle because the header is wide enough. */
const useCloseWhenWide = (
  open: boolean,
  innerRef: RefObject<HTMLDivElement | null>,
  toggleRef: RefObject<HTMLButtonElement | null>,
  setOpen: SetOpen
): void => {
  useEffect(() => {
    if (!open) return

    const toggle = toggleRef.current

    // CSS hides the toggle once the header is wide enough to show the full navigation.
    const closeWhenWide = (): void => {
      if (toggle && window.getComputedStyle(toggle).display === 'none') setOpen(false)
    }

    window.addEventListener('resize', closeWhenWide, { passive: true })

    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(closeWhenWide)
    const inner = innerRef.current

    if (inner) observer?.observe(inner)

    return () => {
      window.removeEventListener('resize', closeWhenWide)

      observer?.disconnect()
    }
  }, [innerRef, open, setOpen, toggleRef])
}

type SiteHeaderModeProps = Omit<SiteHeaderProps, 'closeLabel' | 'collapse'>

/**
 * The default `panel` header. The server render keeps the navigation visible; after hydration it
 * collapses behind a menu toggle on narrow widths.
 */
const PanelSiteHeader = ({
  actions,
  brand,
  children,
  className,
  hideOnScroll = false,
  id,
  menuLabel = 'Menu',
  navLabel = 'Main',
  ref,
  sticky = true,
  ...props
}: SiteHeaderModeProps) => {
  const generatedId = useId()
  const panelId = `${id ?? `ui-site-header-${generatedId.replaceAll(':', '')}`}-panel`
  const toggleRef = useRef<HTMLButtonElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const rootRef = useRef<HTMLElement | null>(null)
  const setRootRef = useMemo(() => composeRefs(rootRef, ref), [ref])
  const scrollHidden = useScrollHidden(hideOnScroll && sticky, rootRef)
  const [open, setOpen] = useState(false)
  // False for the server render and hydration, so the markup matches the no-script contract.
  const enhanced = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false
  )
  const scrolled = useSyncExternalStore(subscribeScroll, readScrolled, () => false)

  useSiteHeaderDismissal(innerRef, toggleRef, setOpen)

  useCloseWhenWide(open, innerRef, toggleRef, setOpen)

  return (
    <header
      className={composeClassName('ui-site-header', sticky && 'ui-site-header--sticky', className)}
      data-slot="site-header"
      {...siteHeaderRootData({ enhanced, open, scrolled, sticky })}
      data-hide-on-scroll={hideOnScroll && sticky ? '' : undefined}
      data-scroll-hidden={scrollHidden ? '' : undefined}
      data-ui-owner="react"
      data-ui-site-header
      id={id}
      ref={setRootRef}
      {...props}
    >
      <div className="ui-site-header__inner" data-slot="site-header-inner" ref={innerRef}>
        {hasSlotContent(brand) ? (
          <div className="ui-site-header__brand" data-slot="site-header-brand">
            {brand}
          </div>
        ) : null}
        <button
          aria-controls={panelId}
          aria-expanded={open}
          className="ui-site-header__toggle"
          data-slot="site-header-toggle"
          data-ui-site-header-toggle
          hidden={!enhanced}
          onClick={() => {
            setOpen(current => !current)
          }}
          ref={toggleRef}
          type="button"
        >
          <span aria-hidden="true" className="ui-site-header__toggle-icon" />
          <span className="ui-site-header__toggle-label">{resolveLumenOptionalText(menuLabel) ?? 'Menu'}</span>
        </button>
        <div className="ui-site-header__panel" data-slot="site-header-panel" id={panelId}>
          <nav
            aria-label={resolveLumenOptionalText(navLabel) ?? 'Main'}
            className="ui-site-header__nav"
            data-slot="site-header-nav"
          >
            {children}
          </nav>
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

/**
 * A `collapse="sheet"` header. Its markup is the no-script contract: the toggle and the close button
 * open and hide the native popover panel before hydration. While mounted, the shared core controller
 * owns `aria-expanded`, `data-state`, and `data-scrolled`, so a header that stops collapsing into a
 * sheet remounts and leaves no listeners behind.
 */
const SheetSiteHeader = ({
  actions,
  brand,
  children,
  className,
  closeLabel,
  hideOnScroll = false,
  id,
  menuLabel = 'Menu',
  navLabel = 'Main',
  ref,
  sticky = true,
  ...props
}: SiteHeaderModeProps & { closeLabel: string }) => {
  const generatedId = useId()
  const panelId = `${id ?? `ui-site-header-${generatedId.replaceAll(':', '')}`}-panel`
  const rootRef = useRef<HTMLElement | null>(null)

  const setRootRef = useMemo(() => composeRefs(rootRef, ref), [ref])

  useEffect(() => {
    const root = rootRef.current

    if (!root) return

    const controller = createLumenSiteHeaderController(root)

    return controller.destroy
  }, [])

  return (
    <header
      className={composeClassName(
        'ui-site-header',
        sticky && 'ui-site-header--sticky',
        'ui-site-header--sheet',
        className
      )}
      data-collapse="sheet"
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
          className="ui-site-header__toggle"
          data-slot="site-header-toggle"
          data-ui-site-header-toggle
          popoverTarget={panelId}
          type="button"
        >
          <span aria-hidden="true" className="ui-site-header__toggle-icon" />
          <span className="ui-site-header__toggle-label">{resolveLumenOptionalText(menuLabel) ?? 'Menu'}</span>
        </button>
        <div className="ui-site-header__panel" data-slot="site-header-panel" id={panelId} popover="auto">
          <button
            className="ui-site-header__close"
            data-slot="site-header-close"
            popoverTarget={panelId}
            popoverTargetAction="hide"
            type="button"
          >
            <span aria-hidden="true" className="ui-site-header__toggle-icon" />
            <span className="ui-site-header__toggle-label">{resolveLumenOptionalText(closeLabel) ?? 'Close menu'}</span>
          </button>
          <nav
            aria-label={resolveLumenOptionalText(navLabel) ?? 'Main'}
            className="ui-site-header__nav"
            data-slot="site-header-nav"
          >
            {children}
          </nav>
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

/**
 * Public website header. Children are the primary navigation links. With the default
 * `collapse="panel"`, the server render keeps the navigation visible and after hydration it
 * collapses behind a menu toggle on narrow widths. With `collapse="sheet"`, the toggle opens the
 * navigation and actions as an off-canvas native popover below 40rem, before hydration too.
 */
export const SiteHeader = ({ closeLabel = 'Close menu', collapse, ...props }: SiteHeaderProps) =>
  resolveLumenSiteHeaderCollapse(collapse) === 'sheet' ? (
    <SheetSiteHeader {...props} closeLabel={closeLabel} />
  ) : (
    <PanelSiteHeader {...props} />
  )
