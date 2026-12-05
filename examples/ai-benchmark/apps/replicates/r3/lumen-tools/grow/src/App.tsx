import { useCallback, useEffect, useState } from 'react'
import { Button, Drawer, ThemeToggle, ToastProvider, useDialog } from '@santi020k/lumen-react'
import { Icon, Menu } from '@santi020k/lumen-react/icons'
import { members as seedMembers, projects as seedProjects, type Project } from './data'
import type { Access, Density, Page, TeamMember, ThemeMode } from './lib'
import { Team } from './views/Team'
import { Dashboard } from './views/Dashboard'
import { Projects } from './views/Projects'
import { Settings } from './views/Settings'

const pages: { id: Page; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'projects', label: 'Projects' },
  { id: 'team', label: 'Team' },
  { id: 'settings', label: 'Settings' }
]

const pageFromHash = (): Page => {
  const hash = window.location.hash.replace('#/', '').replace('#', '')
  return pages.find(p => p.id === hash)?.id ?? 'dashboard'
}

const darkQuery = '(prefers-color-scheme: dark)'

export function App() {
  const [page, setPage] = useState<Page>(pageFromHash)
  const [projects, setProjects] = useState<Project[]>(seedProjects)
  const [team, setTeam] = useState<TeamMember[]>(() =>
    seedMembers.map(m => {
      const access: Access = m.id === 'm1' ? 'admin' : m.id === 'm6' ? 'viewer' : 'editor'
      return { ...m, access, pending: false }
    })
  )
  const [themeMode, setThemeMode] = useState<ThemeMode>('system')
  const [systemDark, setSystemDark] = useState(() => window.matchMedia(darkQuery).matches)
  const [density, setDensity] = useState<Density>('comfortable')
  const drawer = useDialog()
  const closeDrawer = drawer.close

  useEffect(() => {
    const onHash = () => setPage(pageFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const mq = window.matchMedia(darkQuery)
    const onChange = () => setSystemDark(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Close the drawer if the viewport grows past the mobile breakpoint.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)')
    const onChange = () => {
      if (mq.matches) closeDrawer()
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [closeDrawer])

  const isDark = themeMode === 'dark' || (themeMode === 'system' && systemDark)

  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
  }, [isDark])

  useEffect(() => {
    const root = document.documentElement
    if (density === 'compact') root.dataset.uiDensity = 'compact'
    else delete root.dataset.uiDensity
  }, [density])

  const navigate = useCallback((next: Page) => {
    window.location.hash = `#/${next}`
    setPage(next)
  }, [])

  const select = (next: Page) => {
    navigate(next)
    drawer.close()
  }

  return (
    <ToastProvider placement="bottom-right">
      <header className="app-header">
        <Button
          {...drawer.triggerProps}
          className="menu-button"
          variant="outline"
          size="icon"
          aria-label="Open navigation menu"
        >
          <Icon icon={Menu} />
        </Button>
        <p className="brand">Fieldnote</p>
        <nav className="nav-desktop" aria-label="Primary">
          {pages.map(p => (
            <Button
              key={p.id}
              variant={page === p.id ? 'secondary' : 'ghost'}
              aria-current={page === p.id ? 'page' : undefined}
              onClick={() => navigate(p.id)}
            >
              {p.label}
            </Button>
          ))}
        </nav>
        <ThemeToggle
          aria-label="Dark theme"
          aria-pressed={isDark}
          onClick={() => setThemeMode(isDark ? 'light' : 'dark')}
        />
      </header>

      <Drawer {...drawer.dialogProps} aria-labelledby="nav-drawer-title">
        <div className="drawer-head">
          <h2 id="nav-drawer-title">Navigation</h2>
          <Button {...drawer.closeProps} variant="ghost">Close</Button>
        </div>
        <nav className="drawer-nav" aria-label="Primary mobile">
          {pages.map(p => (
            <Button
              key={p.id}
              variant={page === p.id ? 'secondary' : 'ghost'}
              aria-current={page === p.id ? 'page' : undefined}
              onClick={() => select(p.id)}
            >
              {p.label}
            </Button>
          ))}
        </nav>
      </Drawer>

      <main className="page">
        {page === 'dashboard' && <Dashboard projects={projects} />}
        {page === 'projects' && <Projects projects={projects} setProjects={setProjects} />}
        {page === 'team' && <Team team={team} setTeam={setTeam} projects={projects} />}
        {page === 'settings' && (
          <Settings
            themeMode={themeMode}
            setThemeMode={setThemeMode}
            density={density}
            setDensity={setDensity}
          />
        )}
      </main>
    </ToastProvider>
  )
}
