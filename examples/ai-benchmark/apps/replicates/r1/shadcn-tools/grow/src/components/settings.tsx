import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/components/ui/toast'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { usePreferences, type Density, type Theme } from '@/lib/preferences'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const notificationOptions = [
  { id: 'due', label: 'Due date reminders', description: 'Get a reminder two days before a project is due.', initial: true },
  { id: 'risk', label: 'At-risk alerts', description: 'Be told as soon as a project is flagged as at risk.', initial: true },
  { id: 'budget', label: 'Budget warnings', description: 'Notify me when spending goes over a project budget.', initial: false },
  { id: 'digest', label: 'Weekly digest', description: 'A Monday summary of progress across all projects.', initial: false }
]

export function Settings() {
  const { cardSize } = useCardSize()
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
        </TabsList>
        <TabsContent value="profile">
          <ProfileCard size={cardSize} />
        </TabsContent>
        <TabsContent value="notifications">
          <NotificationsCard size={cardSize} />
        </TabsContent>
        <TabsContent value="appearance">
          <AppearanceCard size={cardSize} />
        </TabsContent>
      </Tabs>
    </>
  )
}

function useCardSize() {
  const { density } = usePreferences()
  return { cardSize: density === 'compact' ? ('sm' as const) : ('default' as const) }
}

type CardSize = 'sm' | 'default'

function ProfileCard({ size }: { size: CardSize }) {
  const [name, setName] = useState('Ana Ríos')
  const [email, setEmail] = useState('ana@example.com')
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next: { name?: string; email?: string } = {}
    if (!name.trim()) next.name = 'Name is required.'
    if (!email.trim()) next.email = 'Email is required.'
    else if (!emailPattern.test(email.trim())) next.email = 'Enter a valid email address.'
    setErrors(next)
    if (next.name) document.getElementById('profile-name')?.focus()
    else if (next.email) document.getElementById('profile-email')?.focus()
    if (next.name || next.email) return
    toast.add({ title: 'Profile saved', type: 'success' })
  }

  return (
    <Card size={size} className="max-w-xl">
      <form onSubmit={submit} noValidate className="flex flex-col gap-(--card-spacing)">
        <CardHeader>
          <CardTitle>
            <h2>Profile</h2>
          </CardTitle>
          <CardDescription>How you appear to your teammates.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field data-invalid={errors.name ? true : undefined}>
              <FieldLabel htmlFor="profile-name">Name</FieldLabel>
              <Input
                id="profile-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? 'profile-name-error' : undefined}
              />
              <FieldError id="profile-name-error">{errors.name}</FieldError>
            </Field>
            <Field data-invalid={errors.email ? true : undefined}>
              <FieldLabel htmlFor="profile-email">Email</FieldLabel>
              <Input
                id="profile-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? 'profile-email-error' : undefined}
              />
              <FieldError id="profile-email-error">{errors.email}</FieldError>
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

function NotificationsCard({ size }: { size: CardSize }) {
  const [enabled, setEnabled] = useState<Record<string, boolean>>(
    Object.fromEntries(notificationOptions.map((o) => [o.id, o.initial]))
  )

  return (
    <Card size={size} className="max-w-xl">
      <CardHeader>
        <CardTitle>
          <h2>Notifications</h2>
        </CardTitle>
        <CardDescription>Choose what Fieldnote tells you about.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          {notificationOptions.map((o) => (
            <Field key={o.id} orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor={`notify-${o.id}`}>{o.label}</FieldLabel>
                <FieldDescription id={`notify-${o.id}-description`}>{o.description}</FieldDescription>
              </FieldContent>
              <Switch
                id={`notify-${o.id}`}
                aria-describedby={`notify-${o.id}-description`}
                checked={enabled[o.id] ?? false}
                onCheckedChange={(checked) => setEnabled((prev) => ({ ...prev, [o.id]: checked }))}
              />
            </Field>
          ))}
        </FieldGroup>
      </CardContent>
    </Card>
  )
}

function isTheme(value: string): value is Theme {
  return value === 'light' || value === 'dark' || value === 'system'
}

function isDensity(value: string): value is Density {
  return value === 'comfortable' || value === 'compact'
}

function AppearanceCard({ size }: { size: CardSize }) {
  const { theme, setTheme, density, setDensity } = usePreferences()

  return (
    <Card size={size} className="max-w-xl">
      <CardHeader>
        <CardTitle>
          <h2>Appearance</h2>
        </CardTitle>
        <CardDescription>Personalize how Fieldnote looks.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <FieldSet>
            <FieldLegend variant="label">Theme</FieldLegend>
            <ToggleGroup
              variant="outline"
              aria-label="Theme"
              value={[theme]}
              onValueChange={(value) => {
                const next = value[0]
                if (next && isTheme(next)) setTheme(next)
              }}
            >
              <ToggleGroupItem value="light">Light</ToggleGroupItem>
              <ToggleGroupItem value="dark">Dark</ToggleGroupItem>
              <ToggleGroupItem value="system">System</ToggleGroupItem>
            </ToggleGroup>
            <FieldDescription>System follows your device setting.</FieldDescription>
          </FieldSet>
          <FieldSet>
            <FieldLegend variant="label">Density</FieldLegend>
            <ToggleGroup
              variant="outline"
              aria-label="Density"
              value={[density]}
              onValueChange={(value) => {
                const next = value[0]
                if (next && isDensity(next)) setDensity(next)
              }}
            >
              <ToggleGroupItem value="comfortable">Comfortable</ToggleGroupItem>
              <ToggleGroupItem value="compact">Compact</ToggleGroupItem>
            </ToggleGroup>
            <FieldDescription>Compact tightens spacing across the app.</FieldDescription>
          </FieldSet>
        </FieldGroup>
      </CardContent>
    </Card>
  )
}
