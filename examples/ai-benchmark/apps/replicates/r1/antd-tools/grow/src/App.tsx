import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { App as AntApp, Button, ConfigProvider, Drawer, Layout, Menu, theme } from 'antd'
import type { MenuProps, ThemeConfig } from 'antd'
import { projects as seedProjects, type Project } from './data'
import { isView, views, type Density, type ThemeMode, type View } from './lib'
import { Dashboard } from './components/Dashboard'
import { Projects } from './components/Projects'
import { Settings } from './components/Settings'
import { Team, seedTeam, type TeamMember } from './components/Team'
import './styles.css'

const subscribeQuery = (query: string) => (cb: () => void) => {
  const mq = window.matchMedia(query)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    subscribeQuery(query),
    () => window.matchMedia(query).matches,
    () => false
  )
}

const readHash = (): View => {
  const h = window.location.hash.replace(/^#\/?/, '')
  return isView(h) ? h : 'dashboard'
}

function useHashView(): [View, (v: View) => void] {
  const [view, setView] = useState<View>(readHash)
  useEffect(() => {
    const onHash = () => setView(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return [view, (v) => { window.location.hash = `/${v}` }]
}

// Colour overrides so secondary text, placeholders and primary buttons meet WCAG 2.2 AA (4.5:1).
const lightTokens: ThemeConfig['token'] = {
  colorPrimary: '#0958d9',
  colorTextSecondary: '#434343',
  colorTextTertiary: '#595959',
  colorTextDescription: '#595959',
  colorTextPlaceholder: '#6b6b6b'
}
const darkTokens: ThemeConfig['token'] = {
  colorPrimary: '#69b1ff',
  colorTextLightSolid: '#000000',
  colorTextSecondary: '#d9d9d9',
  colorTextTertiary: '#a6a6a6',
  colorTextDescription: '#a6a6a6',
  colorTextPlaceholder: '#8c8c8c'
}

interface ShellProps {
  isDark: boolean
  themeMode: ThemeMode
  setThemeMode: (m: ThemeMode) => void
  density: Density
  setDensity: (d: Density) => void
}

function Shell({ isDark, themeMode, setThemeMode, density, setDensity }: ShellProps) {
  const { token } = theme.useToken()
  const [view, go] = useHashView()
  const [projects, setProjects] = useState<Project[]>(seedProjects)
  const [team, setTeam] = useState<TeamMember[]>(seedTeam)
  const isMobile = useMedia('(max-width: 767.98px)')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isMobile) setDrawerOpen(false)
  }, [isMobile])

  useEffect(() => {
    const label = views.find((v) => v.key === view)?.label ?? ''
    document.title = `${label} · Fieldnote`
  }, [view])

  const items: MenuProps['items'] = views.map((v) => ({ key: v.key, label: v.label }))
  const onNav: MenuProps['onClick'] = ({ key }) => {
    if (isView(key)) go(key)
    setDrawerOpen(false)
  }

  const toggleTheme = () => setThemeMode(isDark ? 'light' : 'dark')

  return (
    <Layout style={{ minHeight: '100vh' }} data-density={density}>
      <a className="skip-link" href="#main">Skip to content</a>
      <Layout.Header
        className="app-header"
        style={{ background: token.colorBgContainer, borderBottom: `1px solid ${token.colorBorderSecondary}` }}
      >
        <p className="brand">Fieldnote</p>
        {!isMobile && (
          <nav className="header-nav" aria-label="Primary">
            <Menu
              mode="horizontal"
              items={items}
              selectedKeys={[view]}
              onClick={onNav}
              style={{ borderBottom: 0, background: 'transparent' }}
            />
          </nav>
        )}
        <div className="header-actions">
          <Button aria-pressed={isDark} onClick={toggleTheme}>
            {isDark ? 'Light mode' : 'Dark mode'}
          </Button>
          {isMobile && (
            <Button
              ref={menuButton}
              aria-label="Open navigation menu"
              aria-haspopup="dialog"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              Menu
            </Button>
          )}
        </div>
      </Layout.Header>

      <Drawer
        title="Navigation"
        placement="left"
        size={280}
        open={drawerOpen && isMobile}
        onClose={() => setDrawerOpen(false)}
        keyboard
        focusable={{ trap: true, focusTriggerAfterClose: true }}
        afterOpenChange={(open) => {
          if (!open) menuButton.current?.focus()
        }}
      >
        <nav aria-label="Primary mobile">
          <Menu mode="vertical" items={items} selectedKeys={[view]} onClick={onNav} style={{ borderInlineEnd: 0 }} />
        </nav>
      </Drawer>

      <Layout.Content id="main" tabIndex={-1}>
        {view === 'dashboard' && <Dashboard projects={projects} />}
        {view === 'projects' && <Projects projects={projects} setProjects={(fn) => setProjects(fn)} />}
        {view === 'team' && <Team projects={projects} team={team} setTeam={(fn) => setTeam(fn)} />}
        {view === 'settings' && (
          <Settings themeMode={themeMode} setThemeMode={setThemeMode} density={density} setDensity={setDensity} />
        )}
      </Layout.Content>
    </Layout>
  )
}

export function App() {
  const [themeMode, setThemeMode] = useState<ThemeMode>('light')
  const [density, setDensity] = useState<Density>('comfortable')
  const systemDark = useMedia('(prefers-color-scheme: dark)')
  const isDark = themeMode === 'system' ? systemDark : themeMode === 'dark'
  const compact = density === 'compact'

  useEffect(() => {
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light'
    document.documentElement.setAttribute('data-density', density)
  }, [isDark, density])

  return (
    <ConfigProvider
      componentSize={compact ? 'small' : 'medium'}
      theme={{
        algorithm: [isDark ? theme.darkAlgorithm : theme.defaultAlgorithm, ...(compact ? [theme.compactAlgorithm] : [])],
        token: isDark ? darkTokens : lightTokens
      }}
    >
      <AntApp>
        <Shell isDark={isDark} themeMode={themeMode} setThemeMode={setThemeMode} density={density} setDensity={setDensity} />
      </AntApp>
    </ConfigProvider>
  )
}
