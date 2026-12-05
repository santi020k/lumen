import { useEffect, useState } from 'react'
import { Button, Drawer, ThemeToggle, useDialog } from '@santi020k/lumen-react'
import { Icon, Menu } from '@santi020k/lumen-react/icons'
import { members as seedMembers, projects as seedProjects, type Project } from './data'
import { Team } from './Team'
import { toTeamMember, type TeamMember } from './teamTypes'
import { Dashboard } from './Dashboard'
import { Projects } from './Projects'
import { Settings, type DensityChoice, type ThemeChoice } from './Settings'

type Page = 'dashboard' | 'projects' | 'team' | 'settings'

const pages: { id: Page; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'projects', label: 'Projects' },
  { id: 'team', label: 'Team' },
  { id: 'settings', label: 'Settings' }
]

const pageFromHash = (): Page => {
  const hash = window.location.hash.replace(/^#\/?/, '')

  return pages.find(p => p.id === hash)?.id ?? 'dashboard'
}

const darkQuery = '(prefers-color-scheme: dark)'

export function App() {
  const [page, setPage] = useState<Page>(pageFromHash)
  const [projects, setProjects] = useState<Project[]>(() => [...seedProjects])
  const [team, setTeam] = useState<TeamMember[]>(() => seedMembers.map(toTeamMember))
  const [theme, setTheme] = useState<ThemeChoice>('system')
  const [systemDark, setSystemDark] = useState(() => window.matchMedia(darkQuery).matches)
  const [density, setDensity] = useState<DensityChoice>('comfortable')
  const drawer = useDialog()
  const closeDrawer = drawer.close

  const isDark = theme === 'dark' || (theme === 'system' && systemDark)

  useEffect(() => {
    const mq = window.matchMedia(darkQuery)
    const onChange = () => setSystemDark(mq.matches)

    mq.addEventListener('change', onChange)

    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light')
  }, [isDark])

  useEffect(() => {
    if (density === 'compact') document.documentElement.setAttribute('data-ui-density', 'compact')
    else document.documentElement.removeAttribute('data-ui-density')
  }, [density])

  useEffect(() => {
    const onHash = () => setPage(pageFromHash())

    window.addEventListener('hashchange', onHash)

    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)')
    const onChange = () => {
      if (mq.matches) closeDrawer()
    }

    mq.addEventListener('change', onChange)

    return () => mq.removeEventListener('change', onChange)
  }, [closeDrawer])

  const go = (id: Page) => {
    window.location.hash = `/${id}`
    setPage(id)
  }

  const navButtons = (onPick?: () => void) =>
    pages.map(p => (
      <Button
        key={p.id}
        variant={page === p.id ? 'secondary' : 'ghost'}
        aria-current={page === p.id ? 'page' : undefined}
        onClick={() => {
          go(p.id)
          onPick?.()
        }}
      >
        {p.label}
      </Button>
    ))

  return (
    <>
      <header className="shell-header">
        <Button {...drawer.triggerProps} className="menu-button" variant="outline" aria-label="Open menu">
          <Icon icon={Menu} />
        </Button>
        <h1 className="brand">Fieldnote</h1>
        <nav className="primary-nav" aria-label="Primary">
          {navButtons()}
        </nav>
        <div className="header-actions">
          <ThemeToggle
            aria-label="Dark theme"
            aria-pressed={isDark}
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
          />
        </div>
      </header>

      <Drawer {...drawer.dialogProps} aria-labelledby="nav-drawer-title">
        <h2 id="nav-drawer-title">Navigation</h2>
        <nav className="drawer-nav" aria-label="Mobile">
          {navButtons(drawer.close)}
        </nav>
        <Button {...drawer.closeProps} variant="outline">Close</Button>
      </Drawer>

      <main className="page">
        {page === 'dashboard' && <Dashboard projects={projects} />}
        {page === 'projects' && <Projects projects={projects} setProjects={update => setProjects(update)} />}
        {page === 'team' && <Team team={team} setTeam={update => setTeam(update)} projects={projects} />}
        {page === 'settings' && (
          <Settings theme={theme} setTheme={setTheme} density={density} setDensity={setDensity} />
        )}
      </main>
    </>
  )
}
