import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button, Group, Input, Paper, SegmentedControl, Stack, Switch, Tabs, TextInput, useMantineColorScheme } from '@mantine/core'
import type { MantineColorScheme } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { PageHeader } from '../components/PageHeader'
import { useSpacing } from '../density'
import type { Density } from '../density'

export interface Profile {
  name: string
  email: string
}

export interface NotificationPrefs {
  email: boolean
  mentions: boolean
  overBudget: boolean
  weekly: boolean
  dueSoon: boolean
}

interface SettingsProps {
  focusHeading: boolean
  profile: Profile
  onProfileChange: (profile: Profile) => void
  prefs: NotificationPrefs
  onPrefsChange: (prefs: NotificationPrefs) => void
  density: Density
  onDensityChange: (density: Density) => void
}

const prefItems: { key: keyof NotificationPrefs; label: string; description: string }[] = [
  { key: 'email', label: 'Email notifications', description: 'Receive project updates in your inbox.' },
  { key: 'mentions', label: 'Mentions', description: 'Notify me when a teammate mentions me.' },
  { key: 'overBudget', label: 'Budget alerts', description: 'Warn me when a project spends more than its budget.' },
  { key: 'dueSoon', label: 'Due date reminders', description: 'Remind me a week before a project is due.' },
  { key: 'weekly', label: 'Weekly summary', description: 'Send a digest of progress every Monday.' }
]

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function ProfileForm({ profile, onProfileChange }: Pick<SettingsProps, 'profile' | 'onProfileChange'>) {
  const [name, setName] = useState(profile.name)
  const [email, setEmail] = useState(profile.email)
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: { name?: string; email?: string } = {}
    if (name.trim() === '') next.name = 'Enter your name'
    if (email.trim() === '') next.email = 'Enter your email'
    else if (!emailPattern.test(email.trim())) next.email = 'Enter a valid email address, like name@example.com'
    setErrors(next)
    if (next.name) return document.getElementById('profile-name')?.focus()
    if (next.email) return document.getElementById('profile-email')?.focus()
    onProfileChange({ name: name.trim(), email: email.trim() })
    notifications.show({ title: 'Profile saved', message: 'Your profile details were updated.' })
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Stack gap="md" maw={420}>
        <TextInput
          id="profile-name"
          label="Name"
          placeholder="Your full name"
          withAsterisk
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          error={errors.name}
        />
        <TextInput
          id="profile-email"
          type="email"
          label="Email"
          placeholder="name@example.com"
          withAsterisk
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.currentTarget.value)}
          error={errors.email}
        />
        <Group>
          <Button type="submit">Save</Button>
        </Group>
      </Stack>
    </form>
  )
}

function isScheme(value: string): value is MantineColorScheme {
  return value === 'light' || value === 'dark' || value === 'auto'
}

export function Settings({ focusHeading, profile, onProfileChange, prefs, onPrefsChange, density, onDensityChange }: SettingsProps) {
  const space = useSpacing()
  const { colorScheme, setColorScheme } = useMantineColorScheme()

  return (
    <Stack gap={space.section}>
      <PageHeader title="Settings" description="Manage your profile, notifications and appearance." focusOnMount={focusHeading} />

      <Paper withBorder p={space.pad}>
        <Tabs defaultValue="profile" keepMounted={false}>
          <Tabs.List aria-label="Settings sections">
            <Tabs.Tab value="profile">Profile</Tabs.Tab>
            <Tabs.Tab value="notifications">Notifications</Tabs.Tab>
            <Tabs.Tab value="appearance">Appearance</Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel value="profile" pt={space.gap}>
            <ProfileForm profile={profile} onProfileChange={onProfileChange} />
          </Tabs.Panel>

          <Tabs.Panel value="notifications" pt={space.gap}>
            <Stack gap={space.gap} maw={520}>
              {prefItems.map((item) => (
                <Switch
                  key={item.key}
                  label={item.label}
                  description={item.description}
                  checked={prefs[item.key]}
                  onChange={(e) => onPrefsChange({ ...prefs, [item.key]: e.currentTarget.checked })}
                />
              ))}
            </Stack>
          </Tabs.Panel>

          <Tabs.Panel value="appearance" pt={space.gap}>
            <Stack gap={space.gap} maw={520}>
              <Input.Wrapper label="Theme" description="Choose light, dark, or follow your system setting.">
                <SegmentedControl
                  mt="xs"
                  aria-label="Theme"
                  data={[
                    { value: 'light', label: 'Light' },
                    { value: 'dark', label: 'Dark' },
                    { value: 'auto', label: 'System' }
                  ]}
                  value={colorScheme}
                  onChange={(v) => isScheme(v) && setColorScheme(v)}
                />
              </Input.Wrapper>
              <Input.Wrapper label="Density" description="Compact tightens spacing across the app.">
                <SegmentedControl
                  mt="xs"
                  aria-label="Density"
                  data={[
                    { value: 'comfortable', label: 'Comfortable' },
                    { value: 'compact', label: 'Compact' }
                  ]}
                  value={density}
                  onChange={(v) => onDensityChange(v === 'compact' ? 'compact' : 'comfortable')}
                />
              </Input.Wrapper>
            </Stack>
          </Tabs.Panel>
        </Tabs>
      </Paper>
    </Stack>
  )
}
