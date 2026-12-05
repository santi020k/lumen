import { useCallback, useEffect, useRef, useState } from 'react'
import { AppHeader } from './components/AppHeader'
import { ToastProvider } from './components/Toast'
import { activity, members, projects as seedProjects, type Project } from './data'
import { useHashRoute } from './hooks/useHashRoute'
import { useMediaQuery } from './hooks/useMediaQuery'
import { Dashboard } from './pages/Dashboard'
import { Projects } from './pages/Projects'
import { Settings } from './pages/Settings'
import { Team } from './pages/Team'
import { createPendingMember, createSeedTeam } from './lib/team'
import type {
  AccessLevel,
  Density,
  InviteInput,
  NotificationKey,
  NotificationPrefs,
  Profile,
  ProjectInput,
  Route,
  TeamMember,
  ThemePreference
} from './types'
import './styles/global.css'

const ROUTE_TITLES: Record<Route, string> = {
  dashboard: 'Dashboard',
  projects: 'Projects',
  team: 'Team',
  settings: 'Settings'
}

function createProjectId(): string {
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function createMemberId(): string {
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function App() {
  const route = useHashRoute()
  const mainRef = useRef<HTMLElement>(null)

  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map((project) => ({ ...project })))
  const [team, setTeam] = useState<TeamMember[]>(() => createSeedTeam(members))
  const [themePreference, setThemePreference] = useState<ThemePreference>('system')
  const [density, setDensity] = useState<Density>('comfortable')
  const [profile, setProfile] = useState<Profile>({ name: 'Ana Ríos', email: 'ana.rios@fieldnote.app' })
  const [notifications, setNotifications] = useState<NotificationPrefs>({
    mentions: true,
    dueSoon: true,
    budget: true,
    statusChanges: false,
    weeklyDigest: false
  })

  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const resolvedTheme = themePreference === 'system' ? (prefersDark ? 'dark' : 'light') : themePreference

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = resolvedTheme
    root.style.colorScheme = resolvedTheme
  }, [resolvedTheme])

  useEffect(() => {
    document.documentElement.dataset.density = density
  }, [density])

  useEffect(() => {
    document.title = `${ROUTE_TITLES[route]} · Fieldnote`
  }, [route])

  const createProject = useCallback((input: ProjectInput) => {
    setProjects((current) => [...current, { ...input, id: createProjectId(), progress: 0, spent: 0 }])
  }, [])

  const updateProject = useCallback((id: string, input: ProjectInput) => {
    setProjects((current) => current.map((project) => (project.id === id ? { ...project, ...input } : project)))
  }, [])

  const deleteProject = useCallback((id: string) => {
    setProjects((current) => current.filter((project) => project.id !== id))
  }, [])

  const inviteMember = useCallback((input: InviteInput) => {
    setTeam((current) => [...current, createPendingMember(input, createMemberId())])
  }, [])

  const changeMemberAccess = useCallback((id: string, access: AccessLevel) => {
    setTeam((current) => current.map((member) => (member.id === id ? { ...member, access } : member)))
  }, [])

  const removeMember = useCallback((id: string) => {
    setTeam((current) => current.filter((member) => member.id !== id))
  }, [])

  const setNotification = useCallback((key: NotificationKey, value: boolean) => {
    setNotifications((current) => ({ ...current, [key]: value }))
  }, [])

  return (
    <ToastProvider>
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault()
          mainRef.current?.focus()
        }}
      >
        Skip to main content
      </a>
      <AppHeader
        route={route}
        theme={resolvedTheme}
        onToggleTheme={() => setThemePreference(resolvedTheme === 'dark' ? 'light' : 'dark')}
      />
      <main id="main" ref={mainRef} className="app-main" tabIndex={-1}>
        {route === 'dashboard' ? <Dashboard projects={projects} members={members} activity={activity} /> : null}
        {route === 'projects' ? (
          <Projects
            projects={projects}
            members={members}
            onCreate={createProject}
            onUpdate={updateProject}
            onDelete={deleteProject}
          />
        ) : null}
        {route === 'team' ? (
          <Team
            members={team}
            projects={projects}
            onInvite={inviteMember}
            onChangeAccess={changeMemberAccess}
            onRemove={removeMember}
          />
        ) : null}
        {route === 'settings' ? (
          <Settings
            profile={profile}
            onSaveProfile={setProfile}
            notifications={notifications}
            onNotificationChange={setNotification}
            theme={themePreference}
            onThemeChange={setThemePreference}
            density={density}
            onDensityChange={setDensity}
          />
        ) : null}
      </main>
    </ToastProvider>
  )
}
