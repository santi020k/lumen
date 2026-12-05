import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import Snackbar from '@mui/material/Snackbar'
import Alert from '@mui/material/Alert'
import { projects as seedProjects, members as seedMembers } from './data'
import type { Member, Project } from './data'
import type { Density } from './theme'

export type Access = 'Admin' | 'Editor' | 'Viewer'
export const accessLevels: Access[] = ['Admin', 'Editor', 'Viewer']

export interface TeamMember extends Member {
  access: Access
  pending: boolean
  email?: string
}

const seedAccess: Access[] = ['Admin', 'Editor', 'Editor', 'Editor', 'Viewer', 'Viewer']

interface Store {
  team: TeamMember[]
  inviteMember: (email: string, access: Access) => void
  setMemberAccess: (id: string, access: Access) => void
  removeMember: (id: string) => void
  projects: Project[]
  addProject: (p: Omit<Project, 'id' | 'progress' | 'spent'>) => void
  updateProject: (id: string, p: Omit<Project, 'id' | 'progress' | 'spent'>) => void
  deleteProject: (id: string) => void
  notify: (message: string) => void
  density: Density
  setDensity: (d: Density) => void
}

const StoreContext = createContext<Store | null>(null)

export function useStore(): Store {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}

interface ProviderProps {
  children: ReactNode
  density: Density
  setDensity: (d: Density) => void
}

export function StoreProvider({ children, density, setDensity }: ProviderProps) {
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map((p) => ({ ...p })))
  const [team, setTeam] = useState<TeamMember[]>(() =>
    seedMembers.map((m, i) => ({ ...m, access: seedAccess[i] ?? 'Viewer', pending: false }))
  )
  const [toast, setToast] = useState<{ key: number; message: string } | null>(null)
  const [toastOpen, setToastOpen] = useState(false)

  const notify = useCallback((message: string) => {
    setToast({ key: Date.now(), message })
    setToastOpen(true)
  }, [])

  const addProject = useCallback((p: Omit<Project, 'id' | 'progress' | 'spent'>) => {
    setProjects((prev) => [...prev, { ...p, id: `p${Date.now()}`, progress: 0, spent: 0 }])
  }, [])

  const updateProject = useCallback((id: string, p: Omit<Project, 'id' | 'progress' | 'spent'>) => {
    setProjects((prev) => prev.map((x) => (x.id === id ? { ...x, ...p } : x)))
  }, [])

  const deleteProject = useCallback((id: string) => {
    setProjects((prev) => prev.filter((x) => x.id !== id))
  }, [])

  const inviteMember = useCallback((email: string, access: Access) => {
    const local = email.split('@')[0] ?? email
    const initials = local.replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase() || '?'
    setTeam((prev) => [...prev, { id: `m${Date.now()}`, name: email, role: '', initials, access, pending: true, email }])
  }, [])

  const setMemberAccess = useCallback((id: string, access: Access) => {
    setTeam((prev) => prev.map((m) => (m.id === id ? { ...m, access } : m)))
  }, [])

  const removeMember = useCallback((id: string) => {
    setTeam((prev) => prev.filter((m) => m.id !== id))
  }, [])

  const value = useMemo<Store>(
    () => ({ team, inviteMember, setMemberAccess, removeMember, projects, addProject, updateProject, deleteProject, notify, density, setDensity }),
    [team, inviteMember, setMemberAccess, removeMember, projects, addProject, updateProject, deleteProject, notify, density, setDensity]
  )

  return (
    <StoreContext.Provider value={value}>
      {children}
      <Snackbar
        key={toast?.key}
        open={toastOpen}
        autoHideDuration={4000}
        onClose={(_event, reason) => {
          if (reason === 'clickaway') return
          setToastOpen(false)
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setToastOpen(false)} sx={{ width: '100%' }}>
          {toast?.message}
        </Alert>
      </Snackbar>
    </StoreContext.Provider>
  )
}
