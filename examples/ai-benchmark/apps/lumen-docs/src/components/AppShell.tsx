import {
  AppHeader,
  Button,
  NavigationMenu,
  Sheet,
  SidebarItem,
  SkipLink,
  ThemeToggle,
  useDialog
} from '@santi020k/lumen-react'
import { FolderKanban, Icon, LayoutDashboard, Menu, Settings, X } from '@santi020k/lumen-react/icons'
import { type ReactNode, useEffect } from 'react'
import { trapTabKey } from '../lib/focus'
import { useMediaQuery } from '../lib/preferences'
import { type Route, type RouteLink, routeLinks } from '../lib/routes'

const routeIcons: Record<RouteLink['icon'], typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  projects: FolderKanban,
  settings: Settings
}

interface AppShellProps {
  children: ReactNode
  isDark: boolean
  onToggleTheme: () => void
  route: Route
}

export function AppShell({ children, isDark, onToggleTheme, route }: AppShellProps) {
  const drawer = useDialog()
  const isWide = useMediaQuery('(min-width: 48rem)')
  const { close: closeDrawer, open: drawerOpen } = drawer

  // The drawer only exists for narrow layouts; close it if the viewport widens while it is open.
  useEffect(() => {
    if (isWide && drawerOpen) closeDrawer()
  }, [closeDrawer, drawerOpen, isWide])

  return (
    <div className="app">
      <SkipLink
        href="#main"
        onClick={event => {
          // Move focus without touching the hash, which the router owns.
          event.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Skip to main content
      </SkipLink>

      <AppHeader
        actions={
          <>
            <NavigationMenu aria-label="Primary" className="primary-nav">
              {routeLinks.map(link => (
                <a aria-current={link.route === route ? 'page' : undefined} href={link.href} key={link.route}>
                  {link.label}
                </a>
              ))}
            </NavigationMenu>
            <ThemeToggle aria-label="Dark theme" aria-pressed={isDark} onClick={onToggleTheme} />
          </>
        }
        className="app-header"
        leading={
          <Button
            {...drawer.triggerProps}
            aria-controls="nav-drawer"
            aria-expanded={drawer.open}
            aria-label="Open navigation menu"
            className="menu-button"
            size="icon"
            variant="ghost"
          >
            <Icon decorative icon={Menu} />
          </Button>
        }
        sticky
      >
        <a className="brand" href="#/dashboard">
          <span aria-hidden="true" className="brand__mark">
            F
          </span>
          <span className="brand__name">Fieldnote</span>
        </a>
      </AppHeader>

      <Sheet
        {...drawer.dialogProps}
        aria-labelledby="nav-drawer-title"
        className="nav-drawer"
        id="nav-drawer"
        onKeyDown={trapTabKey}
        side="start"
      >
        <div className="nav-drawer__header">
          <h2 id="nav-drawer-title">Fieldnote</h2>
          <Button aria-label="Close navigation menu" onClick={drawer.close} size="icon" variant="ghost">
            <Icon decorative icon={X} />
          </Button>
        </div>
        <nav aria-label="Primary" className="nav-drawer__nav">
          {routeLinks.map(link => (
            <SidebarItem
              current={link.route === route}
              href={link.href}
              icon={<Icon decorative icon={routeIcons[link.icon]} />}
              key={link.route}
              label={link.label}
              onClick={drawer.close}
            />
          ))}
        </nav>
      </Sheet>

      <main className="app-main" id="main" tabIndex={-1}>
        {children}
      </main>
    </div>
  )
}
