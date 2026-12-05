import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { App as AntApp, Button, ConfigProvider, Drawer, Grid, Layout, Menu, Switch, Typography } from 'antd'
import type { MenuProps } from 'antd'
import { activity as seedActivity, members, projects as seedProjects } from './data'
import type { Project } from './data'
import { LogoMark, MenuIcon } from './components/Icons'
import { ROUTES, useHashRoute, useSystemPrefersDark } from './hooks'
import type { Route } from './hooks'
import { DashboardPage } from './pages/DashboardPage'
import { ProjectsPage } from './pages/ProjectsPage'
import { SettingsPage } from './pages/SettingsPage'
import type { NotificationPrefs, Profile } from './pages/SettingsPage'
import { TeamPage } from './pages/TeamPage'
import { buildTeam } from './lib/team'
import type { TeamMember } from './lib/team'
import { buildTheme } from './theme'
import type { Density, ThemeMode } from './theme'
import './styles.css'

const NAV_ITEMS: MenuProps['items'] = ROUTES.map(({ key, label }) => ({ key, label }))

const isRouteKey = (key: string): key is Route => ROUTES.some((route) => route.key === key)

const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  dueSoon: true,
  budgetAlerts: true,
  statusChanges: false,
  weeklyDigest: true
}

interface ShellProps {
  isDark: boolean
  themeMode: ThemeMode
  onThemeModeChange: (mode: ThemeMode) => void
  density: Density
  onDensityChange: (density: Density) => void
}

function Shell({ isDark, themeMode, onThemeModeChange, density, onDensityChange }: ShellProps) {
  const [route, navigate] = useHashRoute()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map((project) => ({ ...project })))
  const [team, setTeam] = useState<TeamMember[]>(() => buildTeam(members))
  const [profile, setProfile] = useState<Profile>({ name: 'Ana Ríos', email: 'ana.rios@fieldnote.app' })
  const [notifications, setNotifications] = useState<NotificationPrefs>(DEFAULT_NOTIFICATIONS)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const screens = Grid.useBreakpoint()

  // The drawer only exists for narrow viewports; close it if the window grows past 768px.
  useEffect(() => {
    if (screens.md) setDrawerOpen(false)
  }, [screens.md])

  useEffect(() => {
    const label = ROUTES.find((item) => item.key === route)?.label ?? 'Dashboard'
    document.title = `${label} · Fieldnote`
  }, [route])

  const handleNavClick: MenuProps['onClick'] = ({ key }) => {
    if (isRouteKey(key)) navigate(key)
    setDrawerOpen(false)
  }

  const skipToContent = () => {
    document.getElementById('main-content')?.focus()
  }

  const createProject = useCallback((project: Project) => setProjects((list) => [project, ...list]), [])
  const updateProject = useCallback(
    (project: Project) => setProjects((list) => list.map((item) => (item.id === project.id ? project : item))),
    []
  )
  const deleteProject = useCallback((id: string) => setProjects((list) => list.filter((item) => item.id !== id)), [])
  const inviteMember = useCallback((member: TeamMember) => setTeam((list) => [member, ...list]), [])
  const updateMember = useCallback(
    (member: TeamMember) => setTeam((list) => list.map((item) => (item.id === member.id ? member : item))),
    []
  )
  const removeMember = useCallback((id: string) => setTeam((list) => list.filter((item) => item.id !== id)), [])

  return (
    <Layout className={`fn-layout fn-density-${density}`}>
      <Layout.Header className="fn-header">
        <Button className="fn-skip-link" onClick={skipToContent}>
          Skip to main content
        </Button>
        <div className="fn-header-inner">
          <Button
            ref={menuButtonRef}
            className="fn-menu-button"
            icon={<MenuIcon />}
            aria-label="Open navigation menu"
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          />
          <div className="fn-brand">
            <Typography.Text className="fn-brand-mark" aria-hidden="true">
              <LogoMark />
            </Typography.Text>
            <Typography.Text strong className="fn-brand-name">
              Fieldnote
            </Typography.Text>
          </div>
          <nav className="fn-nav-desktop" aria-label="Main navigation">
            <Menu mode="horizontal" selectedKeys={[route]} items={NAV_ITEMS} onClick={handleNavClick} disabledOverflow />
          </nav>
          <div className="fn-header-actions">
            <Typography.Text className="fn-theme-label" aria-hidden="true">
              Dark mode
            </Typography.Text>
            <Switch
              aria-label="Dark mode"
              checked={isDark}
              onChange={(checked) => onThemeModeChange(checked ? 'dark' : 'light')}
            />
          </div>
        </div>
      </Layout.Header>

      <Drawer
        title="Fieldnote"
        placement="left"
        size={288}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        focusable={{ trap: true, focusTriggerAfterClose: true }}
        afterOpenChange={(open) => {
          if (!open) menuButtonRef.current?.focus()
        }}
        styles={{ body: { padding: 8 } }}
      >
        <nav aria-label="Main navigation">
          <Menu mode="inline" selectedKeys={[route]} items={NAV_ITEMS} onClick={handleNavClick} className="fn-drawer-menu" />
        </nav>
      </Drawer>

      <Layout.Content id="main-content" className="fn-main" tabIndex={-1}>
        <div className="fn-container">
          {route === 'dashboard' && <DashboardPage projects={projects} members={members} activity={seedActivity} onNavigate={navigate} />}
          {route === 'projects' && (
            <ProjectsPage
              projects={projects}
              members={members}
              onCreate={createProject}
              onUpdate={updateProject}
              onDelete={deleteProject}
            />
          )}
          {route === 'team' && (
            <TeamPage
              team={team}
              projects={projects}
              onInvite={inviteMember}
              onUpdate={updateMember}
              onRemove={removeMember}
            />
          )}
          {route === 'settings' && (
            <SettingsPage
              profile={profile}
              onProfileSave={setProfile}
              notifications={notifications}
              onNotificationsChange={setNotifications}
              themeMode={themeMode}
              onThemeModeChange={onThemeModeChange}
              density={density}
              onDensityChange={onDensityChange}
            />
          )}
        </div>
      </Layout.Content>

      <Layout.Footer className="fn-footer">
        <Typography.Text type="secondary">Fieldnote · data is kept in memory for this session only</Typography.Text>
      </Layout.Footer>
    </Layout>
  )
}

export function App() {
  const [themeMode, setThemeMode] = useState<ThemeMode>('system')
  const [density, setDensity] = useState<Density>('comfortable')
  const systemDark = useSystemPrefersDark()
  const isDark = themeMode === 'dark' || (themeMode === 'system' && systemDark)
  const themeConfig = useMemo(() => buildTheme(isDark, density), [isDark, density])

  useEffect(() => {
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light'
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
  }, [isDark])

  return (
    <ConfigProvider theme={themeConfig}>
      <AntApp>
        <Shell
          isDark={isDark}
          themeMode={themeMode}
          onThemeModeChange={setThemeMode}
          density={density}
          onDensityChange={setDensity}
        />
      </AntApp>
    </ConfigProvider>
  )
}
