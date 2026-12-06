import { MantineProvider } from '@mantine/core'
import { useHash } from '@mantine/hooks'
import { Notifications } from '@mantine/notifications'
import { useEffect, useMemo, useState } from 'react'
import { AppLayout } from './components/AppLayout/AppLayout'
import { activity, members, projects as seedProjects, type Project } from './data'
import { DashboardPage } from './pages/Dashboard/DashboardPage'
import { ProjectsPage } from './pages/Projects/ProjectsPage'
import { SettingsPage } from './pages/Settings/SettingsPage'
import { TeamPage } from './pages/Team/TeamPage'
import { createAppTheme, cssVariablesResolver, memoryColorSchemeManager } from './theme/theme'
import {
  teamMemberFromSeed,
  type Density,
  type NotificationSettings,
  type Page,
  type Profile,
  type TeamMember
} from './types'

const colorSchemeManager = memoryColorSchemeManager()

const PAGE_TITLES: Record<Page, string> = {
  dashboard: 'Dashboard',
  projects: 'Projects',
  team: 'Team',
  settings: 'Settings'
}

function pageFromHash(hash: string): Page {
  const value = hash.replace(/^#\/?/, '')
  return value === 'projects' || value === 'team' || value === 'settings' ? value : 'dashboard'
}

export function App() {
  const [density, setDensity] = useState<Density>('comfortable')
  const theme = useMemo(() => createAppTheme(density), [density])

  return (
    <MantineProvider
      theme={theme}
      cssVariablesResolver={cssVariablesResolver}
      colorSchemeManager={colorSchemeManager}
      defaultColorScheme="auto"
    >
      <Notifications />
      <Fieldnote density={density} onDensityChange={setDensity} />
    </MantineProvider>
  )
}

interface FieldnoteProps {
  density: Density
  onDensityChange: (density: Density) => void
}

function Fieldnote({ density, onDensityChange }: FieldnoteProps) {
  const [hash] = useHash({ getInitialValueInEffect: false })
  const page = pageFromHash(hash)

  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map((project) => ({ ...project })))
  const [team, setTeam] = useState<TeamMember[]>(() =>
    members.map((member, index) => teamMemberFromSeed(member, index === 0 ? 'admin' : 'editor'))
  )
  const [profile, setProfile] = useState<Profile>({ name: 'Ana Ríos', email: 'ana.rios@fieldnote.app' })
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>({
    mentions: true,
    statusChanges: true,
    budgetAlerts: true,
    weeklyDigest: false,
    productNews: false
  })

  useEffect(() => {
    document.title = `${PAGE_TITLES[page]} · Fieldnote`
  }, [page])

  return (
    <AppLayout page={page}>
      {page === 'dashboard' && <DashboardPage projects={projects} members={members} activity={activity} />}
      {page === 'projects' && <ProjectsPage projects={projects} members={members} onProjectsChange={setProjects} />}
      {page === 'team' && <TeamPage team={team} projects={projects} onTeamChange={setTeam} />}
      {page === 'settings' && (
        <SettingsPage
          profile={profile}
          onProfileChange={setProfile}
          notificationSettings={notificationSettings}
          onNotificationSettingsChange={setNotificationSettings}
          density={density}
          onDensityChange={onDensityChange}
        />
      )}
    </AppLayout>
  )
}
