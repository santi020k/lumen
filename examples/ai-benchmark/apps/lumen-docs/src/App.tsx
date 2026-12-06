import { ToastProvider } from '@santi020k/lumen-react'
import { useEffect, useState } from 'react'
import { AppShell } from './components/AppShell'
import type { ProjectDraft } from './components/ProjectDialog'
import {
  type Activity,
  activity as seedActivity,
  members as seedMembers,
  type Project,
  projects as seedProjects
} from './data'
import { type Density, type ThemePreference, useDocumentAppearance, useResolvedTheme } from './lib/preferences'
import { useHashRoute } from './lib/routes'
import { Dashboard } from './pages/Dashboard'
import { Projects } from './pages/Projects'
import { type NotificationSettings, type Profile, Settings } from './pages/Settings'

const pageTitles = {
  dashboard: 'Dashboard',
  projects: 'Projects',
  settings: 'Settings'
} as const

const createProjectId = (existing: readonly Project[]): string => {
  const used = new Set(existing.map(project => project.id))
  let index = existing.length + 1

  while (used.has(`p${index}`)) index += 1

  return `p${index}`
}

const useNow = (intervalMs: number): number => {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs)

    return () => window.clearInterval(timer)
  }, [intervalMs])

  return now
}

export function App() {
  const route = useHashRoute()
  const now = useNow(60_000)
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map(project => ({ ...project })))
  const [activity] = useState<Activity[]>(() => seedActivity.map(item => ({ ...item })))
  const [themePreference, setThemePreference] = useState<ThemePreference>('system')
  const [density, setDensity] = useState<Density>('comfortable')
  const [profile, setProfile] = useState<Profile>({ email: 'ana.rios@fieldnote.app', name: 'Ana Ríos' })
  const [notifications, setNotifications] = useState<NotificationSettings>({
    budgetAlerts: true,
    deadlineReminders: true,
    mentions: true,
    productNews: false,
    weeklyDigest: false
  })

  const resolvedTheme = useResolvedTheme(themePreference)

  useDocumentAppearance(resolvedTheme, density)

  useEffect(() => {
    document.title = `${pageTitles[route]} · Fieldnote`
    window.scrollTo({ top: 0 })
  }, [route])

  const createProject = (draft: ProjectDraft) => {
    setProjects(current => [...current, { ...draft, id: createProjectId(current), progress: 0, spent: 0 }])
  }

  const updateProject = (projectId: string, draft: ProjectDraft) => {
    setProjects(current => current.map(project => (project.id === projectId ? { ...project, ...draft } : project)))
  }

  const deleteProject = (projectId: string) => {
    setProjects(current => current.filter(project => project.id !== projectId))
  }

  return (
    <ToastProvider placement="bottom-right">
      <AppShell
        isDark={resolvedTheme === 'dark'}
        onToggleTheme={() => setThemePreference(resolvedTheme === 'dark' ? 'light' : 'dark')}
        route={route}
      >
        {route === 'dashboard' && (
          <Dashboard activity={activity} density={density} members={seedMembers} now={now} projects={projects} />
        )}
        {route === 'projects' && (
          <Projects
            members={seedMembers}
            onCreate={createProject}
            onDelete={deleteProject}
            onUpdate={updateProject}
            projects={projects}
          />
        )}
        {route === 'settings' && (
          <Settings
            density={density}
            notifications={notifications}
            onDensityChange={setDensity}
            onNotificationsChange={setNotifications}
            onProfileChange={setProfile}
            onThemeChange={setThemePreference}
            profile={profile}
            theme={themePreference}
          />
        )}
      </AppShell>
    </ToastProvider>
  )
}
