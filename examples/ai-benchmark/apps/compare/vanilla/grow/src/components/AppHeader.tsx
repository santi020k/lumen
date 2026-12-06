import { useEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { routeHref } from '../hooks/useHashRoute'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useModalBehavior } from '../hooks/useModalBehavior'
import type { ResolvedTheme, Route } from '../types'
import { Icon, type IconName } from './Icon'
import './AppHeader.css'

const NAV_ITEMS: ReadonlyArray<{ route: Route; label: string; icon: IconName }> = [
  { route: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { route: 'projects', label: 'Projects', icon: 'folder' },
  { route: 'team', label: 'Team', icon: 'users' },
  { route: 'settings', label: 'Settings', icon: 'settings' }
]

const DRAWER_ID = 'navigation-drawer'

interface NavListProps {
  current: Route
  onNavigate?: () => void
}

function NavList({ current, onNavigate }: NavListProps) {
  return (
    <ul className="nav-list">
      {NAV_ITEMS.map((item) => (
        <li key={item.route}>
          <a
            className="nav-link"
            href={routeHref(item.route)}
            aria-current={current === item.route ? 'page' : undefined}
            onClick={onNavigate}
          >
            <Icon name={item.icon} />
            {item.label}
          </a>
        </li>
      ))}
    </ul>
  )
}

interface NavDrawerProps {
  current: Route
  onClose: () => void
  returnFocusRef: RefObject<HTMLElement | null>
}

function NavDrawer({ current, onClose, returnFocusRef }: NavDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  useModalBehavior({ containerRef: panelRef, onClose, returnFocusRef })

  return createPortal(
    <div className="drawer-layer">
      <div className="drawer-backdrop" aria-hidden="true" onClick={onClose} />
      <div
        ref={panelRef}
        id={DRAWER_ID}
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation"
        tabIndex={-1}
      >
        <div className="drawer__header">
          <span className="brand" aria-hidden="true">
            <span className="brand__mark">
              <Icon name="logo" size={18} />
            </span>
            Fieldnote
          </span>
          <button type="button" className="icon-button" aria-label="Close navigation" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        <nav aria-label="Primary">
          <NavList current={current} onNavigate={onClose} />
        </nav>
      </div>
    </div>,
    document.body
  )
}

interface AppHeaderProps {
  route: Route
  theme: ResolvedTheme
  onToggleTheme: () => void
}

export function AppHeader({ route, theme, onToggleTheme }: AppHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const isNarrow = useMediaQuery('(max-width: 767.98px)')

  useEffect(() => {
    if (!isNarrow) setDrawerOpen(false)
  }, [isNarrow])

  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  return (
    <header className="app-header">
      <div className="app-header__inner">
        <button
          ref={menuButtonRef}
          type="button"
          className="icon-button menu-button"
          aria-label="Open navigation menu"
          aria-haspopup="dialog"
          aria-expanded={drawerOpen}
          aria-controls={drawerOpen ? DRAWER_ID : undefined}
          onClick={() => setDrawerOpen(true)}
        >
          <Icon name="menu" size={20} />
        </button>

        <a className="brand" href={routeHref('dashboard')} aria-label="Fieldnote, go to dashboard">
          <span className="brand__mark">
            <Icon name="logo" size={18} />
          </span>
          <span aria-hidden="true">Fieldnote</span>
        </a>

        <nav className="primary-nav" aria-label="Primary">
          <NavList current={route} />
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="icon-button icon-button--bordered"
            aria-label={`Switch to ${nextTheme} theme`}
            title={`Switch to ${nextTheme} theme`}
            onClick={onToggleTheme}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
        </div>
      </div>

      {drawerOpen && isNarrow ? (
        <NavDrawer current={route} onClose={() => setDrawerOpen(false)} returnFocusRef={menuButtonRef} />
      ) : null}
    </header>
  )
}
