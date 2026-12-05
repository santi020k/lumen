import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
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
import { Folder, Icon, LayoutDashboard, Menu, Settings as SettingsIcon, Users, X } from '@santi020k/lumen-react/icons'
import { activity, members, projects as seedProjects, type Project } from './data'
import {
  DensityContext,
  defaultNotifications,
  defaultProfile,
  type Density,
  type NotificationSettings,
  type Profile,
  type ThemePreference
} from './lib/preferences'
import { toTeamMembers, type TeamMember } from './lib/team'
import { Dashboard } from './pages/Dashboard'
import { Projects } from './pages/Projects'
import { Settings } from './pages/Settings'
import { Team } from './pages/Team'

type Route = 'dashboard' | 'projects' | 'team' | 'settings'

const routes = [
  { icon: LayoutDashboard, id: 'dashboard', label: 'Dashboard' },
  { icon: Folder, id: 'projects', label: 'Projects' },
  { icon: Users, id: 'team', label: 'Team' },
  { icon: SettingsIcon, id: 'settings', label: 'Settings' }
] as const satisfies readonly { id: Route; label: string; icon: unknown }[]

const isRoute = (value: string): value is Route => routes.some(route => route.id === value)

/** Reads `#/projects` style hashes; any other hash keeps the current route. */
const routeFromHash = (hash: string): Route | null => {
  if (!hash.startsWith('#/')) return null

  const id = hash.slice(2)

  return isRoute(id) ? id : null
}

const readSavedTheme = (): ThemePreference => {
  try {
    const saved = window.localStorage.getItem('lumen-theme')

    return saved === 'light' || saved === 'dark' ? saved : 'system'
  } catch {
    return 'system'
  }
}

interface NavLinksProps {
  current: Route
  onNavigate?: () => void
}

function NavLinks({ current, onNavigate }: NavLinksProps) {
  return (
    <ul className="fn-nav-list">
      {routes.map(route => (
        <li key={route.id}>
          <ButtonLink
            aria-current={current === route.id ? 'page' : undefined}
            className="fn-nav-link"
            href={`#/${route.id}`}
            variant={current === route.id ? 'secondary' : 'ghost'}
            onClick={onNavigate}
          >
            <Icon icon={route.icon} />
            {route.label}
          </ButtonLink>
        </li>
      ))}
    </ul>
  )
}

function Shell() {
  const [route, setRoute] = useState<Route>(() => routeFromHash(window.location.hash) ?? 'dashboard')
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map(project => ({ ...project })))
  const [team, setTeam] = useState<TeamMember[]>(() => toTeamMembers(members))
  const [profile, setProfile] = useState<Profile>(defaultProfile)
  const [notifications, setNotifications] = useState<NotificationSettings>(defaultNotifications)
  const [themePreference, setThemePreference] = useState<ThemePreference>(readSavedTheme)
  const [density, setDensity] = useState<Density>('comfortable')
  const [navOpen, setNavOpen] = useState(false)
  const mainRef = useRef<HTMLElement>(null)

  const { isDark, setTheme, toggleTheme } = useThemeToggle()
  const setThemeRef = useRef(setTheme)

  useLayoutEffect(() => {
    setThemeRef.current = setTheme
  })

  const navDialog = useDialog({ onOpenChange: setNavOpen, open: navOpen })
  const { triggerRef: navTriggerRef } = navDialog

  // Hash routing: #/dashboard, #/projects, #/team, #/settings.
  useEffect(() => {
    const onHashChange = (): void => {
      const next = routeFromHash(window.location.hash)

      if (next) setRoute(next)
    }

    window.addEventListener('hashchange', onHashChange)

    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    const label = routes.find(entry => entry.id === route)?.label ?? 'Dashboard'

    document.title = `${label} · Fieldnote`
  }, [route])

  // Light, dark, or follow the operating system.
  useEffect(() => {
    if (themePreference !== 'system') {
      setThemeRef.current(themePreference)

      return
    }

    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = (): void => setThemeRef.current(query.matches ? 'dark' : 'light')

    apply()

    query.addEventListener('change', apply)

    return () => query.removeEventListener('change', apply)
  }, [themePreference])

  // Density drives Lumen control sizing and the layout spacing scale.
  useEffect(() => {
    document.documentElement.setAttribute('data-ui-density', density)
  }, [density])

  const handleThemeToggle = (event: MouseEvent<HTMLButtonElement>): void => {
    toggleTheme(event)

    setThemePreference(isDark ? 'light' : 'dark')
  }

  const closeDrawer = useCallback((): void => {
    setNavOpen(false)

    window.setTimeout(() => navTriggerRef.current?.focus(), 0)
  }, [navTriggerRef])

  const skipToMain = (event: MouseEvent<HTMLAnchorElement>): void => {
    event.preventDefault()

    mainRef.current?.focus()
  }

  return (
    <DensityContext value={density}>
      <SkipLink href="#main" onClick={skipToMain}>
        Skip to main content
      </SkipLink>
      <AppHeader
        sticky
        actions={
          <div className="fn-header-actions">
            <nav aria-label="Primary" className="fn-desktop-nav">
              <NavLinks current={route} />
            </nav>
            <ThemeToggle aria-label="Dark theme" aria-pressed={isDark} onClick={handleThemeToggle} />
          </div>
        }
        className="fn-header"
        leading={
          <span className="fn-mobile-only">
            <Button {...navDialog.triggerProps} aria-label="Open navigation" size="icon" variant="ghost">
              <Icon icon={Menu} />
            </Button>
          </span>
        }
      >
        <a className="fn-brand" href="#/dashboard">
          Fieldnote
        </a>
      </AppHeader>

      <Drawer {...navDialog.dialogProps} aria-labelledby="nav-drawer-title" className="fn-drawer">
        <div className="fn-drawer__header">
          <h2 className="fn-drawer__title" id="nav-drawer-title">
            Fieldnote
          </h2>
          <Button {...navDialog.closeProps} aria-label="Close navigation" size="icon" variant="ghost">
            <Icon icon={X} />
          </Button>
        </div>
        <nav aria-label="Primary">
          <NavLinks current={route} onNavigate={closeDrawer} />
        </nav>
      </Drawer>

      <main className="fn-main" id="main" ref={mainRef} tabIndex={-1}>
        {route === 'dashboard' && <Dashboard activity={activity} members={members} projects={projects} />}
        {route === 'projects' && <Projects members={members} projects={projects} onChange={setProjects} />}
        {route === 'team' && <Team members={team} projects={projects} onChange={setTeam} />}
        {route === 'settings' && (
          <Settings
            density={density}
            notifications={notifications}
            profile={profile}
            themePreference={themePreference}
            onDensityChange={setDensity}
            onNotificationsChange={setNotifications}
            onProfileChange={setProfile}
            onThemePreferenceChange={setThemePreference}
          />
        )}
      </main>
    </DensityContext>
  )
}

export function App() {
  return (
    <ToastProvider maxCount={4} placement="bottom-right">
      <Shell />
    </ToastProvider>
  )
}
