import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { hrefFor } from '../hooks/useHashRoute'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { useMediaQuery } from '../hooks/useMediaQuery'
import type { ResolvedTheme, Route } from '../types'
import { CloseIcon, DashboardIcon, FolderIcon, LogoMark, MenuIcon, MoonIcon, SlidersIcon, SunIcon } from './icons'

interface NavItem {
  route: Route
  label: string
  icon: ReactNode
}

export const NAV_ITEMS: NavItem[] = [
  { route: 'dashboard', label: 'Dashboard', icon: <DashboardIcon width={18} height={18} /> },
  { route: 'projects', label: 'Projects', icon: <FolderIcon width={18} height={18} /> },
  { route: 'settings', label: 'Settings', icon: <SlidersIcon width={18} height={18} /> }
]

interface NavLinksProps {
  route: Route
  variant: 'bar' | 'drawer'
  onSelect?: () => void
}

function NavLinks({ route, variant, onSelect }: NavLinksProps) {
  return (
    <ul className={`nav-list nav-list--${variant}`}>
      {NAV_ITEMS.map((item) => (
        <li key={item.route}>
          <a
            className="nav-link"
            href={hrefFor(item.route)}
            aria-current={route === item.route ? 'page' : undefined}
            onClick={onSelect}
          >
            {item.icon}
            <span>{item.label}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

interface AppHeaderProps {
  route: Route
  theme: ResolvedTheme
  onToggleTheme: () => void
}

export function AppHeader({ route, theme, onToggleTheme }: AppHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const isDesktop = useMediaQuery('(min-width: 768px)')
  const drawerId = useId()

  useEffect(() => {
    if (isDesktop) setDrawerOpen(false)
  }, [isDesktop])

  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  return (
    <header className="app-header">
      <div className="app-header-inner">
        <button
          type="button"
          className="icon-button menu-button"
          aria-label="Open navigation menu"
          aria-expanded={drawerOpen}
          aria-controls={drawerOpen ? drawerId : undefined}
          aria-haspopup="dialog"
          onClick={() => setDrawerOpen(true)}
        >
          <MenuIcon />
        </button>
        <a className="brand" href={hrefFor('dashboard')}>
          <LogoMark />
          <span className="brand-name">Fieldnote</span>
        </a>
        <nav className="primary-nav" aria-label="Primary">
          <NavLinks route={route} variant="bar" />
        </nav>
        <div className="header-actions">
          <button
            type="button"
            className="icon-button theme-toggle"
            aria-label={`Switch to ${nextTheme} theme`}
            title={`Switch to ${nextTheme} theme`}
            onClick={onToggleTheme}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </div>
      {drawerOpen ? (
        <NavDrawer id={drawerId} route={route} onClose={() => setDrawerOpen(false)} />
      ) : null}
    </header>
  )
}

interface NavDrawerProps {
  id: string
  route: Route
  onClose: () => void
}

function NavDrawer({ id, route, onClose }: NavDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useFocusTrap(panelRef, true, { onEscape: onClose, inertRoot: true })

  return createPortal(
    <div className="overlay overlay--drawer">
      <div className="overlay-backdrop" aria-hidden="true" onMouseDown={onClose} />
      <div
        ref={panelRef}
        id={id}
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="drawer-header">
          <span className="brand">
            <LogoMark />
            <span id={titleId} className="brand-name">
              Fieldnote
            </span>
          </span>
          <button type="button" className="icon-button" aria-label="Close navigation menu" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <nav aria-label="Primary">
          <NavLinks route={route} variant="drawer" onSelect={onClose} />
        </nav>
      </div>
    </div>,
    document.body
  )
}
