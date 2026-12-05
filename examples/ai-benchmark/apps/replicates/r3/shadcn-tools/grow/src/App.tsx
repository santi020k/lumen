import { useEffect, useState } from 'react'

import { activity, members, projects as seedProjects, type Project } from '@/data'
import { AppShell, type Route } from '@/components/app-shell'
import { Dashboard } from '@/components/dashboard'
import type { ProjectInput } from '@/components/project-dialog'
import { Projects } from '@/components/projects'
import { Settings } from '@/components/settings'
import { Team, type AccessLevel, type InviteInput, type TeamMember } from '@/components/team'
import { Toaster } from '@/components/ui/toast'
import { PrefsProvider } from '@/lib/prefs'

function parseRoute(hash: string): Route {
  const id = hash.replace(/^#\/?/, '')
  return id === 'projects' || id === 'team' || id === 'settings' ? id : 'dashboard'
}

const titles: Record<Route, string> = {
  dashboard: 'Dashboard',
  projects: 'Projects',
  team: 'Team',
  settings: 'Settings'
}

export function App() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash))
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map(p => ({ ...p })))

  const [team, setTeam] = useState<TeamMember[]>(() =>
    members.map(m => ({ ...m, access: m.id === 'm1' ? 'admin' : 'editor', pending: false }))
  )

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

  function invite(input: InviteInput) {
    const local = input.email.split('@')[0] ?? input.email
    setTeam(prev => [
      ...prev,
      {
        id: `m${Date.now()}`,
        name: input.email,
        role: '',
        initials: local.slice(0, 2).toUpperCase(),
        access: input.access,
        pending: true
      }
    ])
  }

  function changeAccess(id: string, access: AccessLevel) {
    setTeam(prev => prev.map(m => (m.id === id ? { ...m, access } : m)))
  }

  function removeMember(id: string) {
    setTeam(prev => prev.filter(m => m.id !== id))
  }

  return (
    <PrefsProvider>
      <Toaster>
        <AppShell route={route}>
          {route === 'dashboard' && <Dashboard projects={projects} members={members} activity={activity} />}
          {route === 'projects' && (
            <Projects projects={projects} members={members} onCreate={create} onUpdate={update} onDelete={remove} />
          )}
          {route === 'team' && (
            <Team
              members={team}
              projects={projects}
              onInvite={invite}
              onChangeAccess={changeAccess}
              onRemove={removeMember}
            />
          )}
          {route === 'settings' && <Settings />}
        </AppShell>
      </Toaster>
    </PrefsProvider>
  )
}
