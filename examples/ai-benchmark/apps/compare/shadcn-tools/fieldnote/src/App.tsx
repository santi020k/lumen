import { useState } from 'react'

import { AppHeader } from '@/components/app-header'
import { Toaster } from '@/components/ui/toast'
import { activity as seedActivity, members, projects as seedProjects, type Project } from '@/data'
import { useHashRoute } from '@/hooks/use-hash-route'
import { useTheme } from '@/hooks/use-theme'
import { Dashboard } from '@/pages/dashboard'
import type { ProjectFormValues } from '@/pages/project-form-dialog'
import { Projects } from '@/pages/projects'
import { Settings, type Density, type NotificationSettings, type Profile } from '@/pages/settings'

let nextProjectNumber = seedProjects.length + 1

export function App() {
  const route = useHashRoute()
  const { preference, resolved, setPreference } = useTheme()
  const [density, setDensity] = useState<Density>('comfortable')
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map((p) => ({ ...p })))
  const [profile, setProfile] = useState<Profile>({ name: 'Ana Ríos', email: 'ana.rios@example.com' })
  const [notifications, setNotifications] = useState<NotificationSettings>({
    statusChanges: true,
    mentions: true,
    budgetAlerts: true,
    dueReminders: false,
    weeklyDigest: false
  })

  const compact = density === 'compact'

  const createProject = (values: ProjectFormValues) => {
    const id = `p${nextProjectNumber++}`
    setProjects((prev) => [...prev, { id, ...values, progress: 0, spent: 0 }])
  }

  const updateProject = (id: string, values: ProjectFormValues) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...values } : p)))
  }

  const deleteProject = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id))
  }

  return (
    <Toaster>
      <div className="app-shell" data-density={density}>
        <a
          href="#main-content"
          className="sr-only rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
        >
          Skip to content
        </a>
        <AppHeader
          route={route}
          theme={resolved}
          onToggleTheme={() => setPreference(resolved === 'dark' ? 'light' : 'dark')}
        />
        <main id="main-content" tabIndex={-1} className="app-container app-main outline-none">
          {route === 'dashboard' && (
            <Dashboard projects={projects} members={members} activity={seedActivity} compact={compact} />
          )}
          {route === 'projects' && (
            <Projects
              projects={projects}
              members={members}
              compact={compact}
              onCreate={createProject}
              onUpdate={updateProject}
              onDelete={deleteProject}
            />
          )}
          {route === 'settings' && (
            <Settings
              compact={compact}
              profile={profile}
              onProfileChange={setProfile}
              notifications={notifications}
              onNotificationsChange={setNotifications}
              theme={preference}
              onThemeChange={setPreference}
              density={density}
              onDensityChange={setDensity}
            />
          )}
        </main>
        <footer className="app-container border-t py-4 text-xs text-muted-foreground">
          Fieldnote · data is kept in memory and resets on reload.
        </footer>
      </div>
    </Toaster>
  )
}
