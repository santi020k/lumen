import {
  Button,
  Card,
  Field,
  FieldError,
  Input,
  Label,
  PageHeader,
  Segmented,
  SectionHeader,
  SettingsRow,
  Switch,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
  useToast
} from '@santi020k/lumen-react'
import { type FormEvent, useRef, useState } from 'react'
import type { Density, ThemePreference } from '../lib'

export interface Profile {
  name: string
  email: string
}

export interface NotificationSettings {
  mentions: boolean
  statusChanges: boolean
  budgetAlerts: boolean
  weeklyDigest: boolean
  productUpdates: boolean
}

interface SettingsProps {
  profile: Profile
  onProfileChange: (profile: Profile) => void
  notifications: NotificationSettings
  onNotificationsChange: (settings: NotificationSettings) => void
  themePreference: ThemePreference
  onThemePreferenceChange: (theme: ThemePreference) => void
  density: Density
  onDensityChange: (density: Density) => void
}

const notificationRows: { key: keyof NotificationSettings; label: string; description: string }[] = [
  { key: 'mentions', label: 'Mentions', description: 'Email me when someone mentions me in a project note.' },
  { key: 'statusChanges', label: 'Status changes', description: 'Notify me when a project I own changes status.' },
  {
    key: 'budgetAlerts',
    label: 'Budget alerts',
    description: 'Warn me as soon as a project’s spending passes its budget.'
  },
  { key: 'weeklyDigest', label: 'Weekly digest', description: 'Send a Monday summary of progress across all projects.' },
  { key: 'productUpdates', label: 'Product updates', description: 'Occasional news about new Fieldnote features.' }
]

const themeOptions = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' }
]

const densityOptions = [
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'compact', label: 'Compact' }
]

type ProfileErrors = Partial<Record<keyof Profile, string>>

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const validateProfile = (profile: Profile): ProfileErrors => {
  const errors: ProfileErrors = {}

  if (!profile.name.trim()) errors.name = 'Enter your name.'
  else if (profile.name.trim().length < 2) errors.name = 'Name must be at least 2 characters.'

  if (!profile.email.trim()) errors.email = 'Enter your email address.'
  else if (!emailPattern.test(profile.email.trim())) errors.email = 'Enter an email address like name@example.com.'

  return errors
}

function ProfilePanel({ profile, onProfileChange }: Pick<SettingsProps, 'profile' | 'onProfileChange'>) {
  const toast = useToast()
  const [draft, setDraft] = useState<Profile>(profile)
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [submitted, setSubmitted] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)

  const update = (key: keyof Profile, value: string) => {
    const next = { ...draft, [key]: value }

    setDraft(next)
    if (submitted) setErrors(validateProfile(next))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors = validateProfile(draft)

    setSubmitted(true)
    setErrors(nextErrors)

    if (nextErrors.name) {
      nameRef.current?.focus()

      return
    }

    if (nextErrors.email) {
      emailRef.current?.focus()

      return
    }

    onProfileChange({ name: draft.name.trim(), email: draft.email.trim() })
    toast.create({ title: 'Profile saved', description: 'Your profile details were updated.', variant: 'success' })
  }

  return (
    <Card as="section" aria-labelledby="fn-profile-title" className="fn-panel">
      <SectionHeader
        id="fn-profile-title"
        title="Profile"
        description="How teammates see you across Fieldnote."
        headingLevel={2}
        size="sm"
      />
      <form noValidate onSubmit={handleSubmit} className="fn-settings-form">
        <Field invalid={Boolean(errors.name)}>
          <Label htmlFor="fn-profile-name">Name</Label>
          <Input
            id="fn-profile-name"
            ref={nameRef}
            name="name"
            autoComplete="name"
            required
            value={draft.name}
            onChange={event => update('name', event.target.value)}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? 'fn-profile-name-error' : undefined}
          />
          <FieldError id="fn-profile-name-error" message={errors.name} />
        </Field>
        <Field invalid={Boolean(errors.email)}>
          <Label htmlFor="fn-profile-email">Email</Label>
          <Input
            id="fn-profile-email"
            ref={emailRef}
            name="email"
            type="email"
            autoComplete="email"
            required
            value={draft.email}
            onChange={event => update('email', event.target.value)}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'fn-profile-email-error' : undefined}
          />
          <FieldError id="fn-profile-email-error" message={errors.email} />
        </Field>
        <div className="fn-form-actions">
          <Button type="submit">Save profile</Button>
        </div>
      </form>
    </Card>
  )
}

export function Settings({
  profile,
  onProfileChange,
  notifications,
  onNotificationsChange,
  themePreference,
  onThemePreferenceChange,
  density,
  onDensityChange
}: SettingsProps) {
  return (
    <div className="fn-page">
      <PageHeader eyebrow="Account" title="Settings" description="Manage your profile, notifications and appearance." />

      <Tabs defaultValue="profile" className="fn-settings-tabs">
        <TabsList aria-label="Settings sections">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
        </TabsList>

        <TabsPanel value="profile">
          <ProfilePanel profile={profile} onProfileChange={onProfileChange} />
        </TabsPanel>

        <TabsPanel value="notifications">
          <Card as="section" aria-labelledby="fn-notifications-title" className="fn-panel">
            <SectionHeader
              id="fn-notifications-title"
              title="Notifications"
              description="Choose what Fieldnote tells you about. Changes apply right away."
              headingLevel={2}
              size="sm"
            />
            <div className="fn-settings-rows">
              {notificationRows.map(row => {
                const id = `fn-notify-${row.key}`

                return (
                  <SettingsRow key={row.key} controlId={id} label={row.label} description={row.description}>
                    <Switch
                      id={id}
                      checked={notifications[row.key]}
                      onChange={event => onNotificationsChange({ ...notifications, [row.key]: event.target.checked })}
                      aria-describedby={`${id}-description`}
                    />
                  </SettingsRow>
                )
              })}
            </div>
          </Card>
        </TabsPanel>

        <TabsPanel value="appearance">
          <Card as="section" aria-labelledby="fn-appearance-title" className="fn-panel">
            <SectionHeader
              id="fn-appearance-title"
              title="Appearance"
              description="Adjust how Fieldnote looks on this device."
              headingLevel={2}
              size="sm"
            />
            <div className="fn-settings-rows">
              <SettingsRow
                label="Theme"
                description="System follows your operating system’s light or dark setting."
              >
                {control => (
                  <Segmented
                    {...control}
                    role="radiogroup"
                    name="fn-theme"
                    options={themeOptions}
                    value={themePreference}
                    onValueChange={value => {
                      if (value === 'light' || value === 'dark' || value === 'system') onThemePreferenceChange(value)
                    }}
                  />
                )}
              </SettingsRow>
              <SettingsRow label="Density" description="Compact tightens spacing in tables, forms and panels.">
                {control => (
                  <Segmented
                    {...control}
                    role="radiogroup"
                    name="fn-density"
                    options={densityOptions}
                    value={density}
                    onValueChange={value => {
                      if (value === 'comfortable' || value === 'compact') onDensityChange(value)
                    }}
                  />
                )}
              </SettingsRow>
            </div>
          </Card>
        </TabsPanel>
      </Tabs>
    </div>
  )
}
