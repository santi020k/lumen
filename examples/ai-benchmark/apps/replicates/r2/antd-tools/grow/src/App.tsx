import { useEffect, useMemo, useRef, useState } from 'react'
import { App as AntApp, Button, ConfigProvider, Drawer, Layout, Menu, Switch, Typography } from 'antd'
import type { MenuProps } from 'antd'
import { members as seedMembers, projects as seedProjects } from './data'
import type { Project } from './data'
import { useMediaQuery, useRoute } from './lib'
import type { Density, Route, ThemeMode } from './lib'
import { buildTheme } from './theme'
import { Dashboard } from './pages/Dashboard'
import { Projects } from './pages/Projects'
import { Team, seedTeam } from './pages/Team'
import type { TeamMember } from './pages/Team'
import { Settings } from './pages/Settings'
import type { NotificationPrefs, Profile } from './pages/Settings'
import './app.css'

const NAV_ITEMS: MenuProps['items'] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'projects', label: 'Projects' },
  { key: 'team', label: 'Team' },
  { key: 'settings', label: 'Settings' }
]

const ROUTE_TITLES: Record<Route, string> = { dashboard: 'Dashboard', projects: 'Projects', team: 'Team', settings: 'Settings' }

const isRoute = (key: string): key is Route => key === 'dashboard' || key === 'projects' || key === 'team' || key === 'settings'

export function App() {
  const [mode, setMode] = useState<ThemeMode>('system')
  const [density, setDensity] = useState<Density>('comfortable')
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const dark = mode === 'system' ? systemDark : mode === 'dark'
  const themeConfig = useMemo(() => buildTheme(dark, density), [dark, density])

  return (
    <ConfigProvider theme={themeConfig} componentSize={density === 'compact' ? 'small' : 'medium'}>
      <AntApp>
        <Shell dark={dark} mode={mode} setMode={setMode} density={density} setDensity={setDensity} />
      </AntApp>
    </ConfigProvider>
  )
}

interface ShellProps {
  dark: boolean
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
  density: Density
  setDensity: (density: Density) => void
}

function Shell({ dark, mode, setMode, density, setDensity }: ShellProps) {
  const [route, navigate] = useRoute()
  const isMobile = useMediaQuery('(max-width: 767px)')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)

  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map((p) => ({ ...p })))
  const [team, setTeam] = useState<TeamMember[]>(() => seedTeam(seedMembers))
  const [profile, setProfile] = useState<Profile>({ name: 'Ana Ríos', email: 'ana.rios@example.com' })
  const [notifications, setNotifications] = useState<NotificationPrefs>({
    email: true,
    mentions: true,
    digest: false,
    overBudget: true
  })

  useEffect(() => {
    document.title = `${ROUTE_TITLES[route]} · Fieldnote`
  }, [route])

  // The drawer is only meaningful on narrow screens.
  useEffect(() => {
    if (!isMobile) setDrawerOpen(false)
  }, [isMobile])

  const onSelect: MenuProps['onClick'] = ({ key }) => {
    if (isRoute(key)) navigate(key)
    setDrawerOpen(false)
  }

  return (
    <Layout className="shell">
      <a className="skip-link" href="#main">Skip to main content</a>
      <Layout.Header className="shell-header">
        {isMobile && (
          <Button
            ref={menuButton}
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            Menu
          </Button>
        )}
        <Typography.Text strong className="brand" style={{ fontSize: 20 }}>
          Fieldnote
        </Typography.Text>
        {!isMobile && (
          <nav className="shell-nav" aria-label="Primary">
            <Menu mode="horizontal" items={NAV_ITEMS} selectedKeys={[route]} onClick={onSelect} />
          </nav>
        )}
        <div className="header-actions">
          <Typography.Text id="theme-toggle-label" className="theme-label">Dark theme</Typography.Text>
          <Switch
            aria-labelledby="theme-toggle-label"
            checked={dark}
            onChange={(checked) => setMode(checked ? 'dark' : 'light')}
          />
        </div>
      </Layout.Header>

      <Drawer
        title="Navigation"
        placement="left"
        size={280}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        keyboard
        focusable={{ trap: true, focusTriggerAfterClose: true }}
        afterOpenChange={(open) => {
          if (!open) menuButton.current?.focus()
        }}
      >
        <nav aria-label="Primary">
          <Menu mode="inline" items={NAV_ITEMS} selectedKeys={[route]} onClick={onSelect} />
        </nav>
      </Drawer>

      <Layout.Content id="main" tabIndex={-1} style={{ padding: isMobile ? 16 : 24, outline: 'none' }}>
        <div className="page">
          {route === 'dashboard' && <Dashboard projects={projects} />}
          {route === 'projects' && <Projects projects={projects} setProjects={setProjects} />}
          {route === 'team' && <Team team={team} setTeam={setTeam} projects={projects} />}
          {route === 'settings' && (
            <Settings
              mode={mode}
              setMode={setMode}
              density={density}
              setDensity={setDensity}
              profile={profile}
              setProfile={setProfile}
              notifications={notifications}
              setNotifications={setNotifications}
            />
          )}
        </div>
      </Layout.Content>
    </Layout>
  )
}
