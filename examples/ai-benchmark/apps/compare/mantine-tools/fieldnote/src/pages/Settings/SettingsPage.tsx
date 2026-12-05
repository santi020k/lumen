import { Stack, Tabs } from '@mantine/core'
import { useState } from 'react'
import { PageHeader } from '../../components/PageHeader/PageHeader'
import type { Density, NotificationSettings, Profile } from '../../types'
import { AppearanceTab } from './AppearanceTab'
import { NotificationsTab } from './NotificationsTab'
import { ProfileTab } from './ProfileTab'
import classes from './Settings.module.css'

interface SettingsPageProps {
  profile: Profile
  onProfileChange: (profile: Profile) => void
  notificationSettings: NotificationSettings
  onNotificationSettingsChange: (settings: NotificationSettings) => void
  density: Density
  onDensityChange: (density: Density) => void
}

export function SettingsPage(props: SettingsPageProps) {
  const [tab, setTab] = useState<string | null>('profile')

  return (
    <Stack gap="md">
      <PageHeader title="Settings" description="Your profile, notification preferences and how Fieldnote looks." />
      <Tabs value={tab} onChange={setTab}>
        <Tabs.List aria-label="Settings sections">
          <Tabs.Tab value="profile">Profile</Tabs.Tab>
          <Tabs.Tab value="notifications">Notifications</Tabs.Tab>
          <Tabs.Tab value="appearance">Appearance</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="profile" pt="lg">
          <div className={classes.panel}>
            <ProfileTab profile={props.profile} onProfileChange={props.onProfileChange} />
          </div>
        </Tabs.Panel>
        <Tabs.Panel value="notifications" pt="lg">
          <div className={classes.panel}>
            <NotificationsTab
              settings={props.notificationSettings}
              onChange={props.onNotificationSettingsChange}
            />
          </div>
        </Tabs.Panel>
        <Tabs.Panel value="appearance" pt="lg">
          <div className={classes.panel}>
            <AppearanceTab density={props.density} onDensityChange={props.onDensityChange} />
          </div>
        </Tabs.Panel>
      </Tabs>
    </Stack>
  )
}
