import { useState, type FormEvent } from 'react'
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
import type { Density, ThemeMode } from '../lib'

const notificationItems = [
  { id: 'n-comments', label: 'Comments and mentions', description: 'Email me when someone mentions me or replies to my comment.' },
  { id: 'n-status', label: 'Status changes', description: 'Tell me when a project moves to at risk or done.' },
  { id: 'n-budget', label: 'Budget alerts', description: 'Warn me when spending goes over a project budget.' },
  { id: 'n-digest', label: 'Weekly digest', description: 'Send a Monday summary of progress across all projects.' }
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

interface Props {
  themeMode: ThemeMode
  setThemeMode: (m: ThemeMode) => void
  density: Density
  setDensity: (d: Density) => void
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function ProfileForm() {
  const toast = useToast()
  const [name, setName] = useState('Ana Ríos')
  const [email, setEmail] = useState('ana@fieldnote.example')
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: { name?: string; email?: string } = {}
    if (!name.trim()) next.name = 'Enter your name.'
    if (!email.trim()) next.email = 'Enter your email.'
    else if (!emailPattern.test(email.trim())) next.email = 'Enter a valid email address.'
    setErrors(next)
    if (next.name) return document.getElementById('profile-name')?.focus()
    if (next.email) return document.getElementById('profile-email')?.focus()
    toast.create({ title: 'Profile saved', variant: 'success' })
  }

  return (
    <form className="form-stack settings-form" onSubmit={submit} noValidate>
      <Field invalid={Boolean(errors.name)}>
        <Label htmlFor="profile-name">Name</Label>
        <Input
          id="profile-name"
          name="name"
          autoComplete="name"
          value={name}
          aria-required="true"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'profile-name-error' : undefined}
          onChange={e => setName(e.target.value)}
        />
        {errors.name && <FieldError id="profile-name-error" message={errors.name} />}
      </Field>
      <Field invalid={Boolean(errors.email)}>
        <Label htmlFor="profile-email">Email</Label>
        <Input
          id="profile-email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          aria-required="true"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'profile-email-error' : undefined}
          onChange={e => setEmail(e.target.value)}
        />
        {errors.email && <FieldError id="profile-email-error" message={errors.email} />}
      </Field>
      <div>
        <Button type="submit">Save</Button>
      </div>
    </form>
  )
}

export function Settings({ themeMode, setThemeMode, density, setDensity }: Props) {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    'n-comments': true,
    'n-status': true,
    'n-budget': true,
    'n-digest': false
  })

  return (
    <>
      <h1>Settings</h1>
      <Tabs defaultValue="profile">
        <TabsList aria-label="Settings sections">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
        </TabsList>

        <TabsPanel value="profile">
          <Card density={density}>
            <CardHeader>
              <CardTitle as="h2">Profile</CardTitle>
              <CardDescription>How you appear to your teammates.</CardDescription>
            </CardHeader>
            <CardContent>
              <ProfileForm />
            </CardContent>
          </Card>
        </TabsPanel>

        <TabsPanel value="notifications">
          <Card density={density}>
            <CardHeader>
              <CardTitle as="h2">Notifications</CardTitle>
              <CardDescription>Choose what Fieldnote emails you about.</CardDescription>
            </CardHeader>
            <CardContent>
              {notificationItems.map(item => (
                <SettingsRow key={item.id} controlId={item.id} label={item.label} description={item.description}>
                  {control => (
                    <Switch
                      {...control}
                      name={item.id}
                      checked={enabled[item.id] ?? false}
                      onChange={e => setEnabled(s => ({ ...s, [item.id]: e.target.checked }))}
                    />
                  )}
                </SettingsRow>
              ))}
            </CardContent>
          </Card>
        </TabsPanel>

        <TabsPanel value="appearance">
          <Card density={density}>
            <CardHeader>
              <CardTitle as="h2">Appearance</CardTitle>
              <CardDescription>Theme and spacing preferences for this device.</CardDescription>
            </CardHeader>
            <CardContent>
              <SettingsRow
                controlId="theme-choice"
                label="Theme"
                description="System follows your operating system setting."
              >
                {control => (
                  <Segmented
                    {...control}
                    options={themeOptions}
                    value={themeMode}
                    onValueChange={v => {
                      if (v === 'light' || v === 'dark' || v === 'system') setThemeMode(v)
                    }}
                  />
                )}
              </SettingsRow>
              <SettingsRow
                controlId="density-choice"
                label="Density"
                description="Compact tightens controls and page spacing."
              >
                {control => (
                  <Segmented
                    {...control}
                    options={densityOptions}
                    value={density}
                    onValueChange={v => {
                      if (v === 'comfortable' || v === 'compact') setDensity(v)
                    }}
                  />
                )}
              </SettingsRow>
            </CardContent>
          </Card>
        </TabsPanel>
      </Tabs>
    </>
  )
}
