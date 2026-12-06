import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/700.css'
import './styles.css'
import { useMemo, useState, useSyncExternalStore } from 'react'
import Alert from '@mui/material/Alert'
import CssBaseline from '@mui/material/CssBaseline'
import Snackbar from '@mui/material/Snackbar'
import { ThemeProvider } from '@mui/material/styles'
import { members as seedMembers, projects as seedProjects, type Project } from './data'
import { AppShell, type Page } from './components/AppShell'
import type { ProjectInput } from './components/ProjectDialog'
import { Dashboard } from './pages/Dashboard'
import { Projects } from './pages/Projects'
import { Settings } from './pages/Settings'
import { Team, type AccessLevel, type TeamMember } from './pages/Team'
import { makeTheme, type Density } from './theme'

function subscribeHash(callback: () => void) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

function readPage(): Page {
  const hash = window.location.hash.replace(/^#\/?/, '')
  return hash === 'projects' || hash === 'team' || hash === 'settings' ? hash : 'dashboard'
}

export function App() {
  const [density, setDensity] = useState<Density>('comfortable')
  const theme = useMemo(() => makeTheme(density), [density])
  const page = useSyncExternalStore(subscribeHash, readPage, () => 'dashboard' as Page)

  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map(p => ({ ...p })))
  const [team, setTeam] = useState<TeamMember[]>(() =>
    seedMembers.map((m, i) => ({ ...m, access: i === 0 ? 'Admin' : 'Editor', pending: false }))
  )
  const [toast, setToast] = useState<{ message: string; key: number; open: boolean }>({
    message: '',
    key: 0,
    open: false
  })

  const notify = (message: string) => setToast(t => ({ message, key: t.key + 1, open: true }))

  const create = (input: ProjectInput) => {
    setProjects(list => [...list, { ...input, id: `p${Date.now()}`, progress: 0, spent: 0 }])
    notify('Project created')
  }
  const update = (id: string, input: ProjectInput) => {
    setProjects(list => list.map(p => (p.id === id ? { ...p, ...input } : p)))
    notify('Project updated')
  }
  const remove = (id: string) => {
    setProjects(list => list.filter(p => p.id !== id))
    notify('Project deleted')
  }

  const invite = (email: string, access: AccessLevel) => {
    setTeam(list => [
      ...list,
      { id: `t${Date.now()}`, name: email, role: '', initials: email.slice(0, 2).toUpperCase(), access, pending: true }
    ])
    notify('Invitation sent')
  }
  const changeAccess = (id: string, access: AccessLevel) => {
    setTeam(list => list.map(m => (m.id === id ? { ...m, access } : m)))
    notify('Access updated')
  }
  const removeMember = (id: string) => {
    setTeam(list => list.filter(m => m.id !== id))
    notify('Member removed')
  }

  return (
    <ThemeProvider theme={theme} defaultMode="system">
      <CssBaseline enableColorScheme />
      <AppShell page={page}>
        {page === 'dashboard' ? <Dashboard projects={projects} /> : null}
        {page === 'projects' ? (
          <Projects projects={projects} onCreate={create} onUpdate={update} onDelete={remove} />
        ) : null}
        {page === 'team' ? (
          <Team
            team={team}
            projects={projects}
            onInvite={invite}
            onChangeAccess={changeAccess}
            onRemove={removeMember}
          />
        ) : null}
        {page === 'settings' ? (
          <Settings density={density} onDensityChange={setDensity} notify={notify} />
        ) : null}
      </AppShell>
      <Snackbar
        key={toast.key}
        open={toast.open}
        autoHideDuration={4000}
        onClose={(_, reason) => {
          if (reason === 'clickaway') return
          setToast(t => ({ ...t, open: false }))
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setToast(t => ({ ...t, open: false }))}>
          {toast.message}
        </Alert>
      </Snackbar>
    </ThemeProvider>
  )
}
