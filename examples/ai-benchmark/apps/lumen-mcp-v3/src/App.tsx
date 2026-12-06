import {
  AppHeader,
  Button,
  ButtonLink,
  Drawer,
  SkipLink,
  ThemeToggle,
  ToastProvider,
  useDialog
} from '@santi020k/lumen-react'
import { FolderKanban, Icon, LayoutDashboard, Menu, NotebookPen, Settings as SettingsIcon, X } from '@santi020k/lumen-react/icons'
import { type MouseEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { activity as seedActivity, type Activity, type Project, projects as seedProjects } from './data'
import { useMediaQuery } from './hooks'
import { createId, type Density, isRoute, readRoute, type Route, routes, type ThemePreference } from './lib'
import { Dashboard } from './pages/Dashboard'
import { Projects } from './pages/Projects'
import { type NotificationSettings, type Profile, Settings } from './pages/Settings'

const routeIcons = {
  dashboard: LayoutDashboard,
  projects: FolderKanban,
  settings: SettingsIcon
} as const

/** The signed-in member: Ana Ríos leads product in the seed data. */
const currentMemberId = 'm1'

const defaultNotifications: NotificationSettings = {
  mentions: true,
  statusChanges: true,
  budgetAlerts: true,
  weeklyDigest: false,
  productUpdates: false
}

export function App() {
  const [route, setRoute] = useState<Route>(readRoute)
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map(project => ({ ...project })))
  const [activity, setActivity] = useState<Activity[]>(() => seedActivity.map(entry => ({ ...entry })))
  const [themePreference, setThemePreference] = useState<ThemePreference>('system')
  const [density, setDensity] = useState<Density>('comfortable')
  const [profile, setProfile] = useState<Profile>({ name: 'Ana Ríos', email: 'ana.rios@fieldnote.app' })
  const [notifications, setNotifications] = useState<NotificationSettings>(defaultNotifications)

  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const isNarrow = useMediaQuery('(max-width: 47.99rem)')
  const resolvedTheme = themePreference === 'system' ? (prefersDark ? 'dark' : 'light') : themePreference
  const mainRef = useRef<HTMLElement>(null)

  const navDrawer = useDialog()
  const { close: closeNavDrawer, open: navDrawerOpen } = navDrawer

  // Apply the resolved theme and density on <html>, where Lumen tokens read them.
  useLayoutEffect(() => {
    const root = document.documentElement

    root.dataset.theme = resolvedTheme
    root.classList.toggle('dark', resolvedTheme === 'dark')
    root.style.colorScheme = resolvedTheme
  }, [resolvedTheme])

  useLayoutEffect(() => {
    document.documentElement.dataset.uiDensity = density
  }, [density])

  // Hash routing: #/dashboard, #/projects, #/settings.
  useEffect(() => {
    const onHashChange = () => {
      const value = window.location.hash.replace(/^#\/?/, '')

      if (isRoute(value)) setRoute(value)
    }

    window.addEventListener('hashchange', onHashChange)

    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    const label = routes.find(item => item.id === route)?.label ?? 'Dashboard'

    document.title = `${label} · Fieldnote`
    window.scrollTo({ top: 0 })
  }, [route])

  // The drawer only exists for narrow layouts; close it if the viewport widens.
  useEffect(() => {
    if (!isNarrow && navDrawerOpen) closeNavDrawer()
  }, [closeNavDrawer, isNarrow, navDrawerOpen])

  const logActivity = (message: string) => {
    setActivity(current => [
      { id: createId('a'), memberId: currentMemberId, message, at: new Date().toISOString() },
      ...current
    ])
  }

  const saveProject = (project: Project) => {
    setProjects(current => {
      const exists = current.some(item => item.id === project.id)

      return exists ? current.map(item => (item.id === project.id ? project : item)) : [...current, project]
    })
  }

  const deleteProject = (id: string) => {
    setProjects(current => current.filter(item => item.id !== id))
  }

  const skipToMain = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    mainRef.current?.focus()
  }

  const navLinks = (onNavigate?: () => void) => (
    <ul className="fn-nav__list">
      {routes.map(item => (
        <li key={item.id}>
          <ButtonLink
            href={`#/${item.id}`}
            variant={route === item.id ? 'secondary' : 'ghost'}
            aria-current={route === item.id ? 'page' : undefined}
            className="fn-nav__link"
            onClick={onNavigate}
          >
            <Icon icon={routeIcons[item.id]} />
            {item.label}
          </ButtonLink>
        </li>
      ))}
    </ul>
  )

  const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark'

  return (
    <ToastProvider placement="bottom-right">
      <SkipLink href="#main" onClick={skipToMain}>
        Skip to main content
      </SkipLink>

      <AppHeader
        className="fn-header"
        sticky
        leading={
          <Button
            {...navDrawer.triggerProps}
            variant="ghost"
            size="icon"
            className="fn-menu-button"
            aria-label="Open navigation menu"
            aria-expanded={navDrawerOpen}
          >
            <Icon icon={Menu} />
          </Button>
        }
        actions={
          <div className="fn-header__actions">
            <nav aria-label="Primary" className="fn-nav fn-nav--desktop">
              {navLinks()}
            </nav>
            <ThemeToggle
              aria-label={`Switch to ${nextTheme} theme`}
              title={`Switch to ${nextTheme} theme`}
              onClick={() => setThemePreference(nextTheme)}
            />
          </div>
        }
      >
        <a href="#/dashboard" className="fn-brand">
          <span className="fn-brand__mark" aria-hidden="true">
            <Icon icon={NotebookPen} />
          </span>
          <span className="fn-brand__name">Fieldnote</span>
        </a>
      </AppHeader>

      <Drawer {...navDrawer.dialogProps} className="fn-drawer" aria-labelledby="fn-drawer-title">
        <div className="fn-drawer__head">
          <h2 id="fn-drawer-title" className="fn-drawer__title">
            Fieldnote
          </h2>
          <Button {...navDrawer.closeProps} variant="ghost" size="icon" aria-label="Close navigation menu">
            <Icon icon={X} />
          </Button>
        </div>
        <nav aria-label="Primary" className="fn-nav fn-nav--drawer">
          {navLinks(closeNavDrawer)}
        </nav>
      </Drawer>

      <main id="main" ref={mainRef} tabIndex={-1} className="fn-main">
        {route === 'dashboard' && <Dashboard projects={projects} activity={activity} />}
        {route === 'projects' && (
          <Projects
            projects={projects}
            onSave={saveProject}
            onDelete={deleteProject}
            onActivity={logActivity}
          />
        )}
        {route === 'settings' && (
          <Settings
            profile={profile}
            onProfileChange={setProfile}
            notifications={notifications}
            onNotificationsChange={setNotifications}
            themePreference={themePreference}
            onThemePreferenceChange={setThemePreference}
            density={density}
            onDensityChange={setDensity}
          />
        )}
      </main>
    </ToastProvider>
  )
}
