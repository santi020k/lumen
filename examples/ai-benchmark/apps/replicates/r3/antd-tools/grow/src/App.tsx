import { useEffect, useMemo, useState } from 'react'
import { App as AntApp, ConfigProvider, theme } from 'antd'
import { members as seedMembers, projects as seedProjects } from './data'
import type { Project } from './data'
import { useMediaQuery, usePage } from './lib'
import type { Density, NotificationPrefs, Profile, ThemeMode } from './lib'
import { Shell } from './Shell'
import { Dashboard } from './Dashboard'
import { Projects } from './Projects'
import { Team } from './Team'
import type { TeamMember } from './Team'
import { Settings } from './Settings'
import './app.css'

function Themed({
  dark,
  density,
  children
}: {
  dark: boolean
  density: Density
  children: React.ReactNode
}) {
  // Tokens chosen so text and controls meet WCAG 2.2 AA in both themes.
  const config = useMemo(
    () => ({
      algorithm: [
        dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
        ...(density === 'compact' ? [theme.compactAlgorithm] : [])
      ],
      token: dark
        ? {
            colorPrimary: '#5ea6ff',
            colorTextLightSolid: '#0a0a0a',
            colorError: '#ff7875',
            colorTextDescription: 'rgba(255,255,255,0.72)',
            colorTextPlaceholder: 'rgba(255,255,255,0.58)'
          }
        : {
            colorPrimary: '#0958d9',
            colorError: '#cf1322',
            colorTextDescription: 'rgba(0,0,0,0.68)',
            colorTextPlaceholder: 'rgba(0,0,0,0.56)'
          }
    }),
    [dark, density]
  )

  return (
    <ConfigProvider theme={config}>
      <AntApp>{children}</AntApp>
    </ConfigProvider>
  )
}

export function App() {
  const [mode, setMode] = useState<ThemeMode>('light')
  const [density, setDensity] = useState<Density>('comfortable')
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const dark = mode === 'dark' || (mode === 'system' && systemDark)

  const [page, navigate] = usePage()
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map(p => ({ ...p })))
  const [team, setTeam] = useState<TeamMember[]>(() =>
    seedMembers.map((m, i): TeamMember => ({ ...m, access: i === 0 ? 'admin' : 'editor' }))
  )
  const [profile, setProfile] = useState<Profile>({ name: 'Ana Ríos', email: 'ana@fieldnote.example' })
  const [prefs, setPrefs] = useState<NotificationPrefs>({
    updates: true,
    budget: true,
    reminders: false,
    digest: false
  })

  useEffect(() => {
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  }, [dark])

  return (
    <Themed dark={dark} density={density}>
      <Shell
        page={page}
        onNavigate={navigate}
        dark={dark}
        onToggleDark={next => setMode(next ? 'dark' : 'light')}
        density={density}
      >
        {page === 'dashboard' && <Dashboard projects={projects} />}
        {page === 'projects' && <Projects projects={projects} setProjects={setProjects} />}
        {page === 'team' && <Team team={team} setTeam={setTeam} projects={projects} />}
        {page === 'settings' && (
          <Settings
            profile={profile}
            onProfile={setProfile}
            prefs={prefs}
            onPrefs={setPrefs}
            mode={mode}
            onMode={setMode}
            density={density}
            onDensity={setDensity}
          />
        )}
      </Shell>
    </Themed>
  )
}
