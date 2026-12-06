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
  Segmented,
  SettingsRow,
  Switch,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
  useToast
} from '@santi020k/lumen-react'
import { type FormEvent, useId, useRef, useState } from 'react'
import type { Density, ThemePreference } from '../lib'

interface SettingsProps {
  density: Density
  onDensityChange: (density: Density) => void
  onThemePreferenceChange: (theme: ThemePreference) => void
  themePreference: ThemePreference
}

interface ProfileErrors {
  email?: string | undefined
  name?: string | undefined
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const validateProfile = (name: string, email: string): ProfileErrors => ({
  name: name.trim() ? undefined : 'Enter your name.',
  email: !email.trim()
    ? 'Enter your email address.'
    : EMAIL_PATTERN.test(email.trim())
      ? undefined
      : 'Enter an email address like name@example.com.'
})

const ProfilePanel = () => {
  const id = useId()
  const toast = useToast()
  const [name, setName] = useState('Ana Ríos')
  const [email, setEmail] = useState('ana@fieldnote.example')
  const [errors, setErrors] = useState<ProfileErrors>({})
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()

    const next = validateProfile(name, email)

    setErrors(next)

    if (next.name) {
      nameRef.current?.focus()

      return
    }

    if (next.email) {
      emailRef.current?.focus()

      return
    }

    toast.create({ title: 'Profile saved', description: 'Your profile details were updated.', variant: 'success' })
  }

  return (
    <Card as="section" aria-labelledby={`${id}-title`}>
      <CardHeader>
        <CardTitle as="h2" id={`${id}-title`}>
          Profile
        </CardTitle>
        <CardDescription>How your name and email appear to teammates.</CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={handleSubmit} className="fn-form-stack fn-profile-form" aria-labelledby={`${id}-title`}>
          <Field invalid={errors.name !== undefined}>
            <Label htmlFor={`${id}-name`}>Name</Label>
            <Input
              ref={nameRef}
              id={`${id}-name`}
              name="name"
              autoComplete="name"
              required
              value={name}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? `${id}-name-error` : undefined}
              onChange={event => {
                setName(event.currentTarget.value)
                if (errors.name) setErrors(current => ({ ...current, name: undefined }))
              }}
            />
            <FieldError id={`${id}-name-error`} message={errors.name} />
          </Field>
          <Field invalid={errors.email !== undefined}>
            <Label htmlFor={`${id}-email`}>Email</Label>
            <Input
              ref={emailRef}
              id={`${id}-email`}
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? `${id}-email-error` : undefined}
              onChange={event => {
                setEmail(event.currentTarget.value)
                if (errors.email) setErrors(current => ({ ...current, email: undefined }))
              }}
            />
            <FieldError id={`${id}-email-error`} message={errors.email} />
          </Field>
          <div>
            <Button type="submit">Save profile</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

const notificationSettings = [
  { id: 'notify-mentions', label: 'Mentions', description: 'Email me when a teammate mentions me in a project.' },
  { id: 'notify-due', label: 'Due date reminders', description: 'Remind me two days before a project I own is due.' },
  { id: 'notify-budget', label: 'Budget alerts', description: 'Alert me when a project spends more than its budget.' },
  { id: 'notify-status', label: 'Status changes', description: 'Notify me when a project moves to at risk or done.' },
  { id: 'notify-digest', label: 'Weekly digest', description: 'Send a Monday summary of progress across all projects.' }
] as const

type NotificationId = (typeof notificationSettings)[number]['id']

const NotificationsPanel = () => {
  const id = useId()
  const [enabled, setEnabled] = useState<Record<NotificationId, boolean>>({
    'notify-mentions': true,
    'notify-due': true,
    'notify-budget': true,
    'notify-status': false,
    'notify-digest': false
  })

  return (
    <Card as="section" aria-labelledby={`${id}-title`}>
      <CardHeader>
        <CardTitle as="h2" id={`${id}-title`}>
          Notifications
        </CardTitle>
        <CardDescription>Choose which updates reach you. Changes apply immediately.</CardDescription>
      </CardHeader>
      <CardContent>
        {notificationSettings.map(setting => (
          <SettingsRow key={setting.id} label={setting.label} description={setting.description}>
            {control => (
              <Switch
                {...control}
                checked={enabled[setting.id]}
                onChange={event => {
                  const checked = event.currentTarget.checked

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

const themeOptions: Array<{ value: ThemePreference; label: string }> = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' }
]

const densityOptions: Array<{ value: Density; label: string }> = [
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'compact', label: 'Compact' }
]

const isThemePreference = (value: string): value is ThemePreference => themeOptions.some(o => o.value === value)
const isDensity = (value: string): value is Density => densityOptions.some(o => o.value === value)

interface AppearancePanelProps extends SettingsProps {}

const AppearancePanel = ({ density, onDensityChange, onThemePreferenceChange, themePreference }: AppearancePanelProps) => {
  const id = useId()

  return (
    <Card as="section" aria-labelledby={`${id}-title`}>
      <CardHeader>
        <CardTitle as="h2" id={`${id}-title`}>
          Appearance
        </CardTitle>
        <CardDescription>Adjust how Fieldnote looks on this device.</CardDescription>
      </CardHeader>
      <CardContent>
        <SettingsRow label="Theme" description="Use a light or dark theme, or follow your system setting.">
          {control => (
            <Segmented
              {...control}
              name="theme"
              value={themePreference}
              options={themeOptions}
              onValueChange={value => {
                if (isThemePreference(value)) onThemePreferenceChange(value)
              }}
            />
          )}
        </SettingsRow>
        <SettingsRow label="Density" description="Compact tightens spacing so more fits on screen.">
          {control => (
            <Segmented
              {...control}
              name="density"
              value={density}
              options={densityOptions}
              onValueChange={value => {
                if (isDensity(value)) onDensityChange(value)
              }}
            />
          )}
        </SettingsRow>
      </CardContent>
    </Card>
  )
}

export const Settings = (props: SettingsProps) => (
  <div className="fn-page">
    <header className="fn-page-header">
      <div>
        <h1 className="fn-page-title">Settings</h1>
        <p className="fn-page-subtitle">Manage your profile, notifications and appearance.</p>
      </div>
    </header>
    <Tabs defaultValue="profile" className="fn-settings-tabs">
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
