import { useState, type FormEvent } from 'react'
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
  Form,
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
import {
  useDensity,
  type Density,
  type NotificationSettings,
  type Profile,
  type ThemePreference
} from '../lib/preferences'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type ProfileErrors = Partial<Record<keyof Profile, string>>

const validateProfile = (profile: Profile): ProfileErrors => {
  const errors: ProfileErrors = {}

  if (!profile.name.trim()) errors.name = 'Enter your name.'

  if (!profile.email.trim()) errors.email = 'Enter your email address.'
  else if (!emailPattern.test(profile.email.trim())) errors.email = 'Enter an email address like name@example.com.'

  return errors
}

interface ProfilePanelProps {
  profile: Profile
  onSave: (profile: Profile) => void
}

function ProfilePanel({ profile, onSave }: ProfilePanelProps) {
  const density = useDensity()
  const toast = useToast()
  const [draft, setDraft] = useState<Profile>(profile)
  const [touched, setTouched] = useState<Partial<Record<keyof Profile, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const errors = validateProfile(draft)

  const visibleError = (key: keyof Profile): string | undefined => (submitted || touched[key] ? errors[key] : undefined)

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()

    setSubmitted(true)

    if (errors.name) {
      document.getElementById('profile-name')?.focus()

      return
    }

    if (errors.email) {
      document.getElementById('profile-email')?.focus()

      return
    }

    onSave({ email: draft.email.trim(), name: draft.name.trim() })

    toast.create({ title: 'Profile saved', description: 'Your profile details are up to date.', variant: 'success' })
  }

  const nameError = visibleError('name')
  const emailError = visibleError('email')

  return (
    <Card as="section" aria-labelledby="profile-heading" density={density}>
      <Form aria-labelledby="profile-heading" noValidate onSubmit={handleSubmit}>
        <CardHeader>
          <CardTitle as="h2" id="profile-heading">
            Profile
          </CardTitle>
          <CardDescription>How your name and email appear to teammates.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="fn-form-grid">
            <Field invalid={Boolean(nameError)}>
              <Label htmlFor="profile-name">Name</Label>
              <Input
                aria-describedby={nameError ? 'profile-name-error' : undefined}
                aria-invalid={nameError ? true : undefined}
                autoComplete="name"
                id="profile-name"
                name="name"
                required
                value={draft.name}
                onBlur={() => setTouched(current => ({ ...current, name: true }))}
                onChange={event => setDraft(current => ({ ...current, name: event.target.value }))}
              />
              <FieldError id="profile-name-error" message={nameError} />
            </Field>
            <Field invalid={Boolean(emailError)}>
              <Label htmlFor="profile-email">Email</Label>
              <Input
                aria-describedby={emailError ? 'profile-email-error' : undefined}
                aria-invalid={emailError ? true : undefined}
                autoComplete="email"
                id="profile-email"
                name="email"
                required
                type="email"
                value={draft.email}
                onBlur={() => setTouched(current => ({ ...current, email: true }))}
                onChange={event => setDraft(current => ({ ...current, email: event.target.value }))}
              />
              <FieldError id="profile-email-error" message={emailError} />
            </Field>
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit">Save profile</Button>
        </CardFooter>
      </Form>
    </Card>
  )
}

const notificationRows: { key: keyof NotificationSettings; label: string; description: string }[] = [
  {
    description: 'Status changes, new owners and edits on projects you follow.',
    key: 'projectUpdates',
    label: 'Project updates'
  },
  {
    description: 'Alert me as soon as a project spends more than its budget.',
    key: 'budgetAlerts',
    label: 'Budget alerts'
  },
  {
    description: 'Notify me when a teammate mentions me in a comment.',
    key: 'mentions',
    label: 'Mentions'
  },
  {
    description: 'Remind me three days before a project I own is due.',
    key: 'dueDateReminders',
    label: 'Due date reminders'
  },
  {
    description: 'A Monday email summarizing progress across the portfolio.',
    key: 'weeklyDigest',
    label: 'Weekly digest'
  }
]

interface NotificationsPanelProps {
  notifications: NotificationSettings
  onChange: (notifications: NotificationSettings) => void
}

function NotificationsPanel({ notifications, onChange }: NotificationsPanelProps) {
  const density = useDensity()

  return (
    <Card as="section" aria-labelledby="notifications-heading" density={density}>
      <CardHeader>
        <CardTitle as="h2" id="notifications-heading">
          Notifications
        </CardTitle>
        <CardDescription>Choose what Fieldnote tells you about. Changes apply right away.</CardDescription>
      </CardHeader>
      <CardContent>
        {notificationRows.map(row => (
          <SettingsRow controlId={`notify-${row.key}`} description={row.description} key={row.key} label={row.label}>
            {control => (
              <Switch
                {...control}
                checked={notifications[row.key]}
                onChange={event => onChange({ ...notifications, [row.key]: event.target.checked })}
              />
            )}
          </SettingsRow>
        ))}
      </CardContent>
    </Card>
  )
}

const themeChoices: { value: ThemePreference; label: string; description: string }[] = [
  { description: 'Bright surfaces for well-lit rooms.', label: 'Light', value: 'light' },
  { description: 'Dim surfaces that are easier on the eyes at night.', label: 'Dark', value: 'dark' },
  { description: 'Follow your operating system setting.', label: 'System', value: 'system' }
]

const densityChoices: { value: Density; label: string; description: string }[] = [
  { description: 'Generous spacing for focused reading.', label: 'Comfortable', value: 'comfortable' },
  { description: 'Tighter spacing to fit more on screen.', label: 'Compact', value: 'compact' }
]

interface AppearancePanelProps {
  density: Density
  themePreference: ThemePreference
  onDensityChange: (density: Density) => void
  onThemePreferenceChange: (theme: ThemePreference) => void
}

function AppearancePanel({ density, themePreference, onDensityChange, onThemePreferenceChange }: AppearancePanelProps) {
  return (
    <Card as="section" aria-labelledby="appearance-heading" density={density}>
      <CardHeader>
        <CardTitle as="h2" id="appearance-heading">
          Appearance
        </CardTitle>
        <CardDescription>Theme and spacing apply across the whole app.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="fn-appearance">
          <RadioGroup>
            <legend className="fn-legend">Theme</legend>
            {themeChoices.map(choice => (
              <label className="fn-choice" key={choice.value}>
                <input
                  aria-describedby={`theme-${choice.value}-description`}
                  checked={themePreference === choice.value}
                  name="theme"
                  type="radio"
                  value={choice.value}
                  onChange={() => onThemePreferenceChange(choice.value)}
                />
                <span className="fn-choice__text">
                  <span className="fn-choice__label">{choice.label}</span>
                  <span className="fn-choice__description" id={`theme-${choice.value}-description`}>
                    {choice.description}
                  </span>
                </span>
              </label>
            ))}
          </RadioGroup>
          <RadioGroup>
            <legend className="fn-legend">Density</legend>
            {densityChoices.map(choice => (
              <label className="fn-choice" key={choice.value}>
                <input
                  aria-describedby={`density-${choice.value}-description`}
                  checked={density === choice.value}
                  name="density"
                  type="radio"
                  value={choice.value}
                  onChange={() => onDensityChange(choice.value)}
                />
                <span className="fn-choice__text">
                  <span className="fn-choice__label">{choice.label}</span>
                  <span className="fn-choice__description" id={`density-${choice.value}-description`}>
                    {choice.description}
                  </span>
                </span>
              </label>
            ))}
          </RadioGroup>
        </div>
      </CardContent>
    </Card>
  )
}

interface SettingsProps {
  density: Density
  notifications: NotificationSettings
  profile: Profile
  themePreference: ThemePreference
  onDensityChange: (density: Density) => void
  onNotificationsChange: (notifications: NotificationSettings) => void
  onProfileChange: (profile: Profile) => void
  onThemePreferenceChange: (theme: ThemePreference) => void
}

export function Settings({
  density,
  notifications,
  profile,
  themePreference,
  onDensityChange,
  onNotificationsChange,
  onProfileChange,
  onThemePreferenceChange
}: SettingsProps) {
  return (
    <div className="fn-page fn-page--narrow">
      <header className="fn-page-header">
        <h1 className="fn-page-title">Settings</h1>
        <p className="fn-page-lede">Manage your profile, notifications and how Fieldnote looks.</p>
      </header>

      <Tabs defaultValue="profile">
        <TabsList aria-label="Settings sections">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
        </TabsList>
        <TabsPanel className="fn-tab-panel" value="profile">
          <ProfilePanel profile={profile} onSave={onProfileChange} />
        </TabsPanel>
        <TabsPanel className="fn-tab-panel" value="notifications">
          <NotificationsPanel notifications={notifications} onChange={onNotificationsChange} />
        </TabsPanel>
        <TabsPanel className="fn-tab-panel" value="appearance">
          <AppearancePanel
            density={density}
            themePreference={themePreference}
            onDensityChange={onDensityChange}
            onThemePreferenceChange={onThemePreferenceChange}
          />
        </TabsPanel>
      </Tabs>
    </div>
  )
}
