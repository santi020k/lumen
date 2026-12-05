import './lumen-styles'
import './app.css'
import { useCallback, useEffect, useState } from 'react'
import { Button, Drawer, ThemeToggle, ToastProvider, useDialog } from '@santi020k/lumen-react'
import { Icon, Menu } from '@santi020k/lumen-react/icons'
import { members as seedMembers, projects as seedProjects, type Project } from './data'
import { Team, type TeamMember } from './views/Team'
import { Dashboard } from './views/Dashboard'
import { Projects } from './views/Projects'
import { Settings, type Density, type ThemePref } from './views/Settings'

type Route = 'dashboard' | 'projects' | 'team' | 'settings'
const routes: { id: Route; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'projects', label: 'Projects' },
  { id: 'team', label: 'Team' },
  { id: 'settings', label: 'Settings' }
]

function routeFromHash(): Route {
  const h = window.location.hash.replace(/^#\/?/, '')
  return routes.find(r => r.id === h)?.id ?? 'dashboard'
}

const darkQuery = '(prefers-color-scheme: dark)'

function Shell() {
  const [route, setRoute] = useState<Route>(routeFromHash)
  const [projects, setProjects] = useState<Project[]>(seedProjects)
  const [team, setTeam] = useState<TeamMember[]>(() =>
    seedMembers.map((m, i) => ({ ...m, access: i === 0 ? 'admin' : i < 4 ? 'editor' : 'viewer', pending: false }))
  )
  const [themePref,setThemePref] = useState<ThemePref>('light')
  const [density, setDensity] = useState<Density>('comfortable')
  const [systemDark, setSystemDark] = useState(() => window.matchMedia(darkQuery).matches)
  const drawer = useDialog()

  useEffect(() => {
    const onHash = () => setRoute(routeFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const mq = window.matchMedia(darkQuery)
    const onChange = () => setSystemDark(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const isDark = themePref === 'dark' || (themePref === 'system' && systemDark)

  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-theme', isDark ? 'dark' : 'light')
    root.classList.toggle('dark', isDark)
  }, [isDark])

  useEffect(() => {
    const root = document.documentElement
    if (density === 'compact') root.setAttribute('data-ui-density', 'compact')
    else root.removeAttribute('data-ui-density')
  }, [density])

  useEffect(() => {
    document.title = `${routes.find(r => r.id === route)?.label ?? ''} · Fieldnote`
  }, [route])

  const go = useCallback((r: Route) => {
    window.location.hash = `/${r}`
    setRoute(r)
  }, [])

  const navItems = (inDrawer: boolean) => (
    <ul className={inDrawer ? 'nav-list nav-drawer-list' : 'nav-list'}>
      {routes.map(r => (
        <li key={r.id}>
          <Button
            className="nav-item"
            variant={route === r.id ? 'secondary' : 'ghost'}
            aria-current={route === r.id ? 'page' : undefined}
            onClick={() => {
              go(r.id)
              if (inDrawer) drawer.close()
            }}
          >
            {r.label}
          </Button>
        </li>
      ))}
    </ul>
  )

  return (
    <>
      <header className="app-header">
        <Button {...drawer.triggerProps} className="menu-button" variant="ghost" size="icon" aria-label="Open navigation menu">
          <Icon icon={Menu} />
        </Button>
        <p className="brand">Fieldnote</p>
        <nav className="nav-wide" aria-label="Primary">
          {navItems(false)}
        </nav>
        <div className="header-actions">
          <ThemeToggle
            aria-label="Dark mode"
            aria-pressed={isDark}
            onClick={() => setThemePref(isDark ? 'light' : 'dark')}
          />
        </div>
      </header>
      <Drawer {...drawer.dialogProps} aria-labelledby="nav-drawer-title">
        <h2 id="nav-drawer-title">Navigation</h2>
        <nav aria-label="Primary mobile">{navItems(true)}</nav>
        <Button {...drawer.closeProps} variant="secondary">
          Close
        </Button>
      </Drawer>
      <main className="page" id="main">
        {route === 'dashboard' && <Dashboard projects={projects} />}
        {route === 'projects' && <Projects projects={projects} setProjects={setProjects} />}
        {route === 'team' && <Team team={team} projects={projects} setTeam={setTeam} />}
        {route === 'settings' && (
          <Settings theme={themePref} density={density} onTheme={setThemePref} onDensity={setDensity} />
        )}
      </main>
    </>
  )
}

export function App() {
  return (
    <ToastProvider placement="bottom-right">
      <Shell />
    </ToastProvider>
  )
}
