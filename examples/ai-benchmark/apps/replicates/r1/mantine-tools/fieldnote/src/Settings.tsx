import { useState, type FormEvent } from 'react'
import {
  Button,
  Group,
  Paper,
  SegmentedControl,
  Stack,
  Switch,
  Tabs,
  Text,
  TextInput,
  Title,
  useMantineColorScheme
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import type { Density } from './density'
import { useDensity } from './density'

interface Props {
  density: Density
  onDensityChange: (d: Density) => void
}

type Scheme = 'light' | 'dark' | 'auto'

const isScheme = (v: string): v is Scheme => v === 'light' || v === 'dark' || v === 'auto'
const isDensity = (v: string): v is Density => v === 'comfortable' || v === 'compact'

const notificationOptions = [
  { key: 'comments', label: 'Comments and mentions', description: 'Email me when someone mentions me in a note.' },
  { key: 'status', label: 'Status changes', description: 'Notify me when a project moves to or from at risk.' },
  { key: 'budget', label: 'Budget alerts', description: 'Warn me when spending goes over a project budget.' },
  { key: 'digest', label: 'Weekly digest', description: 'Send a summary of progress every Monday morning.' }
]

function ProfileTab() {
  const [name, setName] = useState('Ana Ríos')
  const [email, setEmail] = useState('ana@example.com')
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: { name?: string; email?: string } = {}
    if (!name.trim()) next.name = 'Name is required'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address'
    setErrors(next)
    if (next.name || next.email) return
    notifications.show({ title: 'Profile saved', message: 'Your profile was updated.' })
  }

  return (
    <form onSubmit={submit} noValidate aria-label="Profile">
      <Stack gap="sm" maw={420}>
        <TextInput
          label="Name"
          placeholder="Your full name"
          withAsterisk
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          error={errors.name}
        />
        <TextInput
          label="Email"
          type="email"
          placeholder="you@example.com"
          withAsterisk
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

function NotificationsTab() {
  const [values, setValues] = useState<Record<string, boolean>>({
    comments: true,
    status: true,
    budget: true,
    digest: false
  })
  return (
    <Stack gap="md" maw={520}>
      {notificationOptions.map((o) => (
        <Switch
          key={o.key}
          label={o.label}
          description={o.description}
          checked={values[o.key] ?? false}
          onChange={(e) => {
            const checked = e.currentTarget.checked
            setValues((v) => ({ ...v, [o.key]: checked }))
          }}
        />
      ))}
    </Stack>
  )
}

function AppearanceTab({ density, onDensityChange }: Props) {
  const { colorScheme, setColorScheme } = useMantineColorScheme()
  return (
    <Stack gap="lg">
      <div>
        <Text id="theme-label" size="sm" fw={600} mb={4}>
          Theme
        </Text>
        <SegmentedControl
          aria-labelledby="theme-label"
          data={[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
            { value: 'auto', label: 'System' }
          ]}
          value={colorScheme}
          onChange={(v) => {
            if (isScheme(v)) setColorScheme(v)
          }}
        />
      </div>
      <div>
        <Text id="density-label" size="sm" fw={600} mb={4}>
          Density
        </Text>
        <SegmentedControl
          aria-labelledby="density-label"
          data={[
            { value: 'comfortable', label: 'Comfortable' },
            { value: 'compact', label: 'Compact' }
          ]}
          value={density}
          onChange={(v) => {
            if (isDensity(v)) onDensityChange(v)
          }}
        />
        <Text size="xs" mt={4}>
          Compact tightens spacing across the dashboard, tables and settings.
        </Text>
      </div>
    </Stack>
  )
}

export function SettingsPage(props: Props) {
  const { gap, pad } = useDensity()
  return (
    <Stack gap={gap}>
      <Title order={1} size="h2">
        Settings
      </Title>
      <Tabs defaultValue="profile">
        <Tabs.List aria-label="Settings sections">
          <Tabs.Tab value="profile">Profile</Tabs.Tab>
          <Tabs.Tab value="notifications">Notifications</Tabs.Tab>
          <Tabs.Tab value="appearance">Appearance</Tabs.Tab>
        </Tabs.List>
        <Paper withBorder p={pad} mt="md">
          <Tabs.Panel value="profile">
            <ProfileTab />
          </Tabs.Panel>
          <Tabs.Panel value="notifications">
            <NotificationsTab />
          </Tabs.Panel>
          <Tabs.Panel value="appearance">
            <AppearanceTab {...props} />
          </Tabs.Panel>
        </Paper>
      </Tabs>
    </Stack>
  )
}
