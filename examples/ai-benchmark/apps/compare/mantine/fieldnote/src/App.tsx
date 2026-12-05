import { MantineProvider } from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import { useMemo, useState } from 'react'
import { type Project, projects as seedProjects } from './data'
import { Shell } from './components/Shell/Shell'
import { type Density, buildTheme, createMemoryColorSchemeManager, cssVariablesResolver } from './theme/theme'
import type { NotificationPreferences, Profile } from './types'

const colorSchemeManager = createMemoryColorSchemeManager()

export function App() {
  const [density, setDensity] = useState<Density>('comfortable')
  const [projects, setProjects] = useState<Project[]>(() => seedProjects.map((project) => ({ ...project })))
  const [profile, setProfile] = useState<Profile>({ name: 'Ana Ríos', email: 'ana.rios@fieldnote.app' })
  const [notificationPreferences, setNotificationPreferences] = useState<NotificationPreferences>({
    projectUpdates: true,
    budgetAlerts: true,
    mentions: true,
    weeklyDigest: false,
    productNews: false
  })

  const theme = useMemo(() => buildTheme(density), [density])

  return (
    <MantineProvider
      theme={theme}
      defaultColorScheme="auto"
      colorSchemeManager={colorSchemeManager}
      cssVariablesResolver={cssVariablesResolver}
    >
      <Notifications position="top-right" />
      <Shell
        projects={projects}
        setProjects={setProjects}
        profile={profile}
        onProfileChange={setProfile}
        notificationPreferences={notificationPreferences}
        onNotificationPreferencesChange={setNotificationPreferences}
        density={density}
        onDensityChange={setDensity}
      />
    </MantineProvider>
  )
}
