import { useEffect, useState } from 'react'

import { activity, members, projects as seedProjects, type Project } from '@/data'
import { AppShell, type Route } from '@/components/app-shell'
import { Dashboard } from '@/components/dashboard'
import type { ProjectInput } from '@/components/project-dialog'
import { Projects } from '@/components/projects'
import { Settings } from '@/components/settings'
import { Toaster } from '@/components/ui/toast'
import { PrefsProvider } from '@/lib/prefs'

function parseRoute(hash: string): Route {
  const id = hash.replace(/^#\/?/, '')
  return id === 'projects' || id === 'settings' ? id : 'dashboard'
}

const titles: Record<Route, string> = {
  dashboard: 'Dashboard',
  projects: 'Projects',
  settings: 'Settings'
}

export function App() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash))
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map(p => ({ ...p })))

  useEffect(() => {
    const onHash = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    document.title = `${titles[route]} · Fieldnote`
  }, [route])

  function create(input: ProjectInput) {
    setProjects(prev => [...prev, { ...input, id: `p${Date.now()}`, progress: 0, spent: 0 }])
  }

  function update(id: string, input: ProjectInput) {
    setProjects(prev => prev.map(p => (p.id === id ? { ...p, ...input } : p)))
  }

  function remove(id: string) {
    setProjects(prev => prev.filter(p => p.id !== id))
  }

  return (
    <PrefsProvider>
      <Toaster>
        <AppShell route={route}>
          {route === 'dashboard' && <Dashboard projects={projects} members={members} activity={activity} />}
          {route === 'projects' && (
            <Projects projects={projects} members={members} onCreate={create} onUpdate={update} onDelete={remove} />
          )}
          {route === 'settings' && <Settings />}
        </AppShell>
      </Toaster>
    </PrefsProvider>
  )
}
