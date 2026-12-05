import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Field,
  FieldError,
  Input,
  Label,
  PageHeader,
  Segmented,
  SettingsRow,
  Switch,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
  useToast
} from '@santi020k/lumen-react'
import { type FormEvent, useState } from 'react'
import type { Density, ThemePreference } from '../lib/preferences'

export interface Profile {
  email: string
  name: string
}

export type NotificationKey = 'mentions' | 'weeklyDigest' | 'budgetAlerts' | 'deadlineReminders' | 'productNews'

export type NotificationSettings = Record<NotificationKey, boolean>

const notificationOptions: readonly { description: string; key: NotificationKey; label: string }[] = [
  {
    description: 'Email me when someone mentions me in a project update or comment.',
    key: 'mentions',
    label: 'Mentions'
  },
  {
    description: 'Warn me as soon as a project I own spends more than its budget.',
    key: 'budgetAlerts',
    label: 'Budget alerts'
  },
  {
    description: 'Remind me three days before a project I own is due.',
    key: 'deadlineReminders',
    label: 'Deadline reminders'
  },
  {
    description: 'A Monday summary of progress, risk and spend across all projects.',
    key: 'weeklyDigest',
    label: 'Weekly digest'
  },
  {
    description: 'Occasional news about new Fieldnote features.',
    key: 'productNews',
    label: 'Product updates'
  }
]

const themeOptions = [
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
  { label: 'System', value: 'system' }
]

const densityOptions = [
  { label: 'Comfortable', value: 'comfortable' },
  { label: 'Compact', value: 'compact' }
]

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface ProfileErrors {
  email?: string
  name?: string
}

const validateProfile = (profile: Profile): ProfileErrors => {
  const errors: ProfileErrors = {}
  const name = profile.name.trim()
  const email = profile.email.trim()

  if (!name) errors.name = 'Enter your name.'
  else if (name.length < 2) errors.name = 'Name must be at least 2 characters.'

  if (!email) errors.email = 'Enter your email address.'
  else if (!emailPattern.test(email)) errors.email = 'Enter an email address like name@example.com.'

  return errors
}

interface SettingsProps {
  density: Density
  notifications: NotificationSettings
  onDensityChange: (density: Density) => void
  onNotificationsChange: (notifications: NotificationSettings) => void
  onProfileChange: (profile: Profile) => void
  onThemeChange: (theme: ThemePreference) => void
  profile: Profile
  theme: ThemePreference
}

function ProfileForm({ onSave, profile }: { onSave: (profile: Profile) => void; profile: Profile }) {
  const toast = useToast()
  const [draft, setDraft] = useState(profile)
  const [submitted, setSubmitted] = useState(false)
  const [touched, setTouched] = useState<{ email?: boolean; name?: boolean }>({})
  const errors = validateProfile(draft)
  const nameError = submitted || touched.name ? errors.name : undefined
  const emailError = submitted || touched.email ? errors.email : undefined
  const isDirty = draft.name !== profile.name || draft.email !== profile.email

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)

    if (errors.name || errors.email) {
      document.getElementById(errors.name ? 'profile-name' : 'profile-email')?.focus()

      return
    }

    const next = { email: draft.email.trim(), name: draft.name.trim() }

    setDraft(next)
    onSave(next)
    toast.create({ description: 'Your profile details were updated.', title: 'Profile saved', variant: 'success' })
  }

  return (
    <Card aria-labelledby="profile-title" as="section">
      <form noValidate onSubmit={handleSubmit}>
        <CardHeader>
          <CardTitle as="h2" id="profile-title">
            Profile
          </CardTitle>
          <CardDescription>How your name and email appear to teammates.</CardDescription>
        </CardHeader>
        <CardContent className="settings-form">
          <Field invalid={Boolean(nameError)}>
            <Label htmlFor="profile-name">Full name</Label>
            <Input
              aria-describedby={nameError ? 'profile-name-error' : undefined}
              aria-invalid={nameError ? true : undefined}
              autoComplete="name"
              id="profile-name"
              name="name"
              onBlur={() => setTouched(current => ({ ...current, name: true }))}
              onChange={event => setDraft(current => ({ ...current, name: event.target.value }))}
              required
              value={draft.name}
            />
            <FieldError id="profile-name-error" message={nameError} />
          </Field>
          <Field invalid={Boolean(emailError)}>
            <Label htmlFor="profile-email">Email</Label>
            <Input
              aria-describedby={emailError ? 'profile-email-error profile-email-hint' : 'profile-email-hint'}
              aria-invalid={emailError ? true : undefined}
              autoComplete="email"
              id="profile-email"
              inputMode="email"
              name="email"
              onBlur={() => setTouched(current => ({ ...current, email: true }))}
              onChange={event => setDraft(current => ({ ...current, email: event.target.value }))}
              required
              type="email"
              value={draft.email}
            />
            <small id="profile-email-hint">Used for notifications and sign-in.</small>
            <FieldError id="profile-email-error" message={emailError} />
          </Field>
        </CardContent>
        <CardFooter className="settings-actions">
          <Button disabled={!isDirty} onClick={() => setDraft(profile)} type="button" variant="ghost">
            Reset
          </Button>
          <Button type="submit">Save profile</Button>
        </CardFooter>
      </form>
    </Card>
  )
}

export function Settings({
  density,
  notifications,
  onDensityChange,
  onNotificationsChange,
  onProfileChange,
  onThemeChange,
  profile,
  theme
}: SettingsProps) {
  return (
    <div className="page">
      <PageHeader
        description="Manage your profile, notifications and how Fieldnote looks."
        headingLevel={1}
        title="Settings"
      />

      <Tabs className="settings-tabs" defaultValue="profile">
        <TabsList aria-label="Settings sections">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
        </TabsList>

        <TabsPanel value="profile">
          <ProfileForm onSave={onProfileChange} profile={profile} />
        </TabsPanel>

        <TabsPanel value="notifications">
          <Card aria-labelledby="notifications-title" as="section">
            <CardHeader>
              <CardTitle as="h2" id="notifications-title">
                Notifications
              </CardTitle>
              <CardDescription>Choose which updates reach your inbox. Changes apply immediately.</CardDescription>
            </CardHeader>
            <CardContent className="settings-rows">
              {notificationOptions.map(option => (
                <SettingsRow
                  controlId={`notify-${option.key}`}
                  description={option.description}
                  key={option.key}
                  label={option.label}
                >
                  {control => (
                    <Switch
                      {...control}
                      checked={notifications[option.key]}
                      onChange={event => onNotificationsChange({ ...notifications, [option.key]: event.target.checked })}
                    />
                  )}
                </SettingsRow>
              ))}
            </CardContent>
          </Card>
        </TabsPanel>

        <TabsPanel value="appearance">
          <Card aria-labelledby="appearance-title" as="section">
            <CardHeader>
              <CardTitle as="h2" id="appearance-title">
                Appearance
              </CardTitle>
              <CardDescription>Adjust the color theme and spacing. Changes apply immediately.</CardDescription>
            </CardHeader>
            <CardContent className="settings-rows">
              <SettingsRow
                controlId="appearance-theme"
                description="System follows your device’s light or dark setting."
                label="Theme"
              >
                {control => (
                  <Segmented
                    aria-describedby={control['aria-describedby']}
                    aria-labelledby={control['aria-labelledby']}
                    id={control.id}
                    name="appearance-theme"
                    onValueChange={value => {
                      if (value === 'light' || value === 'dark' || value === 'system') onThemeChange(value)
                    }}
                    options={themeOptions}
                    value={theme}
                  />
                )}
              </SettingsRow>
              <SettingsRow
                controlId="appearance-density"
                description="Compact tightens spacing in tables, cards and forms to fit more on screen."
                label="Density"
              >
                {control => (
                  <Segmented
                    aria-describedby={control['aria-describedby']}
                    aria-labelledby={control['aria-labelledby']}
                    id={control.id}
                    name="appearance-density"
                    onValueChange={value => onDensityChange(value === 'compact' ? 'compact' : 'comfortable')}
                    options={densityOptions}
                    value={density}
                  />
                )}
              </SettingsRow>
            </CardContent>
          </Card>
        </TabsPanel>
      </Tabs>
    </div>
  )
}
