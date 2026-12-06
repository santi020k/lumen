import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { toast } from '@/components/ui/toast'
import { PageHeading, cardDensity, stackGap } from '@/components/page-heading'
import { usePreferences, type Density, type ThemeChoice } from '@/lib/preferences'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function ProfileTab() {
  const [name, setName] = useState('Ana Ríos')
  const [email, setEmail] = useState('ana@fieldnote.app')
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: { name?: string; email?: string } = {}
    if (!name.trim()) next.name = 'Enter your name.'
    if (!email.trim()) next.email = 'Enter your email address.'
    else if (!emailPattern.test(email.trim())) next.email = 'Enter a valid email address, like name@example.com.'
    setErrors(next)
    if (next.name || next.email) return
    toast.add({ title: 'Profile saved', description: 'Your profile details were updated.', type: 'success' })
  }

  return (
    <Card className={cardDensity}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>How you appear to the rest of the team.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field data-invalid={errors.name ? true : undefined}>
              <FieldLabel htmlFor="profile-name">Name</FieldLabel>
              <Input
                id="profile-name"
                autoComplete="name"
                value={name}
                onChange={e => setName(e.target.value)}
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
                onChange={e => setEmail(e.target.value)}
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
  { id: 'email-digest', label: 'Weekly email digest', description: 'A summary of progress and deadlines every Monday.', on: true },
  { id: 'at-risk', label: 'At-risk alerts', description: 'Get notified when a project is flagged as at risk.', on: true },
  { id: 'budget', label: 'Budget warnings', description: 'Alert me when spending goes over a project budget.', on: true },
  { id: 'mentions', label: 'Mentions and comments', description: 'Notify me when a teammate mentions me.', on: false },
  { id: 'product', label: 'Product updates', description: 'Occasional news about new Fieldnote features.', on: false }
]

function NotificationsTab() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>(
    Object.fromEntries(notificationOptions.map(o => [o.id, o.on]))
  )

  return (
    <Card className={cardDensity}>
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
        <CardDescription>Choose what Fieldnote tells you about.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          {notificationOptions.map(option => (
            <Field key={option.id} orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor={`notify-${option.id}`}>{option.label}</FieldLabel>
                <FieldDescription id={`notify-${option.id}-description`}>{option.description}</FieldDescription>
              </FieldContent>
              <Switch
                id={`notify-${option.id}`}
                aria-describedby={`notify-${option.id}-description`}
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

function isThemeChoice(value: string | undefined): value is ThemeChoice {
  return value === 'light' || value === 'dark' || value === 'system'
}

function isDensity(value: string | undefined): value is Density {
  return value === 'comfortable' || value === 'compact'
}

function AppearanceTab() {
  const { theme, setTheme, density, setDensity } = usePreferences()

  return (
    <Card className={cardDensity}>
      <CardHeader>
        <CardTitle>Appearance</CardTitle>
        <CardDescription>Make Fieldnote look and feel the way you like.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Field>
            <FieldLabel id="theme-label">Theme</FieldLabel>
            <ToggleGroup
              aria-labelledby="theme-label"
              variant="outline"
              value={[theme]}
              onValueChange={values => {
                const next = values[0]
                if (isThemeChoice(next)) setTheme(next)
              }}
            >
              <ToggleGroupItem value="light">Light</ToggleGroupItem>
              <ToggleGroupItem value="dark">Dark</ToggleGroupItem>
              <ToggleGroupItem value="system">System</ToggleGroupItem>
            </ToggleGroup>
            <FieldDescription>System follows your device setting.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel id="density-label">Density</FieldLabel>
            <ToggleGroup
              aria-labelledby="density-label"
              variant="outline"
              value={[density]}
              onValueChange={values => {
                const next = values[0]
                if (isDensity(next)) setDensity(next)
              }}
            >
              <ToggleGroupItem value="comfortable">Comfortable</ToggleGroupItem>
              <ToggleGroupItem value="compact">Compact</ToggleGroupItem>
            </ToggleGroup>
            <FieldDescription>Compact tightens spacing in cards, lists and tables.</FieldDescription>
          </Field>
        </FieldGroup>
      </CardContent>
    </Card>
  )
}

export function SettingsPage() {
  return (
    <div className={stackGap}>
      <PageHeading title="Settings" description="Manage your profile, alerts and how the app looks." />
      <Tabs defaultValue="profile" className="max-w-2xl">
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
