import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { App as AntApp, Button, ConfigProvider, Drawer, Layout, Menu, Switch, Typography } from 'antd'
import type { MenuProps } from 'antd'
import {
  activity as seedActivity,
  members,
  projects as seedProjects,
  type Activity,
  type Project
} from './data'
import { buildTheme, type Density, type ResolvedTheme, type ThemePreference } from './theme'
import { Dashboard } from './pages/Dashboard'
import { Projects } from './pages/Projects'
import { Settings } from './pages/Settings'
import { Team } from './pages/Team'
import { seedTeam, type AccessLevel, type TeamMember } from './team'
import { makeId } from './utils'
import './styles.css'

type Route = 'dashboard' | 'projects' | 'team' | 'settings'

const ROUTES: { key: Route; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'projects', label: 'Projects' },
  { key: 'team', label: 'Team' },
  { key: 'settings', label: 'Settings' }
]

const CURRENT_USER_ID = 'm1'

function parseRoute(hash: string): Route {
  const value = hash.replace(/^#\/?/, '')
  return value === 'projects' || value === 'team' || value === 'settings' ? value : 'dashboard'
}

function useHashRoute(): [Route, (route: Route) => void] {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash))

  useEffect(() => {
    const onChange = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const navigate = useCallback((next: Route) => {
    window.location.hash = `/${next}`
  }, [])

  return [route, navigate]
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)

  useEffect(() => {
    const mql = window.matchMedia(query)
    const onChange = () => setMatches(mql.matches)
    onChange()
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [query])

  return matches
}

export function App() {
  const [themePreference, setThemePreference] = useState<ThemePreference>('light')
  const [density, setDensity] = useState<Density>('comfortable')
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const resolvedTheme: ResolvedTheme =
    themePreference === 'system' ? (systemDark ? 'dark' : 'light') : themePreference

  const themeConfig = useMemo(() => buildTheme(resolvedTheme, density), [resolvedTheme, density])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = resolvedTheme
    root.dataset.density = density
    root.style.colorScheme = resolvedTheme
  }, [resolvedTheme, density])

  return (
    <ConfigProvider theme={themeConfig}>
      <AntApp>
        <Shell
          resolvedTheme={resolvedTheme}
          themePreference={themePreference}
          onThemePreferenceChange={setThemePreference}
          density={density}
          onDensityChange={setDensity}
        />
      </AntApp>
    </ConfigProvider>
  )
}

interface ShellProps {
  resolvedTheme: ResolvedTheme
  themePreference: ThemePreference
  onThemePreferenceChange: (value: ThemePreference) => void
  density: Density
  onDensityChange: (value: Density) => void
}

function Shell({ resolvedTheme, themePreference, onThemePreferenceChange, density, onDensityChange }: ShellProps) {
  const [route, navigate] = useHashRoute()
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map((p) => ({ ...p })))
  const [activity, setActivity] = useState<Activity[]>(() => seedActivity.map((a) => ({ ...a })))
  const [team, setTeam] = useState<TeamMember[]>(() => seedTeam(members))
  const [drawerOpen, setDrawerOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const previousRoute = useRef<Route>(route)
  const isDesktop = useMediaQuery('(min-width: 768px)')

  // Close the mobile drawer if the viewport grows past the breakpoint.
  useEffect(() => {
    if (isDesktop) setDrawerOpen(false)
  }, [isDesktop])

  // Move focus to the main region and update the title on navigation (not on first load).
  useEffect(() => {
    const label = ROUTES.find((r) => r.key === route)?.label ?? 'Dashboard'
    document.title = `${label} · Fieldnote`
    if (previousRoute.current === route) return
    previousRoute.current = route
    mainRef.current?.focus()
  }, [route])

  const logActivity = useCallback((message: string) => {
    setActivity((prev) => [
      { id: makeId('a'), memberId: CURRENT_USER_ID, message, at: new Date().toISOString() },
      ...prev
    ])
  }, [])

  const handleCreate = useCallback(
    (project: Project) => {
      setProjects((prev) => [project, ...prev])
      logActivity(`created ${project.name}`)
    },
    [logActivity]
  )

  const handleUpdate = useCallback(
    (project: Project) => {
      setProjects((prev) => prev.map((p) => (p.id === project.id ? project : p)))
      logActivity(`updated ${project.name}`)
    },
    [logActivity]
  )

  const handleDelete = useCallback(
    (project: Project) => {
      setProjects((prev) => prev.filter((p) => p.id !== project.id))
      logActivity(`deleted ${project.name}`)
    },
    [logActivity]
  )

  const handleInvite = useCallback((member: TeamMember) => {
    setTeam((prev) => [...prev, member])
  }, [])

  const handleChangeAccess = useCallback((member: TeamMember, access: AccessLevel) => {
    setTeam((prev) => prev.map((m) => (m.id === member.id ? { ...m, access } : m)))
  }, [])

  const handleRemoveMember = useCallback((member: TeamMember) => {
    setTeam((prev) => prev.filter((m) => m.id !== member.id))
  }, [])

  const menuItems: MenuProps['items'] = ROUTES.map((r) => ({ key: r.key, label: r.label }))

  const onMenuClick: MenuProps['onClick'] = ({ key }) => {
    const next = ROUTES.find((r) => r.key === key)
    if (next) navigate(next.key)
  }

  const onDrawerMenuClick: MenuProps['onClick'] = (info) => {
    setDrawerOpen(false)
    onMenuClick(info)
  }

  const isDark = resolvedTheme === 'dark'

  return (
    <Layout className="app-layout">
      <a className="skip-link" href="#main" onClick={(e) => {
        e.preventDefault()
        mainRef.current?.focus()
      }}>
        Skip to main content
      </a>
      <Layout.Header className="app-header">
        <Button
          ref={menuButtonRef}
          className="menu-button"
          aria-label="Open navigation menu"
          aria-expanded={drawerOpen}
          aria-haspopup="dialog"
          onClick={() => setDrawerOpen(true)}
        >
          <span aria-hidden="true">☰</span>
          Menu
        </Button>
        <Typography.Text strong className="brand">
          <span aria-hidden="true" className="brand-mark">◆</span>
          Fieldnote
        </Typography.Text>
        <nav aria-label="Primary" className="nav-desktop">
          <Menu
            mode="horizontal"
            items={menuItems}
            selectedKeys={[route]}
            onClick={onMenuClick}
            style={{ borderBottom: 'none', minWidth: 0 }}
          />
        </nav>
        <div className="theme-toggle">
          <label htmlFor="theme-toggle">
            <Typography.Text>Dark mode</Typography.Text>
          </label>
          <Switch
            id="theme-toggle"
            checked={isDark}
            onChange={(checked) => onThemePreferenceChange(checked ? 'dark' : 'light')}
          />
        </div>
      </Layout.Header>

      <Drawer
        title="Fieldnote"
        placement="left"
        size={280}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        keyboard
        focusable={{ trap: true, focusTriggerAfterClose: true }}
        afterOpenChange={(open) => {
          if (!open) menuButtonRef.current?.focus()
        }}
        styles={{ body: { padding: 8 } }}
      >
        <nav aria-label="Primary">
          <Menu
            mode="inline"
            items={menuItems}
            selectedKeys={[route]}
            onClick={onDrawerMenuClick}
            style={{ borderInlineEnd: 'none' }}
          />
        </nav>
      </Drawer>

      <Layout.Content>
        <main id="main" ref={mainRef} tabIndex={-1} className="app-main">
          {route === 'dashboard' && <Dashboard projects={projects} activity={activity} members={members} density={density} />}
          {route === 'projects' && (
            <Projects
              projects={projects}
              members={members}
              density={density}
              onCreate={handleCreate}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
            />
          )}
          {route === 'team' && (
            <Team
              team={team}
              projects={projects}
              currentUserId={CURRENT_USER_ID}
              density={density}
              onInvite={handleInvite}
              onChangeAccess={handleChangeAccess}
              onRemove={handleRemoveMember}
            />
          )}
          {route === 'settings' && (
            <Settings
              themePreference={themePreference}
              onThemePreferenceChange={onThemePreferenceChange}
              density={density}
              onDensityChange={onDensityChange}
            />
          )}
        </main>
      </Layout.Content>
      <Layout.Footer className="app-footer">
        <Typography.Text type="secondary">Fieldnote · data is kept in memory for this session</Typography.Text>
      </Layout.Footer>
    </Layout>
  )
}
