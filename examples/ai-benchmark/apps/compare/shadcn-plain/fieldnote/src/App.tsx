import { useEffect, useState } from 'react'
import { activity as seedActivity, members, projects as seedProjects, type Project } from '@/data'
import { buttonVariants } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { AppHeader } from '@/components/app-header'
import { DashboardPage } from '@/components/dashboard-page'
import { PreferencesProvider, usePreferences } from '@/components/preferences'
import type { ProjectFormValues } from '@/components/project-form-dialog'
import { ProjectsPage } from '@/components/projects-page'
import { SettingsPage } from '@/components/settings-page'
import { cn } from '@/lib/utils'
import { routes, useHashRoute } from '@/lib/use-hash-route'

function createId(): string {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function Shell() {
  const route = useHashRoute()
  const { resolvedTheme } = usePreferences()
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map((p) => ({ ...p })))

  useEffect(() => {
    const label = routes.find((r) => r.id === route)?.label ?? 'Dashboard'
    document.title = `${label} · Fieldnote`
  }, [route])

  const createProject = (values: ProjectFormValues) => {
    setProjects((prev) => [...prev, { id: createId(), progress: 0, spent: 0, ...values }])
  }

  const updateProject = (id: string, values: ProjectFormValues) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...values } : p)))
  }

  const deleteProject = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id))
  }

  return (
    <div className="app-shell">
      <a
        href="#main"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('main')?.focus()
        }}
        className={cn(
          buttonVariants({ variant: 'default' }),
          'sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50'
        )}
      >
        Skip to main content
      </a>
      <AppHeader route={route} />
      <main id="main" tabIndex={-1} className="app-main app-container outline-none">
        {route === 'dashboard' && <DashboardPage projects={projects} members={members} activity={seedActivity} />}
        {route === 'projects' && (
          <ProjectsPage
            projects={projects}
            members={members}
            onCreate={createProject}
            onUpdate={updateProject}
            onDelete={deleteProject}
          />
        )}
        {route === 'settings' && <SettingsPage />}
      </main>
      <Toaster theme={resolvedTheme} position="bottom-right" closeButton />
    </div>
  )
}

export function App() {
  return (
    <PreferencesProvider>
      <Shell />
    </PreferencesProvider>
  )
}
