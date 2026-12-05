import { type FormEvent, useId, useRef, useState } from 'react'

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
  FieldSet,
  FieldTitle
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/components/ui/toast'
import { type Density, useDensity } from '@/hooks/use-density'
import type { ThemePreference } from '@/hooks/use-theme'

export interface Profile {
  name: string
  email: string
}

export type NotificationKey = 'mentions' | 'statusChanges' | 'budgetAlerts' | 'weeklyDigest' | 'productUpdates'
export type NotificationSettings = Record<NotificationKey, boolean>

const notificationOptions: { key: NotificationKey; title: string; description: string }[] = [
  { key: 'mentions', title: 'Mentions', description: 'Email me when a teammate mentions me in a project update.' },
  { key: 'statusChanges', title: 'Status changes', description: 'Notify me when a project I own changes status.' },
  { key: 'budgetAlerts', title: 'Budget alerts', description: 'Warn me as soon as a project spends more than its budget.' },
  { key: 'weeklyDigest', title: 'Weekly digest', description: 'A Monday summary of progress, risks and upcoming due dates.' },
  { key: 'productUpdates', title: 'Product updates', description: 'Occasional news about new Fieldnote features.' }
]

const themeOptions: { value: ThemePreference; title: string; description: string }[] = [
  { value: 'light', title: 'Light', description: 'Dark text on a light background.' },
  { value: 'dark', title: 'Dark', description: 'Light text on a dark background.' },
  { value: 'system', title: 'System', description: 'Follow your device setting.' }
]

const densityOptions: { value: Density; title: string; description: string }[] = [
  { value: 'comfortable', title: 'Comfortable', description: 'Roomier spacing for easy scanning.' },
  { value: 'compact', title: 'Compact', description: 'Tighter spacing to fit more on screen.' }
]

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface SettingsPageProps {
  profile: Profile
  onProfileChange: (profile: Profile) => void
  notifications: NotificationSettings
  onNotificationsChange: (settings: NotificationSettings) => void
  theme: ThemePreference
  onThemeChange: (theme: ThemePreference) => void
  onDensityChange: (density: Density) => void
}

function isTheme(value: string): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system'
}

function isDensity(value: string): value is Density {
  return value === 'comfortable' || value === 'compact'
}

export function SettingsPage(props: SettingsPageProps) {
  return (
    <div className="page">
      <div className="page-header">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground">Manage your profile, notifications and appearance.</p>
        </div>
      </div>

      <Tabs defaultValue="profile" className="gap-4">
        <TabsList aria-label="Settings sections">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
        </TabsList>
        <TabsContent value="profile">
          <ProfileForm profile={props.profile} onSave={props.onProfileChange} />
        </TabsContent>
        <TabsContent value="notifications">
          <NotificationsPanel settings={props.notifications} onChange={props.onNotificationsChange} />
        </TabsContent>
        <TabsContent value="appearance">
          <AppearancePanel
            theme={props.theme}
            onThemeChange={props.onThemeChange}
            onDensityChange={props.onDensityChange}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}

type ProfileErrors = Partial<Record<keyof Profile, string>>

function validateProfile(values: Profile): ProfileErrors {
  const errors: ProfileErrors = {}

  if (!values.name.trim()) errors.name = 'Enter your name.'
  if (!values.email.trim()) errors.email = 'Enter your email address.'
  else if (!emailPattern.test(values.email.trim())) errors.email = 'Enter an email address like name@example.com.'

  return errors
}

function ProfileForm({ profile, onSave }: { profile: Profile; onSave: (profile: Profile) => void }) {
  const id = useId()
  const density = useDensity()
  const [values, setValues] = useState<Profile>(profile)
  const [submitted, setSubmitted] = useState(false)
  const errors = submitted ? validateProfile(values) : {}
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    const nextErrors = validateProfile(values)

    if (nextErrors.name) {
      nameRef.current?.focus()

      return
    }

    if (nextErrors.email) {
      emailRef.current?.focus()

      return
    }

    const next = { name: values.name.trim(), email: values.email.trim() }
    setValues(next)
    setSubmitted(false)
    onSave(next)
    toast.add({ title: 'Profile saved', description: 'Your profile details were updated.', type: 'success' })
  }

  return (
    <Card size={density === 'compact' ? 'sm' : 'default'}>
      <form noValidate onSubmit={handleSubmit} aria-labelledby={`${id}-title`} className="flex flex-col gap-(--card-spacing)">
        <CardHeader>
          <CardTitle>
            <h2 id={`${id}-title`}>Profile</h2>
          </CardTitle>
          <CardDescription>How you appear to teammates in Fieldnote.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup className="max-w-md">
            <Field data-invalid={errors.name ? true : undefined}>
              <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
              <Input
                ref={nameRef}
                id={`${id}-name`}
                autoComplete="name"
                value={values.name}
                onChange={(event) => setValues({ ...values, name: event.target.value })}
                required
                aria-required="true"
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? `${id}-name-error` : undefined}
              />
              {errors.name && <FieldError id={`${id}-name-error`}>{errors.name}</FieldError>}
            </Field>
            <Field data-invalid={errors.email ? true : undefined}>
              <FieldLabel htmlFor={`${id}-email`}>Email</FieldLabel>
              <Input
                ref={emailRef}
                id={`${id}-email`}
                type="email"
                autoComplete="email"
                value={values.email}
                onChange={(event) => setValues({ ...values, email: event.target.value })}
                required
                aria-required="true"
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? `${id}-email-error` : `${id}-email-hint`}
              />
              {errors.email ? (
                <FieldError id={`${id}-email-error`}>{errors.email}</FieldError>
              ) : (
                <FieldDescription id={`${id}-email-hint`}>Used for notifications. Never shared.</FieldDescription>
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

function NotificationsPanel({
  settings,
  onChange
}: {
  settings: NotificationSettings
  onChange: (settings: NotificationSettings) => void
}) {
  const id = useId()
  const density = useDensity()

  return (
    <Card size={density === 'compact' ? 'sm' : 'default'}>
      <CardHeader>
        <CardTitle>
          <h2>Notifications</h2>
        </CardTitle>
        <CardDescription>Choose what Fieldnote tells you about.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup className={density === 'compact' ? 'gap-3' : undefined}>
          {notificationOptions.map((option) => (
            <Field key={option.key} orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor={`${id}-${option.key}`}>{option.title}</FieldLabel>
                <FieldDescription id={`${id}-${option.key}-description`}>{option.description}</FieldDescription>
              </FieldContent>
              <Switch
                id={`${id}-${option.key}`}
                checked={settings[option.key]}
                onCheckedChange={(checked) => onChange({ ...settings, [option.key]: checked })}
                aria-describedby={`${id}-${option.key}-description`}
              />
            </Field>
          ))}
        </FieldGroup>
      </CardContent>
    </Card>
  )
}

function AppearancePanel({
  theme,
  onThemeChange,
  onDensityChange
}: {
  theme: ThemePreference
  onThemeChange: (theme: ThemePreference) => void
  onDensityChange: (density: Density) => void
}) {
  const id = useId()
  const density = useDensity()

  return (
    <Card size={density === 'compact' ? 'sm' : 'default'}>
      <CardHeader>
        <CardTitle>
          <h2>Appearance</h2>
        </CardTitle>
        <CardDescription>Adjust how Fieldnote looks on this device.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <FieldSet>
            <FieldLegend variant="label">Theme</FieldLegend>
            <RadioGroup
              value={theme}
              onValueChange={(value) => {
                if (typeof value === 'string' && isTheme(value)) onThemeChange(value)
              }}
              aria-label="Theme"
              className="grid gap-2 sm:grid-cols-3"
            >
              {themeOptions.map((option) => (
                <FieldLabel key={option.value} htmlFor={`${id}-theme-${option.value}`}>
                  <Field orientation="horizontal">
                    <RadioGroupItem value={option.value} id={`${id}-theme-${option.value}`} />
                    <FieldContent>
                      <FieldTitle>{option.title}</FieldTitle>
                      <FieldDescription>{option.description}</FieldDescription>
                    </FieldContent>
                  </Field>
                </FieldLabel>
              ))}
            </RadioGroup>
          </FieldSet>

          <FieldSet>
            <FieldLegend variant="label">Density</FieldLegend>
            <RadioGroup
              value={density}
              onValueChange={(value) => {
                if (typeof value === 'string' && isDensity(value)) onDensityChange(value)
              }}
              aria-label="Density"
              className="grid gap-2 sm:grid-cols-2"
            >
              {densityOptions.map((option) => (
                <FieldLabel key={option.value} htmlFor={`${id}-density-${option.value}`}>
                  <Field orientation="horizontal">
                    <RadioGroupItem value={option.value} id={`${id}-density-${option.value}`} />
                    <FieldContent>
                      <FieldTitle>{option.title}</FieldTitle>
                      <FieldDescription>{option.description}</FieldDescription>
                    </FieldContent>
                  </Field>
                </FieldLabel>
              ))}
            </RadioGroup>
          </FieldSet>
        </FieldGroup>
      </CardContent>
    </Card>
  )
}
