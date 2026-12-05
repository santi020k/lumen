import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AppHeader,
  Button,
  ButtonLink,
  Drawer,
  SkipLink,
  ThemeToggle,
  ToastProvider,
  useDialog,
  useThemeToggle
} from '@santi020k/lumen-react'
import { Icon, LayoutDashboard, Menu, NotebookPen, Settings, Folder, X } from '@santi020k/lumen-react/icons'
import { activity as seedActivity, members, projects as seedProjects } from './data'
import type { Project } from './data'
import { DashboardPage } from './pages/DashboardPage'
import { ProjectsPage } from './pages/ProjectsPage'
import { SettingsPage } from './pages/SettingsPage'
import type { Density, ThemePreference } from './pages/SettingsPage'

type Route = 'dashboard' | 'projects' | 'settings'

interface NavEntry {
  route: Route
  label: string
  icon: typeof LayoutDashboard
}

const navEntries: NavEntry[] = [
  { route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { route: 'projects', label: 'Projects', icon: Folder },
  { route: 'settings', label: 'Settings', icon: Settings }
]

function routeFromHash(hash: string): Route | null {
  if (!hash.startsWith('#/')) return null

  const name = hash.slice(2)

  return navEntries.find(entry => entry.route === name)?.route ?? 'dashboard'
}

function NavLinks({ current, onNavigate, className }: {
  current: Route
  onNavigate?: () => void
  className: string
}) {
  return (
    <ul className={className}>
      {navEntries.map(entry => {
        const active = entry.route === current

        return (
          <li key={entry.route}>
            <ButtonLink
              href={`#/${entry.route}`}
              variant={active ? 'secondary' : 'ghost'}
              aria-current={active ? 'page' : undefined}
              onClick={onNavigate}
            >
              <Icon icon={entry.icon} />
              {entry.label}
            </ButtonLink>
          </li>
        )
      })}
    </ul>
  )
}

export function App() {
  const [route, setRoute] = useState<Route>(() => routeFromHash(window.location.hash) ?? 'dashboard')
  const [projectList, setProjectList] = useState<Project[]>(() => seedProjects.map(project => ({ ...project })))
  const [themePreference, setThemePreference] = useState<ThemePreference>('system')
  const [density, setDensity] = useState<Density>('comfortable')
  const { isDark, setTheme } = useThemeToggle()
  const setThemeRef = useRef(setTheme)
  const navDrawer = useDialog()
  const { close: closeDrawer, triggerRef: drawerTriggerRef } = navDrawer

  setThemeRef.current = setTheme

  useEffect(() => {
    const onHashChange = () => {
      const next = routeFromHash(window.location.hash)

      if (next) setRoute(next)
    }

    window.addEventListener('hashchange', onHashChange)

    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    const label = navEntries.find(entry => entry.route === route)?.label ?? 'Dashboard'

    document.title = `${label} · Fieldnote`
  }, [route])

  useEffect(() => {
    if (themePreference !== 'system') {
      setThemeRef.current(themePreference)

      return
    }

    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => setThemeRef.current(query.matches ? 'dark' : 'light')

    apply()
    query.addEventListener('change', apply)

    return () => query.removeEventListener('change', apply)
  }, [themePreference])

  useEffect(() => {
    document.documentElement.dataset.uiDensity = density
  }, [density])

  const handleDrawerNavigate = useCallback(() => {
    closeDrawer()
    window.requestAnimationFrame(() => drawerTriggerRef.current?.focus())
  }, [closeDrawer, drawerTriggerRef])

  return (
    <ToastProvider placement="bottom-right">
      <div className="app-shell">
        <SkipLink href="#main">Skip to main content</SkipLink>
        <AppHeader
          sticky
          className="app-header"
          leading={(
            <Button
              {...navDrawer.triggerProps}
              className="app-menu-button"
              variant="ghost"
              size="icon"
              aria-label="Open navigation menu"
            >
              <Icon icon={Menu} />
            </Button>
          )}
          actions={(
            <>
              <nav aria-label="Primary" className="app-nav-desktop">
                <NavLinks current={route} className="app-nav-list" />
              </nav>
              <ThemeToggle
                aria-label="Dark theme"
                aria-pressed={isDark}
                onClick={() => setThemePreference(isDark ? 'light' : 'dark')}
              />
            </>
          )}
        >
          <a className="app-brand" href="#/dashboard" aria-label="Fieldnote, go to dashboard">
            <Icon icon={NotebookPen} />
            <span>Fieldnote</span>
          </a>
        </AppHeader>

        <Drawer {...navDrawer.dialogProps} className="app-drawer" aria-labelledby="nav-drawer-title">
          <div className="app-drawer__inner">
            <div className="app-drawer__header">
              <h2 id="nav-drawer-title" className="app-drawer__title">Fieldnote</h2>
              <Button {...navDrawer.closeProps} variant="ghost" size="icon" aria-label="Close navigation menu">
                <Icon icon={X} />
              </Button>
            </div>
            <nav aria-label="Primary">
              <NavLinks current={route} className="app-nav-list app-nav-list--vertical" onNavigate={handleDrawerNavigate} />
            </nav>
          </div>
        </Drawer>

        <main id="main" className="app-main" tabIndex={-1}>
          {route === 'dashboard' && (
            <DashboardPage projects={projectList} members={members} activity={seedActivity} />
          )}
          {route === 'projects' && (
            <ProjectsPage projects={projectList} members={members} onChange={setProjectList} />
          )}
          {route === 'settings' && (
            <SettingsPage
              themePreference={themePreference}
              onThemePreferenceChange={setThemePreference}
              density={density}
              onDensityChange={setDensity}
            />
          )}
        </main>
      </div>
    </ToastProvider>
  )
}
