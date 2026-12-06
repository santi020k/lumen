import { useState, type FormEvent } from 'react'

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
  FieldSet
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/components/ui/toast'
import { isDensity, isThemePref, usePrefs } from '@/lib/prefs'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function ProfileTab() {
  const [name, setName] = useState('Santiago Molina')
  const [email, setEmail] = useState('santi@example.com')
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const next: { name?: string; email?: string } = {}
    if (!name.trim()) next.name = 'Name is required.'
    if (!email.trim()) next.email = 'Email is required.'
    else if (!emailPattern.test(email.trim())) next.email = 'Enter a valid email address.'
    setErrors(next)
    if (next.name || next.email) {
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    toast.add({ title: 'Profile saved', type: 'success' })
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} noValidate>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>How you appear to your teammates.</CardDescription>
        </CardHeader>
        <CardContent className="py-(--density-pad)">
          <FieldGroup>
            <Field data-invalid={errors.name ? true : undefined}>
              <FieldLabel htmlFor="profile-name">Name</FieldLabel>
              <Input
                id="profile-name"
                value={name}
                onChange={e => setName(e.target.value)}
                autoComplete="name"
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
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? 'profile-email-error' : undefined}
              />
              {errors.email && <FieldError id="profile-email-error">{errors.email}</FieldError>}
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter>
          <Button type="submit">Save</Button>
        </CardFooter>
      </form>
    </Card>
  )
}

const notificationOptions = [
  { id: 'n-comments', label: 'Comments and mentions', description: 'Get notified when someone mentions you or replies.', on: true },
  { id: 'n-status', label: 'Status changes', description: 'Alert me when a project moves to a new status.', on: true },
  { id: 'n-budget', label: 'Budget warnings', description: 'Warn me when spending goes over a project budget.', on: true },
  { id: 'n-digest', label: 'Weekly digest', description: 'A summary of progress sent every Monday.', on: false },
  { id: 'n-product', label: 'Product updates', description: 'News about new Fieldnote features.', on: false }
]

function NotificationsTab() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(notificationOptions.map(o => [o.id, o.on]))
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
        <CardDescription>Choose what you want to hear about.</CardDescription>
      </CardHeader>
      <CardContent className="py-(--density-pad)">
        <FieldGroup>
          {notificationOptions.map(option => (
            <Field key={option.id} orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor={option.id}>{option.label}</FieldLabel>
                <FieldDescription>{option.description}</FieldDescription>
              </FieldContent>
              <Switch
                id={option.id}
                checked={enabled[option.id] ?? false}
                onCheckedChange={checked => setEnabled(prev => ({ ...prev, [option.id]: checked }))}
              />
            </Field>
          ))}
        </FieldGroup>
      </CardContent>
    </Card>
  )
}

const themeOptions = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' }
]

const densityOptions = [
  { value: 'comfortable', label: 'Comfortable', description: 'More breathing room between elements.' },
  { value: 'compact', label: 'Compact', description: 'Tighter spacing to fit more on screen.' }
]

function AppearanceTab() {
  const { theme, setTheme, density, setDensity } = usePrefs()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Appearance</CardTitle>
        <CardDescription>Customize how Fieldnote looks.</CardDescription>
      </CardHeader>
      <CardContent className="py-(--density-pad)">
        <FieldGroup>
          <FieldSet>
            <FieldLegend variant="label">Theme</FieldLegend>
            <RadioGroup
              value={theme}
              onValueChange={value => {
                if (isThemePref(value)) setTheme(value)
              }}
              aria-label="Theme"
            >
              {themeOptions.map(option => (
                <Field key={option.value} orientation="horizontal">
                  <RadioGroupItem value={option.value} id={`theme-${option.value}`} />
                  <FieldLabel htmlFor={`theme-${option.value}`}>{option.label}</FieldLabel>
                </Field>
              ))}
            </RadioGroup>
          </FieldSet>
          <FieldSet>
            <FieldLegend variant="label">Density</FieldLegend>
            <RadioGroup
              value={density}
              onValueChange={value => {
                if (isDensity(value)) setDensity(value)
              }}
              aria-label="Density"
            >
              {densityOptions.map(option => (
                <Field key={option.value} orientation="horizontal">
                  <RadioGroupItem value={option.value} id={`density-${option.value}`} />
                  <FieldContent>
                    <FieldLabel htmlFor={`density-${option.value}`}>{option.label}</FieldLabel>
                    <FieldDescription>{option.description}</FieldDescription>
                  </FieldContent>
                </Field>
              ))}
            </RadioGroup>
          </FieldSet>
        </FieldGroup>
      </CardContent>
    </Card>
  )
}

export function Settings() {
  return (
    <div className="flex max-w-2xl flex-col gap-(--density-gap)">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <Tabs defaultValue="profile" className="gap-(--density-gap)">
        <TabsList aria-label="Settings sections">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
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
