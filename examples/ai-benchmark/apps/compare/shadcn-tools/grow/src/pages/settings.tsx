import { useState, type FormEvent } from 'react'
import { MonitorIcon, MoonIcon, Rows3Icon, Rows4Icon, SunIcon } from 'lucide-react'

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
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/components/ui/toast'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { isThemePreference, type ThemePreference } from '@/hooks/use-theme'

export type Density = 'comfortable' | 'compact'

export interface Profile {
  name: string
  email: string
}

export type NotificationKey = 'statusChanges' | 'mentions' | 'budgetAlerts' | 'weeklyDigest' | 'dueReminders'
export type NotificationSettings = Record<NotificationKey, boolean>

const notificationOptions: Array<{ key: NotificationKey; label: string; description: string }> = [
  {
    key: 'statusChanges',
    label: 'Status changes',
    description: 'When a project you follow moves to a new status.'
  },
  {
    key: 'mentions',
    label: 'Mentions',
    description: 'When a teammate mentions you in an update or comment.'
  },
  {
    key: 'budgetAlerts',
    label: 'Budget alerts',
    description: 'When a project’s spending goes over its budget.'
  },
  {
    key: 'dueReminders',
    label: 'Due date reminders',
    description: 'Three days before a project you own is due.'
  },
  {
    key: 'weeklyDigest',
    label: 'Weekly digest',
    description: 'A Monday-morning summary of progress across all projects.'
  }
]

interface SettingsProps {
  compact: boolean
  profile: Profile
  onProfileChange: (profile: Profile) => void
  notifications: NotificationSettings
  onNotificationsChange: (settings: NotificationSettings) => void
  theme: ThemePreference
  onThemeChange: (theme: ThemePreference) => void
  density: Density
  onDensityChange: (density: Density) => void
}

export const EMAIL_PATTERN =/^[^\s@]+@[^\s@]+\.[^\s@]+$/

type ProfileErrors = Partial<Record<keyof Profile, string>>

function validateProfile(profile: Profile): ProfileErrors {
  const errors: ProfileErrors = {}
  if (profile.name.trim() === '') errors.name = 'Enter your name.'
  if (profile.email.trim() === '') errors.email = 'Enter your email address.'
  else if (!EMAIL_PATTERN.test(profile.email.trim())) errors.email = 'Enter a valid email address, like name@example.com.'
  return errors
}

function ProfileForm({
  profile,
  onSave,
  compact
}: {
  profile: Profile
  onSave: (profile: Profile) => void
  compact: boolean
}) {
  const [draft, setDraft] = useState<Profile>(profile)
  const [submitted, setSubmitted] = useState(false)
  const errors = submitted ? validateProfile(draft) : {}

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    const nextErrors = validateProfile(draft)
    if (nextErrors.name) {
      document.getElementById('profile-name')?.focus()
      return
    }
    if (nextErrors.email) {
      document.getElementById('profile-email')?.focus()
      return
    }
    const cleaned = { name: draft.name.trim(), email: draft.email.trim() }
    setDraft(cleaned)
    onSave(cleaned)
    toast.add({ title: 'Profile saved', description: 'Your profile details were updated.', type: 'success' })
  }

  return (
    <Card size={compact ? 'sm' : 'default'}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-(--card-spacing)">
        <CardHeader>
          <CardTitle>
            <h2>Profile</h2>
          </CardTitle>
          <CardDescription>How you appear to teammates across Fieldnote.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup className="max-w-md">
            <Field data-invalid={errors.name ? true : undefined}>
              <FieldLabel htmlFor="profile-name">Name</FieldLabel>
              <Input
                id="profile-name"
                autoComplete="name"
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? 'profile-name-error' : undefined}
                aria-required="true"
              />
              {errors.name && <FieldError id="profile-name-error">{errors.name}</FieldError>}
            </Field>
            <Field data-invalid={errors.email ? true : undefined}>
              <FieldLabel htmlFor="profile-email">Email</FieldLabel>
              <Input
                id="profile-email"
                type="email"
                autoComplete="email"
                value={draft.email}
                onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? 'profile-email-error' : 'profile-email-hint'}
                aria-required="true"
              />
              {errors.email ? (
                <FieldError id="profile-email-error">{errors.email}</FieldError>
              ) : (
                <FieldDescription id="profile-email-hint">Used for notifications. Never shown publicly.</FieldDescription>
              )}
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter>
          <Button type="submit">Save profile</Button>
        </CardFooter>
      </form>
    </Card>
  )
}

export function Settings({
  compact,
  profile,
  onProfileChange,
  notifications,
  onNotificationsChange,
  theme,
  onThemeChange,
  density,
  onDensityChange
}: SettingsProps) {
  const cardSize = compact ? 'sm' : 'default'

  return (
    <div className="page-section">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your profile, notifications and appearance.</p>
      </div>

      <Tabs defaultValue="profile" className="gap-(--section-gap)">
        <TabsList aria-label="Settings sections" className="w-full sm:w-fit">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <ProfileForm profile={profile} onSave={onProfileChange} compact={compact} />
        </TabsContent>

        <TabsContent value="notifications">
          <Card size={cardSize}>
            <CardHeader>
              <CardTitle>
                <h2>Notifications</h2>
              </CardTitle>
              <CardDescription>Choose which updates reach your inbox.</CardDescription>
            </CardHeader>
            <CardContent>
              <FieldSet>
                <FieldLegend className="sr-only">Email notifications</FieldLegend>
                <FieldGroup className="gap-(--section-gap)">
                  {notificationOptions.map((option, index) => {
                    const id = `notify-${option.key}`
                    return (
                      <div key={option.key} className="flex flex-col gap-(--section-gap)">
                        {index > 0 && <FieldSeparator />}
                        <Field orientation="horizontal">
                          <FieldContent>
                            <FieldLabel htmlFor={id}>{option.label}</FieldLabel>
                            <FieldDescription id={`${id}-description`}>{option.description}</FieldDescription>
                          </FieldContent>
                          <Switch
                            id={id}
                            checked={notifications[option.key]}
                            onCheckedChange={(checked) =>
                              onNotificationsChange({ ...notifications, [option.key]: checked })
                            }
                            aria-describedby={`${id}-description`}
                          />
                        </Field>
                      </div>
                    )
                  })}
                </FieldGroup>
              </FieldSet>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance">
          <Card size={cardSize}>
            <CardHeader>
              <CardTitle>
                <h2>Appearance</h2>
              </CardTitle>
              <CardDescription>Adjust how Fieldnote looks on this device.</CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup className="gap-(--section-gap)">
                <Field>
                  <FieldTitle id="theme-label">Theme</FieldTitle>
                  <FieldDescription id="theme-description">
                    System follows your operating system setting.
                  </FieldDescription>
                  <ToggleGroup
                    aria-labelledby="theme-label"
                    aria-describedby="theme-description"
                    variant="outline"
                    value={[theme]}
                    onValueChange={(value) => {
                      const next = value[0]
                      if (isThemePreference(next)) onThemeChange(next)
                    }}
                    className="flex-wrap"
                  >
                    <ToggleGroupItem value="light">
                      <SunIcon data-icon="inline-start" aria-hidden="true" />
                      Light
                    </ToggleGroupItem>
                    <ToggleGroupItem value="dark">
                      <MoonIcon data-icon="inline-start" aria-hidden="true" />
                      Dark
                    </ToggleGroupItem>
                    <ToggleGroupItem value="system">
                      <MonitorIcon data-icon="inline-start" aria-hidden="true" />
                      System
                    </ToggleGroupItem>
                  </ToggleGroup>
                </Field>
                <FieldSeparator />
                <Field>
                  <FieldTitle id="density-label">Density</FieldTitle>
                  <FieldDescription id="density-description">
                    Compact tightens spacing so more fits on screen.
                  </FieldDescription>
                  <ToggleGroup
                    aria-labelledby="density-label"
                    aria-describedby="density-description"
                    variant="outline"
                    value={[density]}
                    onValueChange={(value) => {
                      const next = value[0]
                      if (next === 'comfortable' || next === 'compact') onDensityChange(next)
                    }}
                    className="flex-wrap"
                  >
                    <ToggleGroupItem value="comfortable">
                      <Rows3Icon data-icon="inline-start" aria-hidden="true" />
                      Comfortable
                    </ToggleGroupItem>
                    <ToggleGroupItem value="compact">
                      <Rows4Icon data-icon="inline-start" aria-hidden="true" />
                      Compact
                    </ToggleGroupItem>
                  </ToggleGroup>
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
