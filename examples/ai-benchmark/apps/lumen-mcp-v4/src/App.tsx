import { useEffect, useState } from 'react'
import {
  AppHeader,
  Button,
  Drawer,
  NavigationMenu,
  SkipLink,
  ThemeToggle,
  useDialog,
  useThemeToggle
} from '@santi020k/lumen-react'
import { Icon, Menu, X } from '@santi020k/lumen-react/icons'
import { members, projects as seedProjects, activity, type Project } from './data'
import { parseRoute, routes, type Density, type Route, type ThemePreference } from './lib'
import { Dashboard } from './pages/Dashboard'
import { Projects } from './pages/Projects'
import { Settings } from './pages/Settings'

const useHashRoute = (): Route => {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash))
  useEffect(() => {
    const onHashChange = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])
  return route
}

const darkQuery = '(prefers-color-scheme: dark)'

interface NavLinksProps {
  current: Route
  label: string
  onNavigate?: () => void
}

function NavLinks({ current, label, onNavigate }: NavLinksProps) {
  return (
    <NavigationMenu aria-label={label} className="app-nav">
      {routes.map(item => (
        <a
          key={item.id}
          href={`#/${item.id}`}
          aria-current={item.id === current ? 'page' : undefined}
          onClick={onNavigate}
        >
          {item.label}
        </a>
      ))}
    </NavigationMenu>
  )
}

export function App() {
  const route = useHashRoute()
  const [projectList, setProjectList] = useState<Project[]>(() => seedProjects.map(project => ({ ...project })))
  const [themePreference, setThemePreference] = useState<ThemePreference>('system')
  const [density, setDensity] = useState<Density>('comfortable')
  const { isDark, setTheme } = useThemeToggle()
  const navDrawer = useDialog()

  // Resolve the theme preference, following the operating system when "system" is chosen.
  useEffect(() => {
    const media = window.matchMedia(darkQuery)
    const apply = () => {
      const resolved = themePreference === 'system' ? (media.matches ? 'dark' : 'light') : themePreference
      setTheme(resolved)
    }
    apply()
    if (themePreference !== 'system') return
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [themePreference, setTheme])

  useEffect(() => {
    document.documentElement.dataset.uiDensity = density
  }, [density])

  useEffect(() => {
    const page = routes.find(item => item.id === route)
    document.title = page ? `${page.label} · Fieldnote` : 'Fieldnote'
  }, [route])

  return (
    <div className="app">
      <SkipLink href="#main">Skip to content</SkipLink>
      <AppHeader
        sticky
        className="app-header"
        leading={
          <Button
            {...navDrawer.triggerProps}
            className="menu-button"
            variant="ghost"
            size="icon"
            aria-label="Open navigation"
            aria-expanded={navDrawer.open}
            aria-controls="nav-drawer"
          >
            <Icon icon={Menu} />
          </Button>
        }
        actions={
          <>
            <div className="desktop-nav">
              <NavLinks current={route} label="Primary" />
            </div>
            <ThemeToggle
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={() => setThemePreference(isDark ? 'light' : 'dark')}
            />
          </>
        }
      >
        <p className="brand">
          <span className="brand-mark" aria-hidden="true">
            F
          </span>
          <span className="brand-name">Fieldnote</span>
        </p>
      </AppHeader>

      <Drawer {...navDrawer.dialogProps} id="nav-drawer" aria-labelledby="nav-drawer-title" className="nav-drawer">
        <div className="nav-drawer__inner">
          <div className="nav-drawer__header">
            <h2 id="nav-drawer-title" className="nav-drawer__title">
              Fieldnote
            </h2>
            <Button {...navDrawer.closeProps} variant="ghost" size="icon" aria-label="Close navigation">
              <Icon icon={X} />
            </Button>
          </div>
          <NavLinks current={route} label="Primary mobile" onNavigate={navDrawer.close} />
        </div>
      </Drawer>

      <main id="main" className="app-main" tabIndex={-1}>
        {route === 'dashboard' && <Dashboard projects={projectList} members={members} activity={activity} />}
        {route === 'projects' && <Projects projects={projectList} members={members} onChange={setProjectList} />}
        {route === 'settings' && (
          <Settings
            themePreference={themePreference}
            onThemePreferenceChange={setThemePreference}
            density={density}
            onDensityChange={setDensity}
          />
        )}
      </main>
    </div>
  )
}
