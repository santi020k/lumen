import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button, Paper, SegmentedControl, Stack, Switch, Tabs, Text, TextInput, Title, useMantineColorScheme } from '@mantine/core'
import type { MantineColorScheme } from '@mantine/core'
import { toast } from './format'
import { useDensity } from './density'
import type { Density } from './theme'

interface Profile {
  name: string
  email: string
}

interface ProfileErrors {
  name?: string
  email?: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateProfile(profile: Profile): ProfileErrors {
  const errors: ProfileErrors = {}
  if (!profile.name.trim()) errors.name = 'Enter your name'
  if (!profile.email.trim()) errors.email = 'Enter your email address'
  else if (!EMAIL_PATTERN.test(profile.email.trim())) errors.email = 'Enter a valid email address, like name@example.com'
  return errors
}

const NOTIFICATION_OPTIONS = [
  { key: 'mentions', label: 'Mentions', description: 'Tell me when someone mentions me in a project note.' },
  { key: 'dueSoon', label: 'Due-date reminders', description: 'Remind me two days before a project is due.' },
  { key: 'budget', label: 'Budget alerts', description: 'Alert me when a project spends more than its budget.' },
  { key: 'digest', label: 'Weekly digest', description: 'Send a summary of progress every Monday morning.' },
  { key: 'status', label: 'Status changes', description: 'Notify me when a project moves to at risk or done.' }
] as const

type NotificationKey = (typeof NOTIFICATION_OPTIONS)[number]['key']

const THEME_OPTIONS = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'auto', label: 'System' }
]

const DENSITY_OPTIONS = [
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'compact', label: 'Compact' }
]

function isScheme(value: string): value is MantineColorScheme {
  return value === 'light' || value === 'dark' || value === 'auto'
}

function isDensity(value: string): value is Density {
  return value === 'comfortable' || value === 'compact'
}

interface ProfilePanelProps {
  profile: Profile
  onChange: (profile: Profile) => void
}

function ProfilePanel({ profile, onChange }: ProfilePanelProps) {
  const [errors, setErrors] = useState<ProfileErrors>({})

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const found = validateProfile(profile)
    setErrors(found)
    if (found.name) document.getElementById('profile-name')?.focus()
    else if (found.email) document.getElementById('profile-email')?.focus()
    else toast('Profile saved')
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Stack gap="md" maw={480}>
        <TextInput
          id="profile-name"
          label="Name"
          placeholder="Your full name"
          withAsterisk
          autoComplete="name"
          value={profile.name}
          onChange={event => {
            onChange({ ...profile, name: event.currentTarget.value })
            setErrors(current => ({ ...current, name: undefined }))
          }}
          error={errors.name}
        />
        <TextInput
          id="profile-email"
          type="email"
          label="Email"
          placeholder="name@example.com"
          withAsterisk
          autoComplete="email"
          value={profile.email}
          onChange={event => {
            onChange({ ...profile, email: event.currentTarget.value })
            setErrors(current => ({ ...current, email: undefined }))
          }}
          error={errors.email}
        />
        <div>
          <Button type="submit">Save profile</Button>
        </div>
      </Stack>
    </form>
  )
}

function NotificationsPanel() {
  const [enabled, setEnabled] = useState<Record<NotificationKey, boolean>>({
    mentions: true,
    dueSoon: true,
    budget: true,
    digest: false,
    status: false
  })

  return (
    <Stack gap="md" maw={480}>
      {NOTIFICATION_OPTIONS.map(option => (
        <Switch
          key={option.key}
          label={option.label}
          description={option.description}
          checked={enabled[option.key]}
          onChange={event => {
            const checked = event.currentTarget.checked
            setEnabled(current => ({ ...current, [option.key]: checked }))
          }}
        />
      ))}
    </Stack>
  )
}

function AppearancePanel() {
  const { colorScheme, setColorScheme } = useMantineColorScheme()
  const { density, setDensity } = useDensity()

  return (
    <Stack gap="lg" maw={480}>
      <Stack gap="xs">
        <Text id="theme-label" size="sm" fw={500}>
          Theme
        </Text>
        <SegmentedControl
          aria-labelledby="theme-label"
          data={THEME_OPTIONS}
          value={colorScheme}
          onChange={value => {
            if (isScheme(value)) setColorScheme(value)
          }}
        />
        <Text size="sm">System follows your device’s light or dark setting.</Text>
      </Stack>
      <Stack gap="xs">
        <Text id="density-label" size="sm" fw={500}>
          Density
        </Text>
        <SegmentedControl
          aria-labelledby="density-label"
          data={DENSITY_OPTIONS}
          value={density}
          onChange={value => {
            if (isDensity(value)) setDensity(value)
          }}
        />
        <Text size="sm">Compact tightens the spacing between and inside every section.</Text>
      </Stack>
    </Stack>
  )
}

export function Settings() {
  const [profile, setProfile] = useState<Profile>({ name: 'Ana Ríos', email: 'ana.rios@example.com' })

  return (
    <Stack gap="lg">
      <div>
        <Title order={1} size="h2">
          Settings
        </Title>
        <Text size="sm">Manage your profile, notifications and how Fieldnote looks.</Text>
      </div>
      <Paper withBorder p="md" radius="md">
        <Tabs defaultValue="profile" keepMounted={false}>
          <Tabs.List aria-label="Settings sections">
            <Tabs.Tab value="profile">Profile</Tabs.Tab>
            <Tabs.Tab value="notifications">Notifications</Tabs.Tab>
            <Tabs.Tab value="appearance">Appearance</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="profile" pt="md">
            <ProfilePanel profile={profile} onChange={setProfile} />
          </Tabs.Panel>
          <Tabs.Panel value="notifications" pt="md">
            <NotificationsPanel />
          </Tabs.Panel>
          <Tabs.Panel value="appearance" pt="md">
            <AppearancePanel />
          </Tabs.Panel>
        </Tabs>
      </Paper>
    </Stack>
  )
}
