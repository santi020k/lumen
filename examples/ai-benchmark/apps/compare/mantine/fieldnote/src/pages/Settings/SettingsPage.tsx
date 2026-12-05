import {
  Button,
  Divider,
  Group,
  type MantineColorScheme,
  Paper,
  Radio,
  SimpleGrid,
  Stack,
  Switch,
  Tabs,
  Text,
  TextInput,
  Title,
  useMantineColorScheme
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { type Dispatch, type FormEvent, Fragment, type SetStateAction, useRef, useState } from 'react'
import { PageHeader } from '../../components/PageHeader/PageHeader'
import type { Density } from '../../theme/theme'
import type { NotificationKey, NotificationPreferences, Profile } from '../../types'
import classes from './SettingsPage.module.css'

type SettingsTab = 'profile' | 'notifications' | 'appearance'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

type ProfileErrors = Partial<Record<keyof Profile, string>>

function validateProfile(values: Profile): ProfileErrors {
  const errors: ProfileErrors = {}
  if (values.name.trim().length === 0) errors.name = 'Enter your name'
  else if (values.name.trim().length < 2) errors.name = 'Name must have at least 2 characters'
  if (values.email.trim().length === 0) errors.email = 'Enter your email address'
  else if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Enter an email address like name@example.com'
  return errors
}

function ProfilePanel({ profile, onSave }: { profile: Profile; onSave: (profile: Profile) => void }) {
  const formRef = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState<Profile>(profile)
  const [errors, setErrors] = useState<ProfileErrors>({})

  const setField = (key: keyof Profile, value: string) => {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validateProfile(values)
    setErrors(nextErrors)
    if (nextErrors.name || nextErrors.email) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    const saved = { name: values.name.trim(), email: values.email.trim() }
    setValues(saved)
    onSave(saved)
    notifications.show({ title: 'Profile saved', message: 'Your name and email were updated.' })
  }

  return (
    <Paper withBorder p="lg" component="section" aria-labelledby="profile-heading" className={classes.panel}>
      <Title order={2} size="h4" id="profile-heading">
        Profile
      </Title>
      <Text size="sm" mt={4} mb="md">
        How you appear to teammates across Fieldnote.
      </Text>
      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md" verticalSpacing="md">
          <TextInput
            label="Name"
            placeholder="Your full name"
            required
            autoComplete="name"
            value={values.name}
            onChange={(event) => setField('name', event.currentTarget.value)}
            error={errors.name}
          />
          <TextInput
            type="email"
            label="Email"
            placeholder="you@example.com"
            required
            autoComplete="email"
            value={values.email}
            onChange={(event) => setField('email', event.currentTarget.value)}
            error={errors.email}
          />
        </SimpleGrid>
        <Group justify="flex-end" mt="lg">
          <Button type="submit">Save profile</Button>
        </Group>
      </form>
    </Paper>
  )
}

const NOTIFICATION_OPTIONS: { key: NotificationKey; label: string; description: string }[] = [
  {
    key: 'projectUpdates',
    label: 'Project updates',
    description: 'Status changes, new owners and due date changes on projects you follow.'
  },
  {
    key: 'budgetAlerts',
    label: 'Budget alerts',
    description: 'A message when a project you own spends more than its budget.'
  },
  {
    key: 'mentions',
    label: 'Mentions',
    description: 'When a teammate mentions you in a comment or activity note.'
  },
  {
    key: 'weeklyDigest',
    label: 'Weekly digest',
    description: 'A Monday summary of progress, risks and spending across the workspace.'
  },
  {
    key: 'productNews',
    label: 'Product news',
    description: 'Occasional announcements about new Fieldnote features.'
  }
]

function NotificationsPanel({
  preferences,
  onChange
}: {
  preferences: NotificationPreferences
  onChange: Dispatch<SetStateAction<NotificationPreferences>>
}) {
  return (
    <Paper withBorder p="lg" component="section" aria-labelledby="notifications-heading" className={classes.panel}>
      <Title order={2} size="h4" id="notifications-heading">
        Email notifications
      </Title>
      <Text size="sm" mt={4} mb="md">
        Changes apply immediately.
      </Text>
      <Stack gap="md">
        {NOTIFICATION_OPTIONS.map((option, index) => (
          <Fragment key={option.key}>
            {index > 0 && <Divider />}
            <Switch
              label={option.label}
              description={option.description}
              checked={preferences[option.key]}
              onChange={(event) => {
                const checked = event.currentTarget.checked
                onChange((current) => ({ ...current, [option.key]: checked }))
              }}
            />
          </Fragment>
        ))}
      </Stack>
    </Paper>
  )
}

function isColorScheme(value: string): value is MantineColorScheme {
  return value === 'light' || value === 'dark' || value === 'auto'
}

function AppearancePanel({ density, onDensityChange }: { density: Density; onDensityChange: (density: Density) => void }) {
  const { colorScheme, setColorScheme } = useMantineColorScheme()

  return (
    <Paper withBorder p="lg" component="section" aria-labelledby="appearance-heading" className={classes.panel}>
      <Title order={2} size="h4" id="appearance-heading">
        Appearance
      </Title>
      <Text size="sm" mt={4} mb="md">
        Choose how Fieldnote looks on this device.
      </Text>
      <Stack gap="xl">
        <Radio.Group
          label="Theme"
          description="System follows your device's light or dark setting."
          value={colorScheme}
          onChange={(value) => {
            if (isColorScheme(value)) setColorScheme(value)
          }}
        >
          <Stack gap="xs" mt="xs">
            <Radio value="light" label="Light" />
            <Radio value="dark" label="Dark" />
            <Radio value="auto" label="System" />
          </Stack>
        </Radio.Group>
        <Radio.Group
          label="Density"
          description="Compact reduces spacing to fit more on screen."
          value={density}
          onChange={(value) => onDensityChange(value === 'compact' ? 'compact' : 'comfortable')}
        >
          <Stack gap="xs" mt="xs">
            <Radio value="comfortable" label="Comfortable" />
            <Radio value="compact" label="Compact" />
          </Stack>
        </Radio.Group>
      </Stack>
    </Paper>
  )
}

interface SettingsPageProps {
  profile: Profile
  onProfileChange: (profile: Profile) => void
  notificationPreferences: NotificationPreferences
  onNotificationPreferencesChange: Dispatch<SetStateAction<NotificationPreferences>>
  density: Density
  onDensityChange: (density: Density) => void
}

export function SettingsPage(props: SettingsPageProps) {
  const [tab, setTab] = useState<SettingsTab>('profile')

  return (
    <>
      <PageHeader title="Settings" description="Manage your profile, notifications and how Fieldnote looks." />
      <Tabs
        value={tab}
        onChange={(value) => {
          if (value === 'profile' || value === 'notifications' || value === 'appearance') setTab(value)
        }}
      >
        <Tabs.List aria-label="Settings sections">
          <Tabs.Tab value="profile">Profile</Tabs.Tab>
          <Tabs.Tab value="notifications">Notifications</Tabs.Tab>
          <Tabs.Tab value="appearance">Appearance</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="profile" pt="lg">
          <ProfilePanel profile={props.profile} onSave={props.onProfileChange} />
        </Tabs.Panel>
        <Tabs.Panel value="notifications" pt="lg">
          <NotificationsPanel
            preferences={props.notificationPreferences}
            onChange={props.onNotificationPreferencesChange}
          />
        </Tabs.Panel>
        <Tabs.Panel value="appearance" pt="lg">
          <AppearancePanel density={props.density} onDensityChange={props.onDensityChange} />
        </Tabs.Panel>
      </Tabs>
    </>
  )
}
