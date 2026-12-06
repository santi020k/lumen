import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  FieldError,
  Input,
  Label,
  PageHeader,
  RadioGroup,
  SettingsRow,
  Switch,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
  useToast
} from '@santi020k/lumen-react'
import { useRef, useState, type FormEvent } from 'react'
import type { Density, ThemePreference } from '../model'

interface SettingsViewProps {
  themePreference: ThemePreference
  onThemePreferenceChange: (value: ThemePreference) => void
  density: Density
  onDensityChange: (value: Density) => void
}

interface ProfileErrors {
  name?: string
  email?: string
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const validateProfile = (name: string, email: string): ProfileErrors => {
  const errors: ProfileErrors = {}
  if (name.trim() === '') errors.name = 'Enter your name.'
  else if (name.trim().length < 2) errors.name = 'Name must be at least 2 characters.'
  if (email.trim() === '') errors.email = 'Enter your email address.'
  else if (!emailPattern.test(email.trim())) errors.email = 'Enter an email address like name@example.com.'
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
    toast.create({ title: 'Profile saved', description: 'Your profile details are up to date.', variant: 'success' })
  }

  return (
    <Card as="section" aria-labelledby="profile-heading">
      <CardHeader>
        <CardTitle as="h2" id="profile-heading">
          Profile
        </CardTitle>
        <CardDescription>How teammates see you across Fieldnote.</CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={handleSubmit} className="settings-form">
          <Field invalid={Boolean(errors.name)}>
            <Label htmlFor="profile-name">Name</Label>
            <Input
              ref={nameRef}
              id="profile-name"
              name="name"
              autoComplete="name"
              required
              value={name}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? 'profile-name-error' : undefined}
              onChange={event => setName(event.target.value)}
            />
            <FieldError id="profile-name-error" message={errors.name} />
          </Field>
          <Field invalid={Boolean(errors.email)}>
            <Label htmlFor="profile-email">Email</Label>
            <Input
              ref={emailRef}
              id="profile-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? 'profile-email-error' : undefined}
              onChange={event => setEmail(event.target.value)}
            />
            <FieldError id="profile-email-error" message={errors.email} />
          </Field>
          <div className="form-actions">
            <Button type="submit">Save profile</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

const notificationSettings = [
  {
    id: 'notify-mentions',
    label: 'Mentions',
    description: 'Email me when someone mentions me in a project note.',
    defaultOn: true
  },
  {
    id: 'notify-status',
    label: 'Status changes',
    description: 'Notify me when a project I own changes status.',
    defaultOn: true
  },
  {
    id: 'notify-budget',
    label: 'Budget alerts',
    description: 'Warn me as soon as a project spends more than its budget.',
    defaultOn: true
  },
  {
    id: 'notify-digest',
    label: 'Weekly digest',
    description: 'Send a Monday summary of progress across all projects.',
    defaultOn: false
  },
  {
    id: 'notify-due',
    label: 'Due date reminders',
    description: 'Remind me three days before a project is due.',
    defaultOn: false
  }
] as const

function NotificationsPanel() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(notificationSettings.map(setting => [setting.id, setting.defaultOn]))
  )

  return (
    <Card as="section" aria-labelledby="notifications-heading">
      <CardHeader>
        <CardTitle as="h2" id="notifications-heading">
          Notifications
        </CardTitle>
        <CardDescription>Choose which updates reach you. Changes apply immediately.</CardDescription>
      </CardHeader>
      <CardContent className="settings-rows">
        {notificationSettings.map(setting => (
          <SettingsRow
            key={setting.id}
            id={`${setting.id}-row`}
            controlId={setting.id}
            label={setting.label}
            description={setting.description}
          >
            {controlProps => (
              <Switch
                {...controlProps}
                checked={enabled[setting.id] ?? false}
                onChange={event => {
                  const checked = event.target.checked
                  setEnabled(current => ({ ...current, [setting.id]: checked }))
                }}
              />
            )}
          </SettingsRow>
        ))}
      </CardContent>
    </Card>
  )
}

const themeChoices: ReadonlyArray<{ value: ThemePreference; label: string; hint: string }> = [
  { value: 'light', label: 'Light', hint: 'Bright surfaces' },
  { value: 'dark', label: 'Dark', hint: 'Dim surfaces' },
  { value: 'system', label: 'System', hint: 'Follow your device' }
]

const densityChoices: ReadonlyArray<{ value: Density; label: string; hint: string }> = [
  { value: 'comfortable', label: 'Comfortable', hint: 'Roomier spacing' },
  { value: 'compact', label: 'Compact', hint: 'Fit more on screen' }
]

function AppearancePanel({
  themePreference,
  onThemePreferenceChange,
  density,
  onDensityChange
}: SettingsViewProps) {
  return (
    <Card as="section" aria-labelledby="appearance-heading">
      <CardHeader>
        <CardTitle as="h2" id="appearance-heading">
          Appearance
        </CardTitle>
        <CardDescription>Theme and spacing apply to this browser right away.</CardDescription>
      </CardHeader>
      <CardContent className="settings-form">
        <RadioGroup className="choice-group">
          <legend>Theme</legend>
          {themeChoices.map(choice => (
            <label key={choice.value} className="choice">
              <input
                type="radio"
                name="theme"
                value={choice.value}
                checked={themePreference === choice.value}
                onChange={() => onThemePreferenceChange(choice.value)}
              />
              <span>
                {choice.label}
                <span className="muted choice__hint"> · {choice.hint}</span>
              </span>
            </label>
          ))}
        </RadioGroup>
        <RadioGroup className="choice-group">
          <legend>Density</legend>
          {densityChoices.map(choice => (
            <label key={choice.value} className="choice">
              <input
                type="radio"
                name="density"
                value={choice.value}
                checked={density === choice.value}
                onChange={() => onDensityChange(choice.value)}
              />
              <span>
                {choice.label}
                <span className="muted choice__hint"> · {choice.hint}</span>
              </span>
            </label>
          ))}
        </RadioGroup>
      </CardContent>
    </Card>
  )
}

export function SettingsView(props: SettingsViewProps) {
  return (
    <div className="page">
      <PageHeader title="Settings" description="Manage your profile, notifications and appearance." />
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
