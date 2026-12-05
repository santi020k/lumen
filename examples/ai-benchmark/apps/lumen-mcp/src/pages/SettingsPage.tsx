import { type FormEvent, useState } from 'react'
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
  RadioGroup,
  SettingsRow,
  Stack,
  Switch,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
  useToast
} from '@santi020k/lumen-react'
import type { Density, ThemePreference } from '../App'

interface SettingsPageProps {
  density: Density
  onDensityChange: (density: Density) => void
  onThemeChange: (theme: ThemePreference) => void
  theme: ThemePreference
}

export function SettingsPage({ density, onDensityChange, onThemeChange, theme }: SettingsPageProps) {
  return (
    <div className="page">
      <PageHeader description="Manage your profile, notifications and appearance." headingLevel={1} title="Settings" />
      <Tabs className="settings-tabs" defaultValue="profile">
        <TabsList aria-label="Settings sections">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
        </TabsList>
        <TabsPanel value="profile">
          <ProfileSettings density={density} />
        </TabsPanel>
        <TabsPanel value="notifications">
          <NotificationSettings density={density} />
        </TabsPanel>
        <TabsPanel value="appearance">
          <AppearanceSettings
            density={density}
            onDensityChange={onDensityChange}
            onThemeChange={onThemeChange}
            theme={theme}
          />
        </TabsPanel>
      </Tabs>
    </div>
  )
}

type ProfileErrors = Partial<Record<'name' | 'email', string>>

const validateProfile = (name: string, email: string): ProfileErrors => {
  const errors: ProfileErrors = {}
  if (!name.trim()) errors.name = 'Enter your name.'
  if (!email.trim()) errors.email = 'Enter your email address.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Enter an email address like name@example.com.'
  return errors
}

function ProfileSettings({ density }: { density: Density }) {
  const toast = useToast()
  const [name, setName] = useState('Ana Ríos')
  const [email, setEmail] = useState('ana.rios@fieldnote.app')
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [submitted, setSubmitted] = useState(false)

  const revalidate = (nextName: string, nextEmail: string) => {
    if (submitted) setErrors(validateProfile(nextName, nextEmail))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validateProfile(name, email)
    setErrors(nextErrors)
    setSubmitted(true)
    if (nextErrors.name) {
      document.getElementById('profile-name')?.focus()
      return
    }
    if (nextErrors.email) {
      document.getElementById('profile-email')?.focus()
      return
    }
    toast.create({ title: 'Profile saved', description: 'Your profile details are up to date.', variant: 'success' })
  }

  return (
    <form aria-labelledby="profile-title" noValidate onSubmit={handleSubmit}>
      <Card density={density}>
      <CardHeader>
        <CardTitle as="h2" id="profile-title">
          Profile
        </CardTitle>
        <CardDescription>How teammates see you across Fieldnote.</CardDescription>
      </CardHeader>
      <CardContent>
        <Stack gap="group">
          <Field invalid={Boolean(errors.name)}>
            <Label htmlFor="profile-name">Full name</Label>
            <Input
              aria-describedby={errors.name ? 'profile-name-error' : undefined}
              aria-invalid={Boolean(errors.name)}
              autoComplete="name"
              id="profile-name"
              name="name"
              onChange={(event) => {
                setName(event.target.value)
                revalidate(event.target.value, email)
              }}
              required
              value={name}
            />
            {errors.name && <FieldError id="profile-name-error" message={errors.name} />}
          </Field>
          <Field invalid={Boolean(errors.email)}>
            <Label htmlFor="profile-email">Email</Label>
            <Input
              aria-describedby={errors.email ? 'profile-email-error' : undefined}
              aria-invalid={Boolean(errors.email)}
              autoComplete="email"
              id="profile-email"
              inputMode="email"
              name="email"
              onChange={(event) => {
                setEmail(event.target.value)
                revalidate(name, event.target.value)
              }}
              required
              type="email"
              value={email}
            />
            {errors.email && <FieldError id="profile-email-error" message={errors.email} />}
          </Field>
        </Stack>
      </CardContent>
      <CardFooter>
        <Button type="submit">Save profile</Button>
      </CardFooter>
      </Card>
    </form>
  )
}

interface NotificationOption {
  description: string
  id: string
  label: string
}

const notificationOptions: NotificationOption[] = [
  { id: 'notify-mentions', label: 'Mentions', description: 'Email me when a teammate mentions me in a project.' },
  { id: 'notify-status', label: 'Status changes', description: 'Alert me when a project I own changes status.' },
  { id: 'notify-budget', label: 'Budget warnings', description: 'Warn me when a project spends more than its budget.' },
  { id: 'notify-due', label: 'Due date reminders', description: 'Remind me three days before a project is due.' },
  { id: 'notify-digest', label: 'Weekly digest', description: 'Send a Monday summary of progress across all projects.' }
]

function NotificationSettings({ density }: { density: Density }) {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    'notify-mentions': true,
    'notify-status': true,
    'notify-budget': true,
    'notify-due': false,
    'notify-digest': false
  })

  return (
    <Card as="section" aria-labelledby="notifications-title" density={density}>
      <CardHeader>
        <CardTitle as="h2" id="notifications-title">
          Notifications
        </CardTitle>
        <CardDescription>Choose which updates reach you. Changes apply immediately.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="settings-rows">
          {notificationOptions.map((option) => (
            <SettingsRow controlId={option.id} description={option.description} key={option.id} label={option.label}>
              {(control) => (
                <Switch
                  {...control}
                  checked={enabled[option.id] ?? false}
                  onChange={(event) => {
                    const checked = event.target.checked
                    setEnabled((current) => ({ ...current, [option.id]: checked }))
                  }}
                />
              )}
            </SettingsRow>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

interface AppearanceSettingsProps {
  density: Density
  onDensityChange: (density: Density) => void
  onThemeChange: (theme: ThemePreference) => void
  theme: ThemePreference
}

const themeOptions: Array<{ description: string; label: string; value: ThemePreference }> = [
  { value: 'light', label: 'Light', description: 'Bright surfaces with dark text.' },
  { value: 'dark', label: 'Dark', description: 'Dim surfaces that are easier on the eyes at night.' },
  { value: 'system', label: 'System', description: 'Follow your operating system setting.' }
]

const densityOptions: Array<{ description: string; label: string; value: Density }> = [
  { value: 'comfortable', label: 'Comfortable', description: 'Generous spacing between content.' },
  { value: 'compact', label: 'Compact', description: 'Tighter spacing to fit more on screen.' }
]

function AppearanceSettings({ density, onDensityChange, onThemeChange, theme }: AppearanceSettingsProps) {
  return (
    <Card as="section" aria-labelledby="appearance-title" density={density}>
      <CardHeader>
        <CardTitle as="h2" id="appearance-title">
          Appearance
        </CardTitle>
        <CardDescription>Adjust how Fieldnote looks on this device.</CardDescription>
      </CardHeader>
      <CardContent>
        <Stack gap="section">
          <RadioGroup>
            <legend className="group-legend">Theme</legend>
            {themeOptions.map((option) => (
              <label className="choice" key={option.value}>
                <input
                  checked={theme === option.value}
                  name="theme"
                  onChange={() => onThemeChange(option.value)}
                  type="radio"
                  value={option.value}
                />
                <span className="choice__text">
                  <span className="choice__label">{option.label}</span>
                  <span className="choice__description">{option.description}</span>
                </span>
              </label>
            ))}
          </RadioGroup>
          <RadioGroup>
            <legend className="group-legend">Density</legend>
            {densityOptions.map((option) => (
              <label className="choice" key={option.value}>
                <input
                  checked={density === option.value}
                  name="density"
                  onChange={() => onDensityChange(option.value)}
                  type="radio"
                  value={option.value}
                />
                <span className="choice__text">
                  <span className="choice__label">{option.label}</span>
                  <span className="choice__description">{option.description}</span>
                </span>
              </label>
            ))}
          </RadioGroup>
        </Stack>
      </CardContent>
    </Card>
  )
}
