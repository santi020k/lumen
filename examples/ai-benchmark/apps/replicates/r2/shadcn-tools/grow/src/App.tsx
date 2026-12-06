import { useEffect, useState } from 'react'

import { projects as seedProjects, type Project } from '@/data'
import { AppHeader, type Page } from '@/components/app-header'
import { Toaster } from '@/components/ui/toast'
import { PreferencesProvider } from '@/lib/preferences'
import { DashboardPage } from '@/pages/dashboard'
import { ProjectsPage } from '@/pages/projects'
import { TeamPage, seedTeam, type TeamMember } from '@/pages/team'
import { SettingsPage } from '@/pages/settings'

function readPage(): Page {
  const hash = window.location.hash.replace(/^#\/?/, '')
  return hash === 'projects' || hash === 'team' || hash === 'settings' ? hash : 'dashboard'
}

export function App() {
  const [page, setPage] = useState<Page>(readPage)
  const [projects, setProjects] = useState<Project[]>(() => [...seedProjects])

  const [team, setTeam] = useState<TeamMember[]>(seedTeam)

  useEffect(() => {
    const onHashChange = () => {
      setPage(readPage())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    const titles: Record<Page, string> = { dashboard: 'Dashboard', projects: 'Projects', team: 'Team', settings: 'Settings' }
    document.title = `${titles[page]} · Fieldnote`
  }, [page])

  return (
    <PreferencesProvider>
      <Toaster>
        <a
          href="#main"
          onClick={event => {
            event.preventDefault()
            document.getElementById('main')?.focus()
          }}
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <AppHeader page={page} />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-6 outline-none in-data-[density=compact]:py-3">
          {page === 'dashboard' && <DashboardPage projects={projects} />}
          {page === 'projects' && <ProjectsPage projects={projects} onChange={setProjects} />}
          {page === 'team' && <TeamPage projects={projects} team={team} onChange={setTeam} />}
          {page === 'settings' && <SettingsPage />}
        </main>
      </Toaster>
    </PreferencesProvider>
  )
}
