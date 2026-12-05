import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Avatar } from '../components/Display'
import { Field, describedBy } from '../components/Field'
import { MonitorIcon, MoonIcon, SunIcon } from '../components/icons'
import { PageHeader } from '../components/PageHeader'
import { Switch } from '../components/Switch'
import { Tabs } from '../components/Tabs'
import { useToast } from '../components/Toast'
import { initialsFrom } from '../lib/format'
import type { Density, NotificationKey, NotificationSettings, Profile, ResolvedTheme, ThemePreference } from '../types'

interface SettingsProps {
  profile: Profile
  onSaveProfile: (profile: Profile) => void
  notifications: NotificationSettings
  onChangeNotification: (key: NotificationKey, value: boolean) => void
  themePreference: ThemePreference
  resolvedTheme: ResolvedTheme
  onChangeTheme: (theme: ThemePreference) => void
  density: Density
  onChangeDensity: (density: Density) => void
}

export function Settings(props: SettingsProps) {
  return (
    <>
      <PageHeader title="Settings" description="Manage your profile, notifications and how Fieldnote looks." />
      <div className="card settings-card">
        <Tabs
          label="Settings sections"
          items={[
            {
              id: 'profile',
              label: 'Profile',
              panel: <ProfilePanel profile={props.profile} onSave={props.onSaveProfile} />
            },
            {
              id: 'notifications',
              label: 'Notifications',
              panel: <NotificationsPanel settings={props.notifications} onChange={props.onChangeNotification} />
            },
            {
              id: 'appearance',
              label: 'Appearance',
              panel: (
                <AppearancePanel
                  themePreference={props.themePreference}
                  resolvedTheme={props.resolvedTheme}
                  onChangeTheme={props.onChangeTheme}
                  density={props.density}
                  onChangeDensity={props.onChangeDensity}
                />
              )
            }
          ]}
        />
      </div>
    </>
  )
}

function PanelHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="panel-heading">
      <h2 className="panel-title">{title}</h2>
      <p className="panel-description">{description}</p>
    </div>
  )
}

/* ---------- Profile ---------- */

type ProfileErrors = Partial<Record<keyof Profile, string>>
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateProfile(values: Profile): ProfileErrors {
  const errors: ProfileErrors = {}
  const name = values.name.trim()
  if (!name) errors.name = 'Enter your name.'
  else if (name.length > 60) errors.name = 'Keep your name to 60 characters or fewer.'
  const email = values.email.trim()
  if (!email) errors.email = 'Enter your email address.'
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter an email address like name@example.com.'
  return errors
}

function ProfilePanel({ profile, onSave }: { profile: Profile; onSave: (profile: Profile) => void }) {
  const notify = useToast()
  const idBase = useId()
  const nameId = `${idBase}-name`
  const emailId = `${idBase}-email`
  const [values, setValues] = useState<Profile>(profile)
  const [touched, setTouched] = useState<Partial<Record<keyof Profile, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)

  const errors = validateProfile(values)
  const nameError = submitted || touched.name ? errors.name : undefined
  const emailError = submitted || touched.email ? errors.email : undefined
  const dirty = values.name.trim() !== profile.name || values.email.trim() !== profile.email

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    if (errors.name) {
      nameRef.current?.focus()
      return
    }
    if (errors.email) {
      emailRef.current?.focus()
      return
    }
    const next = { name: values.name.trim(), email: values.email.trim() }
    setValues(next)
    onSave(next)
    setSubmitted(false)
    setTouched({})
    notify('Profile saved')
  }

  return (
    <form className="settings-form" noValidate onSubmit={handleSubmit}>
      <PanelHeading title="Profile" description="This is how teammates see you across Fieldnote." />
      <div className="profile-preview">
        <Avatar initials={initialsFrom(values.name)} seed="profile" size="lg" />
        <div>
          <p className="profile-preview-name">{values.name.trim() || 'Your name'}</p>
          <p className="muted">{values.email.trim() || 'you@example.com'}</p>
        </div>
      </div>
      <Field id={nameId} label="Full name" required error={nameError}>
        <input
          ref={nameRef}
          id={nameId}
          className="control"
          type="text"
          autoComplete="name"
          required
          aria-invalid={nameError ? true : undefined}
          aria-describedby={describedBy(nameId, { error: nameError })}
          value={values.name}
          onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
          onBlur={() => setTouched((current) => ({ ...current, name: true }))}
        />
      </Field>
      <Field id={emailId} label="Email" required hint="Used for notifications and sign-in." error={emailError}>
        <input
          ref={emailRef}
          id={emailId}
          className="control"
          type="email"
          autoComplete="email"
          spellCheck={false}
          required
          aria-invalid={emailError ? true : undefined}
          aria-describedby={describedBy(emailId, { hint: 'Used for notifications and sign-in.', error: emailError })}
          value={values.email}
          onChange={(event) => setValues((current) => ({ ...current, email: event.target.value }))}
          onBlur={() => setTouched((current) => ({ ...current, email: true }))}
        />
      </Field>
      <div className="form-actions">
        <button
          type="button"
          className="button button--secondary"
          disabled={!dirty}
          onClick={() => {
            setValues(profile)
            setTouched({})
            setSubmitted(false)
          }}
        >
          Reset
        </button>
        <button type="submit" className="button button--primary">
          Save profile
        </button>
      </div>
    </form>
  )
}

/* ---------- Notifications ---------- */

const NOTIFICATION_OPTIONS: { key: NotificationKey; label: string; description: string }[] = [
  { key: 'mentions', label: 'Mentions', description: 'Get notified when a teammate mentions you in a comment or update.' },
  { key: 'statusChanges', label: 'Status changes', description: 'Hear about it when a project you own changes status.' },
  { key: 'budgetAlerts', label: 'Budget alerts', description: 'Receive an alert when a project’s spending exceeds its budget.' },
  { key: 'dueReminders', label: 'Due date reminders', description: 'A reminder two days before a project you own is due.' },
  { key: 'weeklyDigest', label: 'Weekly digest', description: 'A Monday morning email summarizing progress across all projects.' }
]

function NotificationsPanel({
  settings,
  onChange
}: {
  settings: NotificationSettings
  onChange: (key: NotificationKey, value: boolean) => void
}) {
  const enabledCount = NOTIFICATION_OPTIONS.filter((option) => settings[option.key]).length
  return (
    <div className="settings-form">
      <PanelHeading
        title="Notifications"
        description={`Choose what Fieldnote tells you about. ${enabledCount} of ${NOTIFICATION_OPTIONS.length} enabled; changes apply immediately.`}
      />
      <ul className="switch-list">
        {NOTIFICATION_OPTIONS.map((option) => (
          <li key={option.key}>
            <Switch
              label={option.label}
              description={option.description}
              checked={settings[option.key]}
              onChange={(value) => onChange(option.key, value)}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---------- Appearance ---------- */

interface ChoiceOption<T extends string> {
  value: T
  label: string
  description: string
  icon?: ReactNode
  preview?: ReactNode
}

function ChoiceGroup<T extends string>({
  legend,
  description,
  name,
  options,
  value,
  onChange
}: {
  legend: string
  description: string
  name: string
  options: ChoiceOption<T>[]
  value: T
  onChange: (value: T) => void
}) {
  const descriptionId = useId()
  return (
    <fieldset className="choice-group" aria-describedby={descriptionId}>
      <legend className="choice-legend">{legend}</legend>
      <p id={descriptionId} className="choice-group-description">
        {description}
      </p>
      <div className="choice-grid">
        {options.map((option) => (
          <label key={option.value} className="choice">
            <input
              type="radio"
              className="choice-input"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.preview}
            <span className="choice-text">
              <span className="choice-label">
                {option.icon}
                {option.label}
              </span>
              <span className="choice-description">{option.description}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function AppearancePanel({
  themePreference,
  resolvedTheme,
  onChangeTheme,
  density,
  onChangeDensity
}: {
  themePreference: ThemePreference
  resolvedTheme: ResolvedTheme
  onChangeTheme: (theme: ThemePreference) => void
  density: Density
  onChangeDensity: (density: Density) => void
}) {
  const idBase = useId()
  return (
    <div className="settings-form">
      <PanelHeading title="Appearance" description="Adjust the theme and information density on this device." />
      <ChoiceGroup<ThemePreference>
        legend="Theme"
        description="System follows your operating system’s light or dark setting."
        name={`${idBase}-theme`}
        value={themePreference}
        onChange={onChangeTheme}
        options={[
          {
            value: 'light',
            label: 'Light',
            description: 'Bright surfaces with dark text.',
            icon: <SunIcon width={16} height={16} />,
            preview: <span className="theme-preview theme-preview--light" aria-hidden="true" />
          },
          {
            value: 'dark',
            label: 'Dark',
            description: 'Dim surfaces that are easier at night.',
            icon: <MoonIcon width={16} height={16} />,
            preview: <span className="theme-preview theme-preview--dark" aria-hidden="true" />
          },
          {
            value: 'system',
            label: 'System',
            description: `Matches your device (currently ${resolvedTheme}).`,
            icon: <MonitorIcon width={16} height={16} />,
            preview: <span className="theme-preview theme-preview--system" aria-hidden="true" />
          }
        ]}
      />
      <ChoiceGroup<Density>
        legend="Density"
        description="Compact shows more on screen by tightening spacing in cards, tables and lists."
        name={`${idBase}-density`}
        value={density}
        onChange={onChangeDensity}
        options={[
          {
            value: 'comfortable',
            label: 'Comfortable',
            description: 'Roomy spacing for easy scanning.',
            preview: <DensityPreview compact={false} />
          },
          {
            value: 'compact',
            label: 'Compact',
            description: 'Tighter spacing to fit more rows.',
            preview: <DensityPreview compact />
          }
        ]}
      />
    </div>
  )
}

function DensityPreview({ compact }: { compact: boolean }) {
  return (
    <span className={`density-preview${compact ? ' density-preview--compact' : ''}`} aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
  )
}
