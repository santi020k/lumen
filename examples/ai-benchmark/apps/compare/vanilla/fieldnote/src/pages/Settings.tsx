import { useId, useRef, useState, type FormEvent } from 'react'
import { Icon } from '../components/Icon'
import { Switch } from '../components/Switch'
import { Tabs } from '../components/Tabs'
import { useToast } from '../components/Toast'
import type { Density, NotificationKey, NotificationPrefs, Profile, ThemePreference } from '../types'
import './Settings.css'

type SettingsTab = 'profile' | 'notifications' | 'appearance'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/* ------------------------------------------------------------------ Profile */

type ProfileErrors = Partial<Record<keyof Profile, string>>

function validateProfile(profile: Profile): ProfileErrors {
  const errors: ProfileErrors = {}
  const name = profile.name.trim()
  if (name === '') errors.name = 'Enter your name.'
  else if (name.length < 2) errors.name = 'Name must be at least 2 characters.'
  const email = profile.email.trim()
  if (email === '') errors.email = 'Enter your email address.'
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter an email address like name@example.com.'
  return errors
}

function ProfilePanel({ profile, onSave }: { profile: Profile; onSave: (profile: Profile) => void }) {
  const toast = useToast()
  const [draft, setDraft] = useState<Profile>(profile)
  const [touched, setTouched] = useState<Partial<Record<keyof Profile, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const id = useId()

  const errors = validateProfile(draft)
  const visibleError = (field: keyof Profile) => (submitted || touched[field] ? errors[field] : undefined)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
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
    const saved = { name: draft.name.trim(), email: draft.email.trim() }
    setDraft(saved)
    setSubmitted(false)
    setTouched({})
    onSave(saved)
    toast('Profile saved')
  }

  const fields: Array<{ key: keyof Profile; label: string; type: string; autoComplete: string; ref: typeof nameRef }> = [
    { key: 'name', label: 'Full name', type: 'text', autoComplete: 'name', ref: nameRef },
    { key: 'email', label: 'Email', type: 'email', autoComplete: 'email', ref: emailRef }
  ]

  return (
    <section className="settings-section" aria-labelledby={`${id}-title`}>
      <div className="settings-section__intro">
        <h2 id={`${id}-title`} className="settings-section__title">
          Profile
        </h2>
        <p className="settings-section__desc">This is how teammates see you across Fieldnote.</p>
      </div>
      <form className="form-stack" noValidate onSubmit={handleSubmit}>
        {fields.map((field) => {
          const error = visibleError(field.key)
          const inputId = `${id}-${field.key}`
          return (
            <div key={field.key} className="field">
              <label className="field__label" htmlFor={inputId}>
                {field.label}
                <span className="field__required" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                ref={field.ref}
                id={inputId}
                className="input"
                type={field.type}
                autoComplete={field.autoComplete}
                required
                value={draft[field.key]}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${inputId}-error` : undefined}
                onChange={(event) => {
                  const value = event.target.value
                  setDraft((current) => ({ ...current, [field.key]: value }))
                }}
                onBlur={() => setTouched((current) => ({ ...current, [field.key]: true }))}
              />
              {error ? (
                <p id={`${inputId}-error`} className="field__error">
                  <Icon name="alert" size={14} />
                  {error}
                </p>
              ) : null}
            </div>
          )
        })}
        <div>
          <button type="submit" className="btn btn--primary">
            Save profile
          </button>
        </div>
      </form>
    </section>
  )
}

/* ------------------------------------------------------------ Notifications */

const NOTIFICATION_OPTIONS: ReadonlyArray<{ key: NotificationKey; label: string; description: string }> = [
  { key: 'mentions', label: 'Mentions', description: 'Email me when someone mentions me in a project note.' },
  { key: 'dueSoon', label: 'Due date reminders', description: 'Remind me three days before a project I own is due.' },
  { key: 'budget', label: 'Budget alerts', description: 'Alert me when a project spends more than its budget.' },
  { key: 'statusChanges', label: 'Status changes', description: 'Notify me when a project moves to at risk or done.' },
  { key: 'weeklyDigest', label: 'Weekly digest', description: 'A Monday summary of progress across all projects.' }
]

function NotificationsPanel({
  prefs,
  onChange
}: {
  prefs: NotificationPrefs
  onChange: (key: NotificationKey, value: boolean) => void
}) {
  const id = useId()
  return (
    <section className="settings-section" aria-labelledby={`${id}-title`}>
      <div className="settings-section__intro">
        <h2 id={`${id}-title`} className="settings-section__title">
          Notifications
        </h2>
        <p className="settings-section__desc">Choose what Fieldnote tells you about. Changes apply immediately.</p>
      </div>
      <ul className="switch-list">
        {NOTIFICATION_OPTIONS.map((option) => (
          <li key={option.key}>
            <Switch
              label={option.label}
              description={option.description}
              checked={prefs[option.key]}
              onChange={(value) => onChange(option.key, value)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

/* --------------------------------------------------------------- Appearance */

const THEME_OPTIONS: ReadonlyArray<{ value: ThemePreference; label: string; description: string }> = [
  { value: 'light', label: 'Light', description: 'Bright surfaces with dark text.' },
  { value: 'dark', label: 'Dark', description: 'Dim surfaces that are easy on the eyes.' },
  { value: 'system', label: 'System', description: 'Match your device setting.' }
]

const DENSITY_OPTIONS: ReadonlyArray<{ value: Density; label: string; description: string }> = [
  { value: 'comfortable', label: 'Comfortable', description: 'Roomier spacing for easy scanning.' },
  { value: 'compact', label: 'Compact', description: 'Tighter spacing to fit more on screen.' }
]

interface AppearancePanelProps {
  theme: ThemePreference
  density: Density
  onThemeChange: (theme: ThemePreference) => void
  onDensityChange: (density: Density) => void
}

function AppearancePanel({ theme, density, onThemeChange, onDensityChange }: AppearancePanelProps) {
  const id = useId()
  return (
    <section className="settings-section" aria-labelledby={`${id}-title`}>
      <div className="settings-section__intro">
        <h2 id={`${id}-title`} className="settings-section__title">
          Appearance
        </h2>
        <p className="settings-section__desc">Personalise how Fieldnote looks on this device.</p>
      </div>

      <fieldset className="choice-group">
        <legend className="choice-group__legend">Theme</legend>
        <div className="choice-grid">
          {THEME_OPTIONS.map((option) => (
            <label key={option.value} className="choice-card">
              <span className={`theme-preview theme-preview--${option.value}`} aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span className="choice-card__top">
                <input
                  type="radio"
                  name={`${id}-theme`}
                  value={option.value}
                  checked={theme === option.value}
                  aria-describedby={`${id}-theme-${option.value}`}
                  onChange={() => onThemeChange(option.value)}
                />
                {option.label}
              </span>
              <span id={`${id}-theme-${option.value}`} className="choice-card__desc">
                {option.description}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="choice-group">
        <legend className="choice-group__legend">Density</legend>
        <div className="choice-grid">
          {DENSITY_OPTIONS.map((option) => (
            <label key={option.value} className="choice-card">
              <span className={`density-preview density-preview--${option.value}`} aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span className="choice-card__top">
                <input
                  type="radio"
                  name={`${id}-density`}
                  value={option.value}
                  checked={density === option.value}
                  aria-describedby={`${id}-density-${option.value}`}
                  onChange={() => onDensityChange(option.value)}
                />
                {option.label}
              </span>
              <span id={`${id}-density-${option.value}`} className="choice-card__desc">
                {option.description}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  )
}

/* ------------------------------------------------------------------- Page */

interface SettingsProps {
  profile: Profile
  onSaveProfile: (profile: Profile) => void
  notifications: NotificationPrefs
  onNotificationChange: (key: NotificationKey, value: boolean) => void
  theme: ThemePreference
  onThemeChange: (theme: ThemePreference) => void
  density: Density
  onDensityChange: (density: Density) => void
}

export function Settings(props: SettingsProps) {
  const [tab, setTab] = useState<SettingsTab>('profile')

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your profile, notifications and appearance.</p>
        </div>
      </div>

      <div className="card settings-card">
        <Tabs<SettingsTab>
          label="Settings sections"
          value={tab}
          onChange={setTab}
          items={[
            {
              id: 'profile',
              label: 'Profile',
              panel: <ProfilePanel profile={props.profile} onSave={props.onSaveProfile} />
            },
            {
              id: 'notifications',
              label: 'Notifications',
              panel: <NotificationsPanel prefs={props.notifications} onChange={props.onNotificationChange} />
            },
            {
              id: 'appearance',
              label: 'Appearance',
              panel: (
                <AppearancePanel
                  theme={props.theme}
                  density={props.density}
                  onThemeChange={props.onThemeChange}
                  onDensityChange={props.onDensityChange}
                />
              )
            }
          ]}
        />
      </div>
    </div>
  )
}
