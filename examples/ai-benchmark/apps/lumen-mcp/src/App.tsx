import './lumen'
import './app.css'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { ToastProvider } from '@santi020k/lumen-react'
import {
  activity as seedActivity,
  members as seedMembers,
  projects as seedProjects,
  type Project
} from './data'
import { AppShell } from './components/AppShell'
import type { ProjectDraft } from './components/ProjectFormDialog'
import { useHashRoute } from './lib/useHashRoute'
import { DashboardPage } from './pages/DashboardPage'
import { ProjectsPage } from './pages/ProjectsPage'
import { SettingsPage } from './pages/SettingsPage'

export type ThemePreference = 'light' | 'dark' | 'system'
export type Density = 'comfortable' | 'compact'

const darkQuery = '(prefers-color-scheme: dark)'

const subscribeToSystemTheme = (onChange: () => void) => {
  const media = window.matchMedia(darkQuery)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

const useSystemPrefersDark = (): boolean =>
  useSyncExternalStore(
    subscribeToSystemTheme,
    () => window.matchMedia(darkQuery).matches,
    () => false
  )

const pageTitles = { dashboard: 'Dashboard', projects: 'Projects', settings: 'Settings' } as const

export function App() {
  const route = useHashRoute()
  const systemPrefersDark = useSystemPrefersDark()
  const [themePreference, setThemePreference] = useState<ThemePreference>('system')
  const [density, setDensity] = useState<Density>('comfortable')
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map((project) => ({ ...project })))
  const [members] = useState(() => seedMembers.map((member) => ({ ...member })))
  const [activity] = useState(() => seedActivity.map((item) => ({ ...item })))

  const resolvedTheme = themePreference === 'system' ? (systemPrefersDark ? 'dark' : 'light') : themePreference
  const isDark = resolvedTheme === 'dark'

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme
  }, [resolvedTheme])

  useEffect(() => {
    document.documentElement.dataset.density = density
  }, [density])

  useEffect(() => {
    document.title = `${pageTitles[route]} · Fieldnote`
  }, [route])

  const createProject = (draft: ProjectDraft) => {
    const id = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `p-${Date.now()}`
    setProjects((current) => [...current, { ...draft, id, progress: 0, spent: 0 }])
  }

  const updateProject = (id: string, draft: ProjectDraft) => {
    setProjects((current) => current.map((project) => (project.id === id ? { ...project, ...draft } : project)))
  }

  const deleteProject = (id: string) => {
    setProjects((current) => current.filter((project) => project.id !== id))
  }

  return (
    <ToastProvider maxCount={4} placement="bottom-right">
      <AppShell
        isDark={isDark}
        onToggleTheme={() => setThemePreference(isDark ? 'light' : 'dark')}
        route={route}
      >
        {route === 'dashboard' && (
          <DashboardPage activity={activity} density={density} members={members} projects={projects} />
        )}
        {route === 'projects' && (
          <ProjectsPage
            density={density}
            members={members}
            onCreate={createProject}
            onDelete={deleteProject}
            onUpdate={updateProject}
            projects={projects}
          />
        )}
        {route === 'settings' && (
          <SettingsPage
            density={density}
            onDensityChange={setDensity}
            onThemeChange={setThemePreference}
            theme={themePreference}
          />
        )}
      </AppShell>
    </ToastProvider>
  )
}
