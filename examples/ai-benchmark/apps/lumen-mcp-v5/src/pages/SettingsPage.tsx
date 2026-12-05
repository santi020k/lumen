import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Button,
  Card,
  Field,
  FieldError,
  Input,
  Label,
  PageHeader,
  RadioCard,
  RadioGroup,
  SectionHeader,
  SettingsRow,
  Switch,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
  useToast
} from '@santi020k/lumen-react'
import { Icon, Monitor, Moon, Rows2, Rows4, Sun } from '@santi020k/lumen-react/icons'

export type ThemePreference = 'light' | 'dark' | 'system'
export type Density = 'comfortable' | 'compact'

interface SettingsPageProps {
  themePreference: ThemePreference
  onThemePreferenceChange: (value: ThemePreference) => void
  density: Density
  onDensityChange: (value: Density) => void
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface ProfileErrors {
  name?: string
  email?: string
}

function validateProfile(name: string, email: string): ProfileErrors {
  const errors: ProfileErrors = {}

  if (name.trim() === '') errors.name = 'Enter your name.'
  else if (name.trim().length < 2) errors.name = 'Name must be at least 2 characters.'

  if (email.trim() === '') errors.email = 'Enter your email address.'
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter an email address like name@example.com.'

  return errors
}

function ProfilePanel() {
  const toast = useToast()
  const [name, setName] = useState('Ana Ríos')
  const [email, setEmail] = useState('ana@fieldnote.app')
  const [submitted, setSubmitted] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const errors = submitted ? validateProfile(name, email) : {}

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)

    const nextErrors = validateProfile(name, email)

    if (nextErrors.name) {
      nameRef.current?.focus()

      return
    }

    if (nextErrors.email) {
      emailRef.current?.focus()

      return
    }

    toast.create({ title: 'Profile saved', description: 'Your profile details were updated.', variant: 'success' })
  }

  return (
    <Card as="section" aria-labelledby="profile-title">
      <SectionHeader
        headingLevel={2}
        size="sm"
        title={<span id="profile-title">Profile</span>}
        description="How your name and email appear to teammates."
      />
      <form className="settings-form" noValidate onSubmit={handleSubmit}>
        <Field invalid={Boolean(errors.name)}>
          <Label htmlFor="profile-name">Name</Label>
          <Input
            id="profile-name"
            ref={nameRef}
            name="name"
            autoComplete="name"
            required
            value={name}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? 'profile-name-error' : undefined}
            onChange={event => setName(event.target.value)}
          />
          {errors.name && <FieldError id="profile-name-error" message={errors.name} />}
        </Field>
        <Field invalid={Boolean(errors.email)}>
          <Label htmlFor="profile-email">Email</Label>
          <Input
            id="profile-email"
            ref={emailRef}
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'profile-email-error' : undefined}
            onChange={event => setEmail(event.target.value)}
          />
          {errors.email && <FieldError id="profile-email-error" message={errors.email} />}
        </Field>
        <div className="form-actions">
          <Button type="submit">Save profile</Button>
        </div>
      </form>
    </Card>
  )
}

interface NotificationSetting {
  id: string
  label: string
  description: string
}

const notificationSettings: NotificationSetting[] = [
  { id: 'notify-mentions', label: 'Mentions', description: 'Email me when a teammate mentions me in a comment.' },
  { id: 'notify-status', label: 'Status changes', description: 'Notify me when a project I own changes status.' },
  { id: 'notify-budget', label: 'Budget alerts', description: 'Warn me when a project spends more than its budget.' },
  { id: 'notify-digest', label: 'Weekly digest', description: 'Send a Monday summary of progress across all projects.' },
  { id: 'notify-due', label: 'Due date reminders', description: 'Remind me three days before a project is due.' }
]

function NotificationsPanel() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    'notify-mentions': true,
    'notify-status': true,
    'notify-budget': true,
    'notify-digest': false,
    'notify-due': false
  })

  return (
    <Card as="section" aria-labelledby="notifications-title">
      <SectionHeader
        headingLevel={2}
        size="sm"
        title={<span id="notifications-title">Notifications</span>}
        description="Choose which updates reach you. Changes apply immediately."
      />
      <div className="settings-rows">
        {notificationSettings.map(setting => (
          <SettingsRow key={setting.id} label={setting.label} description={setting.description}>
            {control => (
              <Switch
                {...control}
                checked={enabled[setting.id] ?? false}
                onChange={event => {
                  const { checked } = event.target

                  setEnabled(current => ({ ...current, [setting.id]: checked }))
                }}
              />
            )}
          </SettingsRow>
        ))}
      </div>
    </Card>
  )
}

const themeChoices: { value: ThemePreference, label: string, hint: string, icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', hint: 'Bright surfaces', icon: Sun },
  { value: 'dark', label: 'Dark', hint: 'Dim surfaces for low light', icon: Moon },
  { value: 'system', label: 'System', hint: 'Follow your device setting', icon: Monitor }
]

const densityChoices: { value: Density, label: string, hint: string, icon: typeof Sun }[] = [
  { value: 'comfortable', label: 'Comfortable', hint: 'More breathing room', icon: Rows2 },
  { value: 'compact', label: 'Compact', hint: 'Fit more on screen', icon: Rows4 }
]

function AppearancePanel({ themePreference, onThemePreferenceChange, density, onDensityChange }: SettingsPageProps) {
  return (
    <Card as="section" aria-labelledby="appearance-title">
      <SectionHeader
        headingLevel={2}
        size="sm"
        title={<span id="appearance-title">Appearance</span>}
        description="Adjust the color theme and spacing of the interface."
      />
      <div className="appearance-grid">
        <RadioGroup className="choice-group">
          <legend className="choice-group__legend">Theme</legend>
          {themeChoices.map(choice => (
            <RadioCard
              key={choice.value}
              name="theme-preference"
              value={choice.value}
              label={choice.label}
              description={choice.hint}
              icon={<Icon icon={choice.icon} />}
              checked={themePreference === choice.value}
              onChange={() => onThemePreferenceChange(choice.value)}
            />
          ))}
        </RadioGroup>
        <RadioGroup className="choice-group">
          <legend className="choice-group__legend">Density</legend>
          {densityChoices.map(choice => (
            <RadioCard
              key={choice.value}
              name="density"
              value={choice.value}
              label={choice.label}
              description={choice.hint}
              icon={<Icon icon={choice.icon} />}
              checked={density === choice.value}
              onChange={() => onDensityChange(choice.value)}
            />
          ))}
        </RadioGroup>
      </div>
    </Card>
  )
}

export function SettingsPage(props: SettingsPageProps) {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Manage your profile, notifications and how Fieldnote looks."
      />
      <Tabs defaultValue="profile" className="settings-tabs">
        <TabsList aria-label="Settings sections">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
        </TabsList>
        <TabsPanel value="profile">
          <ProfilePanel />
        </TabsPanel>
        <TabsPanel value="notifications">
          <NotificationsPanel />
        </TabsPanel>
        <TabsPanel value="appearance">
          <AppearancePanel {...props} />
        </TabsPanel>
      </Tabs>
    </div>
  )
}
