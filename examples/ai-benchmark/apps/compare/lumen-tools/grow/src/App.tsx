import {
  AppHeader,
  Button,
  ButtonLink,
  Drawer,
  SkipLink,
  ThemeToggle,
  useDialog,
  useThemeToggle
} from '@santi020k/lumen-react'
import { FolderKanban, Icon, LayoutDashboard, Menu, Settings as SettingsIcon, Users, X } from '@santi020k/lumen-react/icons'
import { type MouseEvent, useCallback, useEffect, useRef, useState } from 'react'
import { activity as seedActivity, members, projects as seedProjects, type Project } from './data'
import { createTeam, type Density, readRoute, type Route, routes, type TeamMember, type ThemePreference } from './lib'
import { Dashboard } from './pages/Dashboard'
import { Projects } from './pages/Projects'
import { Settings } from './pages/Settings'
import { Team } from './pages/Team'

const routeIcons = {
  dashboard: LayoutDashboard,
  projects: FolderKanban,
  team: Users,
  settings: SettingsIcon
} as const

const NARROW_QUERY = '(max-width: 767.98px)'

interface NavLinksProps {
  current: Route
  onNavigate?: () => void
  orientation: 'horizontal' | 'vertical'
}

const NavLinks = ({ current, onNavigate, orientation }: NavLinksProps) => (
  <ul className={`fn-nav-list fn-nav-list--${orientation}`}>
    {routes.map(route => {
      const active = route.id === current

      return (
        <li key={route.id}>
          <ButtonLink
            href={`#/${route.id}`}
            variant={active ? 'secondary' : 'ghost'}
            aria-current={active ? 'page' : undefined}
            className="fn-nav-link"
            onClick={onNavigate}
          >
            <Icon icon={routeIcons[route.id]} />
            {route.label}
          </ButtonLink>
        </li>
      )
    })}
  </ul>
)

export function App() {
  const [route, setRoute] = useState<Route>(() => readRoute(window.location.hash))
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map(project => ({ ...project })))
  const [team, setTeam] = useState<TeamMember[]>(() => createTeam(members))
  const [themePreference, setThemePreference] = useState<ThemePreference>('system')
  const [density, setDensity] = useState<Density>('comfortable')
  const { isDark, setTheme, toggleTheme } = useThemeToggle()
  const navDrawer = useDialog()
  const { close: closeDrawer, open: drawerOpen } = navDrawer
  const mainRef = useRef<HTMLElement>(null)
  const firstRender = useRef(true)

  // Hash routing keeps the back button and deep links working without a router library.
  useEffect(() => {
    const onHashChange = (): void => setRoute(readRoute(window.location.hash))

    window.addEventListener('hashchange', onHashChange)

    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  // Move focus to the new page so screen reader and keyboard users land on its content.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false

      return
    }

    mainRef.current?.focus()
  }, [route])

  useEffect(() => {
    const titles: Record<Route, string> = {
      dashboard: 'Dashboard',
      projects: 'Projects',
      team: 'Team',
      settings: 'Settings'
    }

    document.title = `${titles[route]} · Fieldnote`
  }, [route])

  // Apply the theme preference; "system" follows the operating system and its changes.
  useEffect(() => {
    if (themePreference !== 'system') {
      setTheme(themePreference)

      return
    }

    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = (): void => setTheme(query.matches ? 'dark' : 'light')

    apply()
    query.addEventListener('change', apply)

    return () => query.removeEventListener('change', apply)
  }, [setTheme, themePreference])

  useEffect(() => {
    document.documentElement.setAttribute('data-ui-density', density)
  }, [density])

  // The drawer only exists for narrow screens; close it if the viewport widens.
  useEffect(() => {
    if (!drawerOpen) return

    const query = window.matchMedia(NARROW_QUERY)
    const onChange = (): void => {
      if (!query.matches) closeDrawer()
    }

    query.addEventListener('change', onChange)

    return () => query.removeEventListener('change', onChange)
  }, [closeDrawer, drawerOpen])

  const handleThemeToggle = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      setThemePreference(isDark ? 'light' : 'dark')
      toggleTheme(event)
    },
    [isDark, toggleTheme]
  )

  return (
    <div className="fn-app">
      <SkipLink href="#main">Skip to main content</SkipLink>
      <AppHeader
        sticky
        className="fn-header"
        leading={
          <Button
            {...navDrawer.triggerProps}
            variant="ghost"
            size="icon"
            className="fn-menu-button"
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
          >
            <Icon icon={Menu} />
          </Button>
        }
        actions={
          <div className="fn-header-actions">
            <nav aria-label="Primary" className="fn-desktop-nav">
              <NavLinks current={route} orientation="horizontal" />
            </nav>
            <ThemeToggle
              aria-label="Dark theme"
              aria-pressed={isDark}
              title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={handleThemeToggle}
            />
          </div>
        }
      >
        <a href="#/dashboard" className="fn-brand" aria-label="Fieldnote, go to dashboard">
          <span className="fn-brand-mark" aria-hidden="true">
            F
          </span>
          <span className="fn-brand-name">Fieldnote</span>
        </a>
      </AppHeader>

      <Drawer {...navDrawer.dialogProps} aria-label="Navigation" className="fn-drawer">
        <div className="fn-drawer-inner">
          <div className="fn-drawer-head">
            <span className="fn-brand-name">Fieldnote</span>
            <Button {...navDrawer.closeProps} variant="ghost" size="icon" aria-label="Close navigation menu">
              <Icon icon={X} />
            </Button>
          </div>
          <nav aria-label="Primary">
            <NavLinks current={route} orientation="vertical" onNavigate={closeDrawer} />
          </nav>
        </div>
      </Drawer>

      <main id="main" ref={mainRef} tabIndex={-1} className="fn-main">
        {route === 'dashboard' ? <Dashboard projects={projects} members={members} activity={seedActivity} /> : null}
        {route === 'projects' ? <Projects projects={projects} members={members} onChange={setProjects} /> : null}
        {route === 'team' ? <Team team={team} projects={projects} onChange={setTeam} /> : null}
        {route === 'settings' ? (
          <Settings
            themePreference={themePreference}
            onThemePreferenceChange={setThemePreference}
            density={density}
            onDensityChange={setDensity}
          />
        ) : null}
      </main>
    </div>
  )
}
