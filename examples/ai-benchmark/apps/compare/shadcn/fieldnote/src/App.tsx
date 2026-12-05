import { useEffect, useState } from 'react'

import { AppHeader } from '@/components/app-header'
import { DashboardPage } from '@/components/dashboard-page'
import type { ProjectInput } from '@/components/project-form-dialog'
import { ProjectsPage } from '@/components/projects-page'
import { type NotificationSettings, type Profile, SettingsPage } from '@/components/settings-page'
import { Button } from '@/components/ui/button'
import { Toaster, toast } from '@/components/ui/toast'
import { activity as seedActivity, members, type Project, projects as seedProjects } from '@/data'
import { type Density, DensityContext } from '@/hooks/use-density'
import { routeLabels, useHashRoute } from '@/hooks/use-hash-route'
import { useTheme } from '@/hooks/use-theme'

function createId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function App() {
  const route = useHashRoute()
  const { preference, resolved, setPreference } = useTheme()
  const [density, setDensity] = useState<Density>('comfortable')
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map((project) => ({ ...project })))
  const [activity] = useState(() => seedActivity.map((item) => ({ ...item })))
  const [profile, setProfile] = useState<Profile>({ name: 'Ana Ríos', email: 'ana@fieldnote.app' })
  const [notifications, setNotifications] = useState<NotificationSettings>({
    mentions: true,
    statusChanges: true,
    budgetAlerts: true,
    weeklyDigest: false,
    productUpdates: false
  })

  useEffect(() => {
    document.title = `${routeLabels[route]} · Fieldnote`
  }, [route])

  function createProject(input: ProjectInput) {
    setProjects((current) => [...current, { id: createId(), progress: 0, spent: 0, ...input }])
    toast.add({ title: 'Project created', description: `${input.name} was added.`, type: 'success' })
  }

  function updateProject(id: string, input: ProjectInput) {
    setProjects((current) => current.map((project) => (project.id === id ? { ...project, ...input } : project)))
    toast.add({ title: 'Project updated', description: `${input.name} was saved.`, type: 'success' })
  }

  function deleteProject(id: string) {
    const target = projects.find((project) => project.id === id)
    setProjects((current) => current.filter((project) => project.id !== id))
    toast.add({
      title: 'Project deleted',
      description: target ? `${target.name} was removed.` : undefined,
      type: 'success'
    })
  }

  return (
    <DensityContext value={density}>
      <Toaster>
        <div className="app-shell" data-density={density}>
          <Button
            nativeButton={false}
            render={<a href="#main-content" />}
            className="fixed top-2 left-2 z-50 -translate-y-16 focus-visible:translate-y-0"
            onClick={(event) => {
              event.preventDefault()
              document.getElementById('main-content')?.focus()
            }}
          >
            Skip to content
          </Button>
          <AppHeader
            route={route}
            theme={resolved}
            onToggleTheme={() => setPreference(resolved === 'dark' ? 'light' : 'dark')}
          />
          <main id="main-content" tabIndex={-1} className="app-container flex-1 outline-none">
            {route === 'dashboard' && <DashboardPage projects={projects} members={members} activity={activity} />}
            {route === 'projects' && (
              <ProjectsPage
                projects={projects}
                members={members}
                onCreate={createProject}
                onUpdate={updateProject}
                onDelete={deleteProject}
              />
            )}
            {route === 'settings' && (
              <SettingsPage
                profile={profile}
                onProfileChange={setProfile}
                notifications={notifications}
                onNotificationsChange={setNotifications}
                theme={preference}
                onThemeChange={setPreference}
                onDensityChange={setDensity}
              />
            )}
          </main>
        </div>
      </Toaster>
    </DensityContext>
  )
}
