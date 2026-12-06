import Alert from '@mui/material/Alert'
import CssBaseline from '@mui/material/CssBaseline'
import Link from '@mui/material/Link'
import Snackbar from '@mui/material/Snackbar'
import { ThemeProvider } from '@mui/material/styles'
import type { SnackbarCloseReason } from '@mui/material/Snackbar'
import { useMemo, useState } from 'react'
import type { SyntheticEvent } from 'react'
import { activity as seedActivity, members, projects as seedProjects } from './data'
import type { Activity, Project } from './data'
import { AppHeader } from './components/AppHeader'
import type { ProjectFormValues } from './components/ProjectDialog'
import { Dashboard } from './pages/Dashboard'
import { Projects } from './pages/Projects'
import type { InviteFormValues } from './components/InviteMemberDialog'
import { Settings } from './pages/Settings'
import type { NotificationPrefs, Profile } from './pages/Settings'
import { Team } from './pages/Team'
import { useHashPage } from './routing'
import { initialsFromEmail, seedTeam } from './team'
import type { AccessLevel, TeamMember } from './team'
import { createAppTheme } from './theme'
import type { Density } from './theme'

interface Toast {
  key: number
  message: string
}

const CURRENT_USER_ID = 'm1'

export function App() {
  const [density, setDensity] = useState<Density>('comfortable')
  const theme = useMemo(() => createAppTheme(density), [density])

  return (
    <ThemeProvider theme={theme} defaultMode="system" noSsr disableTransitionOnChange>
      <CssBaseline enableColorScheme />
      <Shell density={density} onDensityChange={setDensity} />
    </ThemeProvider>
  )
}

function Shell({ density, onDensityChange }: { density: Density; onDensityChange: (d: Density) => void }) {
  const page = useHashPage()
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map((p) => ({ ...p })))
  const [activity, setActivity] = useState<Activity[]>(() => seedActivity.map((a) => ({ ...a })))
  const [team, setTeam] = useState<TeamMember[]>(() => seedTeam(members))
  const [profile, setProfile] = useState<Profile>({ name: 'Ana Ríos', email: 'ana.rios@fieldnote.app' })
  const [notifications, setNotifications] = useState<NotificationPrefs>({
    projectUpdates: true,
    dueReminders: true,
    budgetAlerts: true,
    mentions: true,
    weeklyDigest: false
  })
  const [toast, setToast] = useState<Toast | null>(null)
  const [toastOpen, setToastOpen] = useState(false)

  const notify = (message: string) => {
    setToast({ key: Date.now(), message })
    setToastOpen(true)
  }

  const log = (message: string) => {
    setActivity((prev) => [
      { id: `a${Date.now()}`, memberId: CURRENT_USER_ID, message, at: new Date().toISOString() },
      ...prev
    ])
  }

  const createProject = (values: ProjectFormValues) => {
    const project: Project = { id: `p${Date.now()}`, progress: 0, spent: 0, ...values }
    setProjects((prev) => [...prev, project])
    log(`created ${project.name}`)
    notify('Project created')
  }

  const updateProject = (id: string, values: ProjectFormValues) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...values } : p)))
    log(`updated ${values.name}`)
    notify('Project updated')
  }

  const deleteProject = (id: string) => {
    const removed = projects.find((p) => p.id === id)
    setProjects((prev) => prev.filter((p) => p.id !== id))
    if (removed) log(`deleted ${removed.name}`)
    notify('Project deleted')
  }

  const inviteMember = (values: InviteFormValues) => {
    const invited: TeamMember = {
      id: `i${Date.now()}`,
      name: values.email,
      role: '',
      initials: initialsFromEmail(values.email),
      email: values.email,
      access: values.access,
      pending: true
    }
    setTeam((prev) => [...prev, invited])
    notify('Invitation sent')
  }

  const changeAccess = (id: string, access: AccessLevel) => {
    setTeam((prev) => prev.map((m) => (m.id === id ? { ...m, access } : m)))
    notify('Access updated')
  }

  const removeMember = (id: string) => {
    setTeam((prev) => prev.filter((m) => m.id !== id))
    notify('Member removed')
  }

  const handleToastClose =(_event: SyntheticEvent | Event, reason?: SnackbarCloseReason) => {
    if (reason === 'clickaway') return
    setToastOpen(false)
  }

  return (
    <div className="app">
      <Link
        href="#main"
        className="skip-link"
        underline="always"
        onClick={(event) => {
          // Keep the hash route intact: move focus instead of navigating.
          event.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Skip to main content
      </Link>
      <AppHeader page={page} />
      <main id="main" tabIndex={-1} className="app-main">
        {page === 'dashboard' && <Dashboard projects={projects} members={members} activity={activity} />}
        {page === 'projects' && (
          <Projects
            projects={projects}
            members={members}
            onCreate={createProject}
            onUpdate={updateProject}
            onDelete={deleteProject}
          />
        )}
        {page === 'team' && (
          <Team
            team={team}
            projects={projects}
            currentUserId={CURRENT_USER_ID}
            onInvite={inviteMember}
            onChangeAccess={changeAccess}
            onRemove={removeMember}
          />
        )}
        {page === 'settings' && (
          <Settings
            profile={profile}
            onSaveProfile={(next) => {
              setProfile(next)
              notify('Profile saved')
            }}
            notifications={notifications}
            onNotificationsChange={setNotifications}
            density={density}
            onDensityChange={onDensityChange}
          />
        )}
      </main>
      <Snackbar
        key={toast?.key}
        open={toastOpen}
        autoHideDuration={4000}
        onClose={handleToastClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={() => setToastOpen(false)} severity="success" variant="filled" sx={{ width: '100%' }}>
          {toast?.message}
        </Alert>
      </Snackbar>
    </div>
  )
}
