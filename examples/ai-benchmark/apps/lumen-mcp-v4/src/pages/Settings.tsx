import { useRef, useState, type FormEvent } from 'react'
import {
  Button,
  Card,
  Field,
  FieldError,
  Input,
  Label,
  RadioGroup,
  SettingsRow,
  Switch,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
  useToast
} from '@santi020k/lumen-react'
import type { Density, ThemePreference } from '../lib'

interface SettingsProps {
  themePreference: ThemePreference
  onThemePreferenceChange: (value: ThemePreference) => void
  density: Density
  onDensityChange: (value: Density) => void
}

export function Settings(props: SettingsProps) {
  return (
    <div className="page">
      <header className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-lede">Manage your profile, notifications and how Fieldnote looks.</p>
      </header>
      <Tabs defaultValue="profile" className="settings-tabs">
        <TabsList aria-label="Settings sections">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
        </TabsList>
        <TabsPanel value="profile">
          <ProfileSettings />
        </TabsPanel>
        <TabsPanel value="notifications">
          <NotificationSettings />
        </TabsPanel>
        <TabsPanel value="appearance">
          <AppearanceSettings {...props} />
        </TabsPanel>
      </Tabs>
    </div>
  )
}

interface ProfileErrors {
  name?: string
  email?: string
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u

const validateProfile = (name: string, email: string): ProfileErrors => {
  const errors: ProfileErrors = {}
  if (!name.trim()) errors.name = 'Enter your name.'
  if (!email.trim()) errors.email = 'Enter your email address.'
  else if (!emailPattern.test(email.trim())) errors.email = 'Enter a valid email address, like name@example.com.'
  return errors
}

function ProfileSettings() {
  const [name, setName] = useState('Ana Ríos')
  const [email, setEmail] = useState('ana@fieldnote.app')
  const [submitted, setSubmitted] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const toast = useToast()
  const errors = submitted ? validateProfile(name, email) : {}

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const found = validateProfile(name, email)
    if (found.name) {
      nameRef.current?.focus()
      return
    }
    if (found.email) {
      emailRef.current?.focus()
      return
    }
    toast.create({ title: 'Profile saved', description: 'Your profile details were updated.', variant: 'success' })
  }

  return (
    <Card as="section" aria-labelledby="profile-heading" className="settings-card">
      <h2 id="profile-heading" className="panel-title">
        Profile
      </h2>
      <p className="panel-lede">This information appears on projects you own.</p>
      <form noValidate onSubmit={handleSubmit} className="settings-form">
        <Field invalid={Boolean(errors.name)}>
          <Label htmlFor="profile-name">Name</Label>
          <Input
            ref={nameRef}
            id="profile-name"
            name="name"
            autoComplete="name"
            required
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? 'profile-name-error' : undefined}
            value={name}
            onChange={event => setName(event.target.value)}
          />
          {errors.name && <FieldError id="profile-name-error" message={errors.name} />}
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
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'profile-email-error' : undefined}
            value={email}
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

const notificationOptions = [
  { id: 'notify-mentions', label: 'Mentions', description: 'When someone mentions you in a comment.', initial: true },
  { id: 'notify-status', label: 'Status changes', description: 'When a project you own changes status.', initial: true },
  { id: 'notify-budget', label: 'Budget alerts', description: 'When a project spends more than its budget.', initial: true },
  { id: 'notify-digest', label: 'Weekly digest', description: 'A Monday summary of progress across projects.', initial: false },
  { id: 'notify-due', label: 'Due date reminders', description: 'Three days before a project is due.', initial: false }
] as const

function NotificationSettings() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(notificationOptions.map(option => [option.id, option.initial]))
  )

  return (
    <Card as="section" aria-labelledby="notifications-heading" className="settings-card">
      <h2 id="notifications-heading" className="panel-title">
        Notifications
      </h2>
      <p className="panel-lede">Choose what Fieldnote tells you about. Changes apply immediately.</p>
      <div className="settings-rows">
        {notificationOptions.map(option => (
          <SettingsRow key={option.id} controlId={option.id} label={option.label} description={option.description}>
            {control => (
              <Switch
                {...control}
                checked={enabled[option.id] ?? false}
                onChange={event => setEnabled(previous => ({ ...previous, [option.id]: event.target.checked }))}
              />
            )}
          </SettingsRow>
        ))}
      </div>
    </Card>
  )
}

const themeChoices: ReadonlyArray<{ value: ThemePreference; label: string; hint: string }> = [
  { value: 'light', label: 'Light', hint: 'Always use the light theme.' },
  { value: 'dark', label: 'Dark', hint: 'Always use the dark theme.' },
  { value: 'system', label: 'System', hint: 'Match your device setting.' }
]

const densityChoices: ReadonlyArray<{ value: Density; label: string; hint: string }> = [
  { value: 'comfortable', label: 'Comfortable', hint: 'Roomier controls and spacing.' },
  { value: 'compact', label: 'Compact', hint: 'Tighter spacing to fit more on screen.' }
]

function AppearanceSettings({ themePreference, onThemePreferenceChange, density, onDensityChange }: SettingsProps) {
  return (
    <Card as="section" aria-labelledby="appearance-heading" className="settings-card">
      <h2 id="appearance-heading" className="panel-title">
        Appearance
      </h2>
      <p className="panel-lede">Theme and density apply across the whole app.</p>
      <div className="appearance-groups">
        <RadioGroup className="choice-group">
          <legend className="choice-group__legend">Theme</legend>
          {themeChoices.map(choice => (
            <label key={choice.value} className="choice">
              <input
                type="radio"
                name="theme"
                value={choice.value}
                checked={themePreference === choice.value}
                onChange={() => onThemePreferenceChange(choice.value)}
                aria-describedby={`theme-${choice.value}-hint`}
              />
              <span className="choice__text">
                <span className="choice__label">{choice.label}</span>
                <span id={`theme-${choice.value}-hint`} className="choice__hint">
                  {choice.hint}
                </span>
              </span>
            </label>
          ))}
        </RadioGroup>
        <RadioGroup className="choice-group">
          <legend className="choice-group__legend">Density</legend>
          {densityChoices.map(choice => (
            <label key={choice.value} className="choice">
              <input
                type="radio"
                name="density"
                value={choice.value}
                checked={density === choice.value}
                onChange={() => onDensityChange(choice.value)}
                aria-describedby={`density-${choice.value}-hint`}
              />
              <span className="choice__text">
                <span className="choice__label">{choice.label}</span>
                <span id={`density-${choice.value}-hint`} className="choice__hint">
                  {choice.hint}
                </span>
              </span>
            </label>
          ))}
        </RadioGroup>
      </div>
    </Card>
  )
}
