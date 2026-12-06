import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { usePreferences, type Density, type ThemePreference } from '@/components/preferences'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface ProfileErrors {
  name?: string
  email?: string
}

function validateProfile(name: string, email: string): ProfileErrors {
  const errors: ProfileErrors = {}
  if (!name.trim()) errors.name = 'Enter your name.'
  if (!email.trim()) errors.email = 'Enter your email address.'
  else if (!emailPattern.test(email.trim())) errors.email = 'Enter an email address like name@example.com.'
  return errors
}

function ProfileTab() {
  const [name, setName] = useState('Ana Ríos')
  const [email, setEmail] = useState('ana@fieldnote.example')
  const [submitted, setSubmitted] = useState(false)
  const errors = submitted ? validateProfile(name, email) : {}

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const next = validateProfile(name, email)
    if (next.name) {
      document.getElementById('profile-name')?.focus()
      return
    }
    if (next.email) {
      document.getElementById('profile-email')?.focus()
      return
    }
    toast.success('Profile saved')
  }

  return (
    <Card>
      <form noValidate onSubmit={handleSubmit} className="contents">
        <CardHeader>
          <CardTitle>
            <h2>Profile</h2>
          </CardTitle>
          <CardDescription>How your name and email appear to teammates.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup className="max-w-md">
            <Field data-invalid={errors.name ? true : undefined}>
              <FieldLabel htmlFor="profile-name">Name</FieldLabel>
              <Input
                id="profile-name"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? 'profile-name-error' : undefined}
              />
              {errors.name && <FieldError id="profile-name-error">{errors.name}</FieldError>}
            </Field>
            <Field data-invalid={errors.email ? true : undefined}>
              <FieldLabel htmlFor="profile-email">Email</FieldLabel>
              <Input
                id="profile-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? 'profile-email-error' : 'profile-email-hint'}
              />
              {errors.email ? (
                <FieldError id="profile-email-error">{errors.email}</FieldError>
              ) : (
                <FieldDescription id="profile-email-hint">Used for notifications and sign-in.</FieldDescription>
              )}
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit">Save profile</Button>
        </CardFooter>
      </form>
    </Card>
  )
}

const notificationOptions = [
  {
    id: 'notify-status',
    title: 'Status changes',
    description: 'When a project you own moves to a new status.',
    defaultOn: true
  },
  {
    id: 'notify-budget',
    title: 'Budget alerts',
    description: 'When a project’s spending passes its budget.',
    defaultOn: true
  },
  {
    id: 'notify-mentions',
    title: 'Mentions',
    description: 'When a teammate mentions you in an update.',
    defaultOn: true
  },
  {
    id: 'notify-due',
    title: 'Due date reminders',
    description: 'Three days before a project you own is due.',
    defaultOn: false
  },
  {
    id: 'notify-digest',
    title: 'Weekly digest',
    description: 'A Monday email summarising progress across all projects.',
    defaultOn: false
  }
] as const

function NotificationsTab() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(notificationOptions.map((o) => [o.id, o.defaultOn]))
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Notifications</h2>
        </CardTitle>
        <CardDescription>Choose which updates Fieldnote sends you.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col">
          {notificationOptions.map((option, index) => (
            <li key={option.id}>
              {index > 0 && <FieldSeparator className="my-3 compact:my-1.5" />}
              <Field orientation="horizontal" className="items-start justify-between gap-4">
                <FieldContent>
                  <FieldLabel id={`${option.id}-label`} htmlFor={option.id}>
                    {option.title}
                  </FieldLabel>
                  <FieldDescription id={`${option.id}-description`}>{option.description}</FieldDescription>
                </FieldContent>
                <Switch
                  id={option.id}
                  className="mt-0.5"
                  checked={enabled[option.id] ?? false}
                  onCheckedChange={(checked) => setEnabled((prev) => ({ ...prev, [option.id]: checked }))}
                  aria-labelledby={`${option.id}-label`}
                  aria-describedby={`${option.id}-description`}
                />
              </Field>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

const themeOptions: ReadonlyArray<{ value: ThemePreference; label: string; description: string }> = [
  { value: 'light', label: 'Light', description: 'Bright surfaces and dark text.' },
  { value: 'dark', label: 'Dark', description: 'Dim surfaces that are easy on the eyes.' },
  { value: 'system', label: 'System', description: 'Match your device setting.' }
]

const densityOptions: ReadonlyArray<{ value: Density; label: string; description: string }> = [
  { value: 'comfortable', label: 'Comfortable', description: 'Roomier spacing for easier scanning.' },
  { value: 'compact', label: 'Compact', description: 'Tighter spacing to fit more on screen.' }
]

interface ChoiceGroupProps<T extends string> {
  name: string
  legend: string
  description: string
  options: ReadonlyArray<{ value: T; label: string; description: string }>
  value: T
  onChange: (value: T) => void
  columns: string
}

function ChoiceGroup<T extends string>({
  name,
  legend,
  description,
  options,
  value,
  onChange,
  columns
}: ChoiceGroupProps<T>) {
  return (
    <FieldSet>
      <FieldLegend id={`${name}-legend`}>{legend}</FieldLegend>
      <FieldDescription id={`${name}-description`}>{description}</FieldDescription>
      <RadioGroup
        name={name}
        value={value}
        aria-labelledby={`${name}-legend`}
        aria-describedby={`${name}-description`}
        onValueChange={(next) => {
          const match = options.find((option) => option.value === next)
          if (match) onChange(match.value)
        }}
        className={columns}
      >
        {options.map((option) => {
          const id = `${name}-${option.value}`
          return (
            <FieldLabel key={option.value} htmlFor={id}>
              <Field orientation="horizontal">
                <RadioGroupItem
                  value={option.value}
                  id={id}
                  aria-labelledby={`${id}-title`}
                  aria-describedby={`${id}-description`}
                />
                <FieldContent>
                  <FieldTitle id={`${id}-title`}>{option.label}</FieldTitle>
                  <FieldDescription id={`${id}-description`}>{option.description}</FieldDescription>
                </FieldContent>
              </Field>
            </FieldLabel>
          )
        })}
      </RadioGroup>
    </FieldSet>
  )
}

function AppearanceTab() {
  const { theme, setTheme, density, setDensity } = usePreferences()
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Appearance</h2>
        </CardTitle>
        <CardDescription>Changes apply immediately.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <ChoiceGroup
            name="theme"
            legend="Theme"
            description="Pick a colour theme for the interface."
            options={themeOptions}
            value={theme}
            onChange={setTheme}
            columns="grid gap-3 sm:grid-cols-3"
          />
          <FieldSeparator />
          <ChoiceGroup
            name="density"
            legend="Density"
            description="Adjust the spacing of pages, cards and tables."
            options={densityOptions}
            value={density}
            onChange={setDensity}
            columns="grid gap-3 sm:grid-cols-2"
          />
        </FieldGroup>
      </CardContent>
    </Card>
  )
}

export function SettingsPage() {
  return (
    <div className="page-stack">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your profile, notifications and how Fieldnote looks.</p>
      </div>
      <Tabs defaultValue="profile" className="gap-4">
        <TabsList aria-label="Settings sections" className="w-full sm:w-fit">
          <TabsTrigger value="profile" className="sm:px-4">
            Profile
          </TabsTrigger>
          <TabsTrigger value="notifications" className="sm:px-4">
            Notifications
          </TabsTrigger>
          <TabsTrigger value="appearance" className="sm:px-4">
            Appearance
          </TabsTrigger>
        </TabsList>
        <TabsContent value="profile">
          <ProfileTab />
        </TabsContent>
        <TabsContent value="notifications">
          <NotificationsTab />
        </TabsContent>
        <TabsContent value="appearance">
          <AppearanceTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
