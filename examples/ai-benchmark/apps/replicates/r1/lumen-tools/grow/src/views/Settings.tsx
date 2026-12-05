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

export type ThemePref = 'light' | 'dark' | 'system'
export type Density = 'comfortable' | 'compact'

export const isThemePref = (v: string): v is ThemePref => v === 'light' || v === 'dark' || v === 'system'
export const isDensity = (v: string): v is Density => v === 'comfortable' || v === 'compact'

interface Props {
  theme: ThemePref
  density: Density
  onTheme: (t: ThemePref) => void
  onDensity: (d: Density) => void
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function ProfileForm() {
  const toast = useToast()
  const [name, setName] = useState('Ana Ríos')
  const [email, setEmail] = useState('ana@example.com')
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const e: { name?: string; email?: string } = {}
    if (!name.trim()) e.name = 'Enter your name.'
    if (!email.trim()) e.email = 'Enter your email.'
    else if (!emailPattern.test(email.trim())) e.email = 'Enter a valid email address.'
    setErrors(e)
    if (e.name) return document.getElementById('profile-name')?.focus()
    if (e.email) return document.getElementById('profile-email')?.focus()
    toast.create({ title: 'Profile saved', variant: 'success' })
  }

  return (
    <form noValidate onSubmit={submit} className="settings-form">
      <Field invalid={Boolean(errors.name)}>
        <Label htmlFor="profile-name">Name</Label>
        <Input
          id="profile-name"
          autoComplete="name"
          value={name}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'profile-name-err' : undefined}
          onChange={e => setName(e.target.value)}
        />
        {errors.name && <FieldError id="profile-name-err" message={errors.name} />}
      </Field>
      <Field invalid={Boolean(errors.email)}>
        <Label htmlFor="profile-email">Email</Label>
        <Input
          id="profile-email"
          type="email"
          autoComplete="email"
          value={email}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'profile-email-err' : undefined}
          onChange={e => setEmail(e.target.value)}
        />
        {errors.email && <FieldError id="profile-email-err" message={errors.email} />}
      </Field>
      <div>
        <Button type="submit">Save</Button>
      </div>
    </form>
  )
}

const notificationItems = [
  { id: 'n-email', label: 'Email digest', description: 'A weekly summary of project progress.', on: true },
  { id: 'n-risk', label: 'At-risk alerts', description: 'Get notified when a project moves to at risk.', on: true },
  { id: 'n-budget', label: 'Budget warnings', description: 'Alert me when spending exceeds a project budget.', on: false },
  { id: 'n-mentions', label: 'Mentions', description: 'Notify me when a teammate mentions me.', on: true },
  { id: 'n-due', label: 'Due date reminders', description: 'Remind me two days before a project is due.', on: false }
]

export function Settings({ theme, density, onTheme, onDensity }: Props) {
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
          <div className="tab-panel">
            <ProfileForm />
          </div>
        </TabsPanel>
        <TabsPanel value="notifications">
          <div className="tab-panel">
            <Card>
              <CardHeader>
                <CardTitle as="h2">Notifications</CardTitle>
                <CardDescription>Choose what Fieldnote tells you about.</CardDescription>
              </CardHeader>
              <CardContent>
                {notificationItems.map(item => (
                  <SettingsRow key={item.id} controlId={item.id} label={item.label} description={item.description}>
                    <Switch id={item.id} defaultChecked={item.on} aria-describedby={`${item.id}-description`} />
                  </SettingsRow>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsPanel>
        <TabsPanel value="appearance">
          <div className="tab-panel">
            <Card>
              <CardHeader>
                <CardTitle as="h2">Appearance</CardTitle>
                <CardDescription>Theme and spacing apply immediately.</CardDescription>
              </CardHeader>
              <CardContent>
                <SettingsRow label="Theme" description="Light, dark, or follow your system.">
                  {control => (
                    <Segmented
                      {...control}
                      aria-label="Theme"
                      value={theme}
                      options={[
                        { value: 'light', label: 'Light' },
                        { value: 'dark', label: 'Dark' },
                        { value: 'system', label: 'System' }
                      ]}
                      onValueChange={v => {
                        if (isThemePref(v)) onTheme(v)
                      }}
                    />
                  )}
                </SettingsRow>
                <SettingsRow label="Density" description="Compact tightens spacing and control sizes.">
                  {control => (
                    <Segmented
                      {...control}
                      aria-label="Density"
                      value={density}
                      options={[
                        { value: 'comfortable', label: 'Comfortable' },
                        { value: 'compact', label: 'Compact' }
                      ]}
                      onValueChange={v => {
                        if (isDensity(v)) onDensity(v)
                      }}
                    />
                  )}
                </SettingsRow>
              </CardContent>
            </Card>
          </div>
        </TabsPanel>
      </Tabs>
    </>
  )
}
