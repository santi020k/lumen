import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { activity as seedActivity, members, projects as seedProjects, type Project } from './data'
import { AppHeader, NAV_ITEMS } from './components/AppHeader'
import { ToastProvider } from './components/Toast'
import { useHashRoute } from './hooks/useHashRoute'
import { useMediaQuery } from './hooks/useMediaQuery'
import { Dashboard } from './pages/Dashboard'
import { Projects } from './pages/Projects'
import { Settings } from './pages/Settings'
import type { Density, NotificationSettings, Profile, ProjectDraft, ResolvedTheme, ThemePreference } from './types'

function createId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function App() {
  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  )
}

function AppShell() {
  const route = useHashRoute()
  const mainRef = useRef<HTMLElement>(null)

  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map((project) => ({ ...project })))
  const [activity] = useState(() => seedActivity.map((item) => ({ ...item })))
  const [themePreference, setThemePreference] = useState<ThemePreference>('system')
  const [density, setDensity] = useState<Density>('comfortable')
  const [profile, setProfile] = useState<Profile>({ name: 'Ana Ríos', email: 'ana.rios@fieldnote.app' })
  const [notifications, setNotifications] = useState<NotificationSettings>({
    mentions: true,
    statusChanges: true,
    budgetAlerts: true,
    dueReminders: false,
    weeklyDigest: false
  })

  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const resolvedTheme: ResolvedTheme = themePreference === 'system' ? (prefersDark ? 'dark' : 'light') : themePreference

  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = resolvedTheme
    root.style.colorScheme = resolvedTheme
  }, [resolvedTheme])

  useLayoutEffect(() => {
    document.documentElement.dataset.density = density
  }, [density])

  useEffect(() => {
    const label = NAV_ITEMS.find((item) => item.route === route)?.label ?? 'Dashboard'
    document.title = `${label} · Fieldnote`
  }, [route])

  function createProject(draft: ProjectDraft) {
    const project: Project = {
      id: createId(),
      ...draft,
      progress: draft.status === 'done' ? 100 : 0,
      spent: 0
    }
    setProjects((current) => [...current, project])
  }

  function updateProject(id: string, draft: ProjectDraft) {
    setProjects((current) =>
      current.map((project) =>
        project.id === id
          ? { ...project, ...draft, progress: draft.status === 'done' ? 100 : project.progress }
          : project
      )
    )
  }

  function deleteProject(id: string) {
    setProjects((current) => current.filter((project) => project.id !== id))
  }

  return (
    <div className="app">
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault()
          mainRef.current?.focus()
        }}
      >
        Skip to content
      </a>
      <AppHeader
        route={route}
        theme={resolvedTheme}
        onToggleTheme={() => setThemePreference(resolvedTheme === 'dark' ? 'light' : 'dark')}
      />
      <main id="main" ref={mainRef} className="main" tabIndex={-1}>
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
        {route === 'settings' ? (
          <Settings
            profile={profile}
            onSaveProfile={setProfile}
            notifications={notifications}
            onChangeNotification={(key, value) => setNotifications((current) => ({ ...current, [key]: value }))}
            themePreference={themePreference}
            resolvedTheme={resolvedTheme}
            onChangeTheme={setThemePreference}
            density={density}
            onChangeDensity={setDensity}
          />
        ) : null}
      </main>
    </div>
  )
}
