import { type ReactNode, useEffect } from 'react'
import {
  AppHeader,
  Button,
  Container,
  Drawer,
  Icon,
  SidebarItem,
  SkipLink,
  ThemeToggle,
  useDialog
} from '@santi020k/lumen-react'
import { type Route, routeHref, routes } from '../lib/useHashRoute'

interface AppShellProps {
  children: ReactNode
  isDark: boolean
  onToggleTheme: () => void
  route: Route
}

const wideQuery = '(min-width: 48rem)'

export function AppShell({ children, isDark, onToggleTheme, route }: AppShellProps) {
  const drawer = useDialog({ id: 'nav-drawer' })
  const { close: closeDrawer, open: drawerOpen, triggerRef } = drawer

  // The drawer only exists for narrow layouts: close it when the viewport widens.
  useEffect(() => {
    const media = window.matchMedia(wideQuery)
    const onChange = () => {
      if (media.matches) closeDrawer()
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [closeDrawer])

  // Return focus to the menu button whenever the drawer closes (Escape, close button or a selection).
  useEffect(() => {
    if (drawerOpen) return
    const trigger = triggerRef.current
    if (trigger && document.activeElement === document.body) trigger.focus()
  }, [drawerOpen, triggerRef])

  const selectFromDrawer = () => {
    closeDrawer()
    window.requestAnimationFrame(() => triggerRef.current?.focus())
  }

  return (
    <div className="app-frame">
      <SkipLink href="#main">Skip to content</SkipLink>
      <AppHeader
        sticky
        leading={
          <Button
            {...drawer.triggerProps}
            aria-controls="nav-drawer"
            aria-expanded={drawerOpen}
            aria-label="Open navigation menu"
            className="menu-button"
            size="icon"
            variant="ghost"
          >
            <Icon aria-hidden="true" name="menu" />
          </Button>
        }
        actions={
          <div className="header-actions">
            <nav aria-label="Primary" className="primary-nav">
              <ul className="primary-nav__list">
                {routes.map((item) => (
                  <li key={item.id}>
                    <Button asChild size="sm" variant={route === item.id ? 'secondary' : 'ghost'}>
                      <a aria-current={route === item.id ? 'page' : undefined} href={routeHref(item.id)}>
                        {item.label}
                      </a>
                    </Button>
                  </li>
                ))}
              </ul>
            </nav>
            <ThemeToggle
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={onToggleTheme}
            />
          </div>
        }
      >
        <a className="brand" href={routeHref('dashboard')}>
          <Icon aria-hidden="true" name="notebook-pen" />
          <span>Fieldnote</span>
        </a>
      </AppHeader>

      <Drawer {...drawer.dialogProps} aria-labelledby="nav-drawer-title" className="nav-drawer">
        <div className="nav-drawer__header">
          <h2 className="nav-drawer__title" id="nav-drawer-title">
            Fieldnote
          </h2>
          <Button {...drawer.closeProps} aria-label="Close navigation menu" size="icon" variant="ghost">
            <Icon aria-hidden="true" name="x" />
          </Button>
        </div>
        <nav aria-label="Primary" className="nav-drawer__nav">
          {routes.map((item) => (
            <SidebarItem
              current={route === item.id}
              href={routeHref(item.id)}
              icon={<Icon name={item.icon} />}
              key={item.id}
              label={item.label}
              onClick={selectFromDrawer}
            />
          ))}
        </nav>
      </Drawer>

      <Container as="main" className="app-main" id="main" size="lg" tabIndex={-1}>
        {children}
      </Container>
    </div>
  )
}
