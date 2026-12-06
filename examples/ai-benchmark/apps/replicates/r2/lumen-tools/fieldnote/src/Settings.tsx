import { useState, type FormEvent } from 'react'
import {
  Button,
  Card,
  CardContent,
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

export type ThemeChoice = 'light' | 'dark' | 'system'
export type DensityChoice = 'comfortable' | 'compact'

interface Props {
  theme: ThemeChoice
  setTheme: (t: ThemeChoice) => void
  density: DensityChoice
  setDensity: (d: DensityChoice) => void
}

const notificationItems = [
  { id: 'n-email', label: 'Email digest', description: 'A weekly summary of project progress and deadlines.', on: true },
  { id: 'n-risk', label: 'At-risk alerts', description: 'Get notified when a project is marked at risk.', on: true },
  { id: 'n-budget', label: 'Budget warnings', description: 'Alert me when spending goes over a project budget.', on: true },
  { id: 'n-mentions', label: 'Mentions', description: 'Notify me when a teammate mentions me in an update.', on: false },
  { id: 'n-product', label: 'Product news', description: 'Occasional news about new Fieldnote features.', on: false }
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

function ProfileForm() {
  const toast = useToast()
  const [name, setName] = useState('Ana Ríos')
  const [email, setEmail] = useState('ana@example.com')
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: { name?: string; email?: string } = {}

    if (!name.trim()) next.name = 'Enter your name.'
    if (!email.trim()) next.email = 'Enter your email.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.'
    setErrors(next)

    if (Object.keys(next).length === 0) toast.create({ title: 'Profile saved', variant: 'success' })
  }

  return (
    <form noValidate onSubmit={submit} className="form-stack settings-form" aria-label="Profile">
      <Field invalid={Boolean(errors.name)}>
        <Label htmlFor="profile-name">Name</Label>
        <Input
          id="profile-name"
          value={name}
          autoComplete="name"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'profile-name-error' : undefined}
          onChange={e => setName(e.currentTarget.value)}
        />
        {errors.name && <FieldError id="profile-name-error" message={errors.name} />}
      </Field>
      <Field invalid={Boolean(errors.email)}>
        <Label htmlFor="profile-email">Email</Label>
        <Input
          id="profile-email"
          type="email"
          value={email}
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'profile-email-error' : undefined}
          onChange={e => setEmail(e.currentTarget.value)}
        />
        {errors.email && <FieldError id="profile-email-error" message={errors.email} />}
      </Field>
      <div>
        <Button type="submit">Save</Button>
      </div>
    </form>
  )
}

export function Settings({ theme, setTheme, density, setDensity }: Props) {
  return (
    <>
      <h2 className="page-title">Settings</h2>
      <Tabs defaultValue="profile">
        <TabsList aria-label="Settings sections">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
        </TabsList>
        <TabsPanel value="profile">
          <div className="settings-panel">
            <ProfileForm />
          </div>
        </TabsPanel>
        <TabsPanel value="notifications">
          <div className="settings-panel">
            <Card>
              <CardContent>
                {notificationItems.map(item => (
                  <SettingsRow key={item.id} label={item.label} description={item.description}>
                    {control => <Switch {...control} name={item.id} defaultChecked={item.on} />}
                  </SettingsRow>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsPanel>
        <TabsPanel value="appearance">
          <div className="settings-panel">
            <Card>
              <CardContent>
                <SettingsRow label="Theme" description="Choose light, dark, or follow your system setting.">
                  {control => (
                    <Segmented
                      {...control}
                      options={themeOptions}
                      value={theme}
                      onValueChange={v => {
                        if (v === 'light' || v === 'dark' || v === 'system') setTheme(v)
                      }}
                    />
                  )}
                </SettingsRow>
                <SettingsRow label="Density" description="Compact tightens spacing and control sizes across the app.">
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
          </div>
        </TabsPanel>
      </Tabs>
    </>
  )
}
