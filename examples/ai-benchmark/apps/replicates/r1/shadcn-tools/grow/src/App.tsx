import { useEffect, useState } from 'react'
import { projects as seedProjects, type Project } from '@/data'
import { AppShell, type Page } from '@/components/app-shell'
import { Dashboard } from '@/components/dashboard'
import { Projects } from '@/components/projects'
import { Team } from '@/components/team'
import { Settings } from '@/components/settings'
import { Toaster } from '@/components/ui/toast'
import { PreferencesProvider } from '@/lib/preferences'

function pageFromHash(): Page {
  const hash = window.location.hash.replace('#/', '').replace('#', '')
  return hash === 'projects' || hash === 'team' || hash === 'settings' ? hash : 'dashboard'
}

export function App() {
  const [page, setPage] = useState<Page>(pageFromHash)
  const [projects, setProjects] = useState<Project[]>(() => [...seedProjects])

  useEffect(() => {
    const onHashChange = () => setPage(pageFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    const titles: Record<Page, string> = { dashboard: 'Dashboard', projects: 'Projects', team: 'Team', settings: 'Settings' }
    document.title = `${titles[page]} · Fieldnote`
  }, [page])

  const navigate = (next: Page) => {
    window.location.hash = `/${next}`
    setPage(next)
  }

  return (
    <PreferencesProvider>
      <Toaster>
        <AppShell page={page} onNavigate={navigate}>
          {page === 'dashboard' && <Dashboard projects={projects} />}
          {page === 'projects' && <Projects projects={projects} onChange={setProjects} />}
          {page === 'team' && <Team projects={projects} />}
          {page === 'settings' && <Settings />}
        </AppShell>
      </Toaster>
    </PreferencesProvider>
  )
}
