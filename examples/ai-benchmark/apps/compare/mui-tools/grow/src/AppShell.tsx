import { useEffect, useRef, useState } from 'react'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Stack from '@mui/material/Stack'
import Toolbar from '@mui/material/Toolbar'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useColorScheme } from '@mui/material/styles'
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import DashboardOutlined from '@mui/icons-material/DashboardOutlined'
import FolderOutlined from '@mui/icons-material/FolderOutlined'
import GroupOutlined from '@mui/icons-material/GroupOutlined'
import LightModeOutlined from '@mui/icons-material/LightModeOutlined'
import MenuIcon from '@mui/icons-material/Menu'
import SettingsOutlined from '@mui/icons-material/SettingsOutlined'
import type { ReactNode } from 'react'
import { activity as seedActivity, members, projects as seedProjects } from './data'
import type { Activity, Project } from './data'
import { PAGE_TITLE_ID } from './components/common'
import type { ProjectDraft } from './components/ProjectDialog'
import type { InviteDraft } from './components/TeamDialogs'
import { initialsFromEmail, toTeamMembers } from './lib/team'
import type { AccessLevel, TeamMember } from './lib/team'
import { routes, useHashRoute } from './lib/useHashRoute'
import type { Route } from './lib/useHashRoute'
import { Dashboard } from './pages/Dashboard'
import { Projects } from './pages/Projects'
import { Settings } from './pages/Settings'
import { Team } from './pages/Team'
import type { NotificationKey, NotificationSettings, Profile } from './pages/Settings'
import type { Density } from './theme'

const routeIcons: Record<Route, ReactNode> = {
  dashboard: <DashboardOutlined />,
  projects: <FolderOutlined />,
  team: <GroupOutlined />,
  settings: <SettingsOutlined />
}

/** The signed-in user, used to attribute activity created in this session. */
const CURRENT_MEMBER_ID = 'm1'

const NAV_DRAWER_ID = 'nav-drawer'

interface AppShellProps {
  density: Density
  onDensityChange: (density: Density) => void
}

export function AppShell({ density, onDensityChange }: AppShellProps) {
  const route = useHashRoute()
  const isNarrow = useMediaQuery('(max-width:767.95px)')
  const [drawerOpen, setDrawerOpen] = useState(false)
  // If the viewport widens past the breakpoint, drop the drawer state so it can't reappear later.
  if (!isNarrow && drawerOpen) setDrawerOpen(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const skipHeadingFocus = useRef(false)
  const previousRoute = useRef<Route | null>(null)

  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map((p) => ({ ...p })))
  const [activity, setActivity] = useState<Activity[]>(() => seedActivity.map((a) => ({ ...a })))
  const [team, setTeam] = useState<TeamMember[]>(() => toTeamMembers(members))
  const [profile, setProfile] = useState<Profile>({ name: 'Ana Ríos', email: 'ana.rios@fieldnote.app' })
  const [notifications, setNotifications] = useState<NotificationSettings>({
    projectUpdates: true,
    budgetAlerts: true,
    mentions: true,
    weeklyDigest: false,
    productNews: false
  })

  // Announce the new page and move focus to its heading after in-app navigation.
  useEffect(() => {
    const label = routes.find((r) => r.id === route)?.label ?? 'Dashboard'
    document.title = `${label} · Fieldnote`
    if (previousRoute.current !== null && previousRoute.current !== route) {
      if (skipHeadingFocus.current) skipHeadingFocus.current = false
      else document.getElementById(PAGE_TITLE_ID)?.focus()
    }
    previousRoute.current = route
  }, [route])

  const logActivity = (message: string) => {
    setActivity((prev) => [
      { id: `a-${Date.now()}`, memberId: CURRENT_MEMBER_ID, message, at: new Date().toISOString() },
      ...prev
    ])
  }

  const createProject = (draft: ProjectDraft) => {
    const project: Project = { id: `p-${Date.now()}`, progress: 0, spent: 0, ...draft }
    setProjects((prev) => [...prev, project])
    logActivity(`created ${draft.name}`)
  }

  const updateProject = (id: string, draft: ProjectDraft) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...draft } : p)))
    logActivity(`updated ${draft.name}`)
  }

  const deleteProject = (id: string) => {
    const name = projects.find((p) => p.id === id)?.name
    setProjects((prev) => prev.filter((p) => p.id !== id))
    if (name) logActivity(`deleted ${name}`)
  }

  const inviteMember = (draft: InviteDraft) => {
    const invited: TeamMember = {
      id: `m-${Date.now()}`,
      name: draft.email,
      email: draft.email,
      role: '',
      initials: initialsFromEmail(draft.email),
      access: draft.access,
      status: 'pending'
    }
    setTeam((prev) => [...prev, invited])
  }

  const changeMemberAccess = (id: string, access: AccessLevel) => {
    setTeam((prev) => prev.map((m) => (m.id === id ? { ...m, access } : m)))
  }

  const removeMember = (id: string) => {
    setTeam((prev) => prev.filter((m) => m.id !== id))
  }

  const handleDrawerNavigate = (target: Route) => {
    // The drawer returns focus to the menu button, so don't steal it for the heading.
    if (target !== route) skipHeadingFocus.current = true
    setDrawerOpen(false)
  }

  let page: ReactNode
  if (route === 'projects') {
    page = (
      <Projects
        projects={projects}
        members={members}
        onCreate={createProject}
        onUpdate={updateProject}
        onDelete={deleteProject}
      />
    )
  } else if (route === 'team') {
    page = (
      <Team
        team={team}
        projects={projects}
        onInvite={inviteMember}
        onChangeAccess={changeMemberAccess}
        onRemove={removeMember}
      />
    )
  } else if (route === 'settings') {
    page = (
      <Settings
        profile={profile}
        onSaveProfile={setProfile}
        notifications={notifications}
        onToggleNotification={(key: NotificationKey, value: boolean) =>
          setNotifications((prev) => ({ ...prev, [key]: value }))
        }
        density={density}
        onDensityChange={onDensityChange}
      />
    )
  } else {
    page = <Dashboard projects={projects} members={members} activity={activity} />
  }

  return (
    <div className="fn-app">
      <Button
        className="fn-skip-link"
        variant="contained"
        onClick={() => document.getElementById('main')?.focus()}
      >
        Skip to main content
      </Button>

      <AppBar
        position="sticky"
        color="inherit"
        sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}
      >
        <Toolbar sx={{ gap: 1 }}>
          {isNarrow && (
            <IconButton
              ref={menuButtonRef}
              edge="start"
              aria-label="Open navigation"
              aria-haspopup="dialog"
              aria-controls={drawerOpen ? NAV_DRAWER_ID : undefined}
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              <MenuIcon />
            </IconButton>
          )}
          <Brand />
          {!isNarrow && (
            <Box component="nav" aria-label="Primary" sx={{ ml: 3 }}>
              <Stack component="ul" direction="row" spacing={0.5} sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {routes.map((r) => {
                  const current = r.id === route
                  return (
                    <li key={r.id}>
                      <Button
                        href={r.href}
                        aria-current={current ? 'page' : undefined}
                        startIcon={routeIcons[r.id]}
                        color={current ? 'primary' : 'inherit'}
                        sx={{
                          px: 1.5,
                          color: current ? 'primary.main' : 'text.secondary',
                          bgcolor: current ? 'action.selected' : 'transparent'
                        }}
                      >
                        {r.label}
                      </Button>
                    </li>
                  )
                })}
              </Stack>
            </Box>
          )}
          <Box sx={{ flexGrow: 1 }} />
          <ThemeToggle />
        </Toolbar>
      </AppBar>

      <Drawer
        id={NAV_DRAWER_ID}
        open={isNarrow && drawerOpen}
        onClose={() => setDrawerOpen(false)}
        slotProps={{
          paper: { role: 'dialog', 'aria-label': 'Navigation', sx: { width: 280, maxWidth: '85vw' } },
          transition: {
            onExited: () => menuButtonRef.current?.focus()
          }
        }}
      >
        <Toolbar>
          <Brand />
        </Toolbar>
        <Divider />
        <nav aria-label="Primary">
          <List>
            {routes.map((r) => {
              const current = r.id === route
              return (
                <ListItem key={r.id} disablePadding>
                  <ListItemButton
                    component="a"
                    href={r.href}
                    selected={current}
                    aria-current={current ? 'page' : undefined}
                    onClick={() => handleDrawerNavigate(r.id)}
                  >
                    <ListItemIcon>{routeIcons[r.id]}</ListItemIcon>
                    <ListItemText primary={r.label} />
                  </ListItemButton>
                </ListItem>
              )
            })}
          </List>
        </nav>
      </Drawer>

      <Box component="main" id="main" tabIndex={-1} className="fn-main" sx={{ '&:focus': { outline: 'none' } }}>
        {page}
      </Box>
    </div>
  )
}

function Brand() {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
      <Box
        aria-hidden
        sx={{
          display: 'grid',
          placeItems: 'center',
          width: 32,
          height: 32,
          borderRadius: 2,
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          fontWeight: 700,
          fontSize: 16
        }}
      >
        F
      </Box>
      <Typography component="p" variant="h6" sx={{ fontWeight: 700, letterSpacing: '-0.01em' }} noWrap>
        Fieldnote
      </Typography>
    </Stack>
  )
}

function ThemeToggle() {
  const { mode, systemMode, setMode } = useColorScheme()
  const resolved = (mode === 'system' ? systemMode : mode) ?? 'light'
  const next = resolved === 'dark' ? 'light' : 'dark'
  const label = `Switch to ${next} theme`

  return (
    <Tooltip title={label}>
      <IconButton aria-label={label} onClick={() => setMode(next)}>
        {resolved === 'dark' ? <LightModeOutlined /> : <DarkModeOutlined />}
      </IconButton>
    </Tooltip>
  )
}
