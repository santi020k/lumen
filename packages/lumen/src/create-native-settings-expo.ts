import {
  lumenSettingsDigestOptions as digestOptions,
  lumenSettingsLiteral as literal,
  lumenSettingsMessages as messages,
  lumenSettingsPreferenceFixture as preferences,
  lumenSettingsProfileFixture as profile,
  lumenSettingsRules as rules,
  lumenSettingsSections as sections
} from './create-native-settings-shared.js'
import type { LumenRegistryFile } from './registry-types.js'

export interface LumenSettingsExpoTheme {
  imports: string
  props: string
}

const profileSource = `/**
 * The settings app's local data: fixtures, validation and a store. The store keeps edits in memory with
 * a short delay, so the pending and failure states are visible. Replace it with your API or device storage.
 */
export interface Profile {
  displayName: string
  email: string
  bio: string
}

export type ProfileField = keyof Profile
export type ProfileErrors = Partial<Record<ProfileField, string>>
export type Digest = ${digestOptions.map(option => literal(option.value)).join(' | ')}

export interface Preferences {
  productUpdates: boolean
  securityAlerts: boolean
  digest: Digest
  shareUsage: boolean
  /** Makes the next profile save fail, so you can try the recovery path. */
  simulateOffline: boolean
}

export const profileFixture: Profile = {
  displayName: ${literal(profile.displayName)},
  email: ${literal(profile.email)},
  bio: ${literal(profile.bio)}
}

export const preferencesFixture: Preferences = {
  productUpdates: ${preferences.productUpdates},
  securityAlerts: ${preferences.securityAlerts},
  digest: ${literal(preferences.digest)},
  shareUsage: ${preferences.shareUsage},
  simulateOffline: ${preferences.simulateOffline}
}

export const digestOptions: readonly { label: string; value: Digest }[] = [
${digestOptions.map(option => `  { label: ${literal(option.label)}, value: ${literal(option.value)} }`).join(',\n')}
]

export const bioMax = ${rules.bioMax}

export const profileFields: readonly ProfileField[] = ['displayName', 'email', 'bio']

export const isProfileField = (name: string): name is ProfileField =>
  profileFields.some(field => field === name)

// A linear check without a regular expression: one "@", no spaces, and a dot inside the domain.
const isEmailAddress = (value: string): boolean => {
  const at = value.indexOf('@')

  if (at <= 0 || at !== value.lastIndexOf('@') || value.includes(' ')) return false

  const domain = value.slice(at + 1)
  const dot = domain.lastIndexOf('.')

  return dot > 0 && dot < domain.length - 1
}

export const validateProfile = (value: Profile): ProfileErrors => {
  const errors: ProfileErrors = {}
  const displayName = value.displayName.trim()
  const email = value.email.trim()

  if (!displayName) errors.displayName = ${literal(messages.displayNameMissing)}
  else if (displayName.length < ${rules.displayNameMin}) errors.displayName = ${literal(messages.displayNameShort)}
  else if (displayName.length > ${rules.displayNameMax}) errors.displayName = ${literal(messages.displayNameLong)}

  if (!email) errors.email = ${literal(messages.emailMissing)}
  else if (!isEmailAddress(email)) errors.email = ${literal(messages.emailInvalid)}

  if (value.bio.length > bioMax) errors.bio = ${literal(messages.bioLong)}

  return errors
}

export const sameProfile = (left: Profile, right: Profile): boolean =>
  profileFields.every(field => left[field] === right[field])

let stored = { profile: profileFixture, preferences: preferencesFixture }

export const profileStore = {
  load: () => stored,
  async saveProfile(value: Profile, options: { offline: boolean }): Promise<Profile> {
    await new Promise(resolve => setTimeout(resolve, ${rules.saveDelayMs}))

    if (options.offline) throw new Error(${literal(messages.offline)})

    const next = { displayName: value.displayName.trim(), email: value.email.trim(), bio: value.bio.trim() }

    stored = { ...stored, profile: next }

    return next
  },
  savePreferences(value: Preferences): void {
    stored = { ...stored, preferences: value }
  }
}
`

const profileFormSource = `import { type ComponentRef, useRef, useState } from 'react'
import { type TextInput, View } from 'react-native'
import {
  LumenAlert,
  LumenAlertDescription,
  LumenAlertTitle,
  LumenButton,
  LumenErrorSummary,
  LumenFieldGroup,
  LumenFormActions,
  LumenFormSection,
  LumenTextField
} from '@santi020k/lumen-react-native'

import {
  bioMax,
  isProfileField,
  type Profile,
  type ProfileErrors,
  type ProfileField,
  profileStore,
  sameProfile,
  validateProfile
} from './profile'

type SaveState = { status: 'idle' } | { status: 'saving' } | { status: 'saved' } | { status: 'failed'; message: string }

/**
 * The form's draft and save state. Call it in a component that stays mounted, such as the app shell,
 * so unsaved edits and a pending save survive switching sections.
 */
export function useProfileForm(initial: Profile) {
  const [saved, setSaved] = useState(initial)
  const [draft, setDraft] = useState(initial)
  const [submitted, setSubmitted] = useState(false)
  const [save, setSave] = useState<SaveState>({ status: 'idle' })
  const saving = save.status === 'saving'
  const dirty = !sameProfile(draft, saved)
  // After the first submit, errors follow each edit so a fixed field clears at once.
  const errors: ProfileErrors = submitted ? validateProfile(draft) : {}
  // Refs see changes before the next render: the latest draft, and whether a save is running.
  const latestDraft = useRef(initial)
  const pending = useRef(false)

  const update = (field: ProfileField, value: string) => {
    // Builds on the latest draft, so edits to two fields before a render, such as AutoFill, both stay.
    latestDraft.current = { ...latestDraft.current, [field]: value }
    setDraft(latestDraft.current)
    setSave(current => (current.status === 'saved' ? { status: 'idle' } : current))
  }

  const submit = async (offline: boolean) => {
    // A second press before the next render must not start another request.
    if (pending.current) return

    const sent = latestDraft.current
    const found = validateProfile(sent)

    setSubmitted(true)

    if (Object.keys(found).length > 0) return

    pending.current = true
    setSave({ status: 'saving' })

    try {
      const next = await profileStore.saveProfile(sent, { offline })

      setSaved(next)

      if (sameProfile(latestDraft.current, sent)) {
        latestDraft.current = next
        setDraft(next)
        setSave({ status: 'saved' })
      } else {
        // An edit arrived during the save: it stays as the dirty draft for the next save.
        setSave({ status: 'idle' })
      }
    } catch (error) {
      // The draft stays as typed, so trying again sends the same edits.
      setSave({ status: 'failed', message: error instanceof Error ? error.message : String(error) })
    } finally {
      pending.current = false
    }
  }

  const discard = () => {
    latestDraft.current = saved
    setDraft(saved)
    setSubmitted(false)
    setSave({ status: 'idle' })
  }

  return { dirty, discard, draft, errors, save, saving, submit, submitted, update }
}

export type ProfileFormController = ReturnType<typeof useProfileForm>

interface ProfileFormProps {
  form: ProfileFormController
  offline: boolean
}

export function ProfileForm({ form, offline }: ProfileFormProps) {
  const { dirty, discard, draft, errors, save, saving, submit, submitted, update } = form
  // React Native exports TextInput as a component value, so its instance type comes from ComponentRef.
  const displayNameRef = useRef<ComponentRef<typeof TextInput>>(null)
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null)
  const bioRef = useRef<ComponentRef<typeof TextInput>>(null)
  const refs = { displayName: displayNameRef, email: emailRef, bio: bioRef }

  const status = saving
    ? ${literal(messages.saving)}
    : save.status === 'saved'
      ? ${literal(messages.saved)}
      : dirty
        ? ${literal(messages.unsaved)}
        : ''

  return (
    <View style={{ gap: 16 }}>
      <LumenErrorSummary
        errors={submitted ? errors : {}}
        onSelectError={error => {
          if (isProfileField(error.name)) refs[error.name].current?.focus()
        }}
      />
      {save.status === 'failed' ? (
        <LumenAlert variant="destructive">
          <LumenAlertTitle>${messages.saveFailedTitle}</LumenAlertTitle>
          <LumenAlertDescription>{save.message}</LumenAlertDescription>
        </LumenAlert>
      ) : null}
      <LumenFormSection title="Public profile" description="People you work with see these details.">
        <LumenFieldGroup label="Display name" required errorMessage={errors.displayName}>
          <LumenTextField
            ref={displayNameRef}
            autoComplete="name"
            editable={!saving}
            onChangeText={value => update('displayName', value)}
            onSubmitEditing={() => emailRef.current?.focus()}
            returnKeyType="next"
            textContentType="name"
            value={draft.displayName}
          />
        </LumenFieldGroup>
        <LumenFieldGroup label="Email" required errorMessage={errors.email}>
          <LumenTextField
            ref={emailRef}
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            editable={!saving}
            keyboardType="email-address"
            onChangeText={value => update('email', value)}
            onSubmitEditing={() => bioRef.current?.focus()}
            returnKeyType="next"
            textContentType="emailAddress"
            value={draft.email}
          />
        </LumenFieldGroup>
      </LumenFormSection>
      <LumenFormSection title="About you" divider={false}>
        <LumenFieldGroup
          label="Bio"
          description={\`\${draft.bio.length} of \${bioMax} characters\`}
          errorMessage={errors.bio}
        >
          <LumenTextField
            ref={bioRef}
            editable={!saving}
            multiline
            numberOfLines={3}
            onChangeText={value => update('bio', value)}
            value={draft.bio}
          />
        </LumenFieldGroup>
      </LumenFormSection>
      <LumenFormActions status={status}>
        <LumenButton disabled={!dirty || saving} intent="secondary" onPress={discard}>
          Discard
        </LumenButton>
        <LumenButton disabled={!dirty && save.status !== 'failed'} loading={saving} onPress={() => void submit(offline)}>
          {save.status === 'failed' ? 'Try again' : 'Save profile'}
        </LumenButton>
      </LumenFormActions>
    </View>
  )
}
`

const settingsScreensSource = `import { View } from 'react-native'
import {
  LumenSectionHeader,
  LumenSegmentedControl,
  LumenSettingsGroup,
  LumenSettingsRow,
  LumenToggle
} from '@santi020k/lumen-react-native'

import { digestOptions, type Preferences } from './profile'

interface PreferencesProps {
  preferences: Preferences
  onChange: (next: Preferences) => void
}

interface ToggleRowProps {
  checked: boolean
  description: string
  onChange: (value: boolean) => void
  title: string
}

// The row title is the visible label; the switch keeps it as its accessible name.
function ToggleRow({ checked, description, onChange, title }: ToggleRowProps) {
  return (
    <LumenSettingsRow
      control={<LumenToggle label={title} onValueChange={onChange} showLabel={false} value={checked} />}
      description={description}
      title={title}
    />
  )
}

export function NotificationSettings({ onChange, preferences }: PreferencesProps) {
  return (
    <View style={{ gap: 16 }}>
      <LumenSectionHeader subtitle="Choose what reaches your inbox." title="Email" />
      <LumenSettingsGroup>
        <ToggleRow
          checked={preferences.productUpdates}
          description="New features and improvements."
          onChange={value => onChange({ ...preferences, productUpdates: value })}
          title="Product updates"
        />
        <ToggleRow
          checked={preferences.securityAlerts}
          description="Sign-ins from new devices."
          onChange={value => onChange({ ...preferences, securityAlerts: value })}
          title="Security alerts"
        />
      </LumenSettingsGroup>
      <LumenSegmentedControl
        label="Activity digest"
        onValueChange={value => {
          const digest = digestOptions.find(option => option.value === value)

          if (digest) onChange({ ...preferences, digest: digest.value })
        }}
        options={digestOptions}
        value={preferences.digest}
      />
    </View>
  )
}

export function PrivacySettings({ onChange, preferences }: PreferencesProps) {
  return (
    <View style={{ gap: 16 }}>
      <LumenSectionHeader title="Data" />
      <LumenSettingsGroup>
        <ToggleRow
          checked={preferences.shareUsage}
          description="Anonymous usage helps prioritize fixes."
          onChange={value => onChange({ ...preferences, shareUsage: value })}
          title="Share usage data"
        />
      </LumenSettingsGroup>
      <LumenSectionHeader subtitle="Try the error and recovery path locally." title="Testing" />
      <LumenSettingsGroup>
        <ToggleRow
          checked={preferences.simulateOffline}
          description="Profile saves fail until you turn this off."
          onChange={value => onChange({ ...preferences, simulateOffline: value })}
          title="Simulate offline saves"
        />
      </LumenSettingsGroup>
    </View>
  )
}
`

const sectionGraphics = {
  profile: { name: 'LumenUserIconGraphic', path: 'user' },
  notifications: { name: 'LumenBellIconGraphic', path: 'bell' },
  privacy: { name: 'LumenShieldIconGraphic', path: 'shield' }
} as const

const appSource = (theme: LumenSettingsExpoTheme): string => `import { useState } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import { LumenNavigationBar, LumenProvider, LumenScreen, LumenText } from '@santi020k/lumen-react-native'
${sections.map(section => `import { ${sectionGraphics[section.id].name} } from '@santi020k/lumen-react-native/icons/${sectionGraphics[section.id].path}'`).join('\n')}
${theme.imports}
import { ProfileForm, useProfileForm } from './src/settings/ProfileForm'
import { NotificationSettings, PrivacySettings } from './src/settings/SettingsScreens'
import { type Preferences, profileStore } from './src/settings/profile'

type Section = ${sections.map(section => literal(section.id)).join(' | ')}

const sections: readonly { icon: typeof ${sectionGraphics.profile.name}; label: string; value: Section }[] = [
${sections.map(section => `  { icon: ${sectionGraphics[section.id].name}, label: ${literal(section.title)}, value: ${literal(section.id)} }`).join(',\n')}
]

// Matches LumenNavigationBar's adaptive breakpoint: a side rail from 768 wide, a bottom bar below it.
const railMinWidth = 768

function SettingsApp() {
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const wide = width >= railMinWidth
  const [section, setSection] = useState<Section>('profile')
  const [preferences, setPreferences] = useState(() => profileStore.load().preferences)
  // The shell owns the profile form, so unsaved edits and a pending save survive section changes.
  const profileForm = useProfileForm(profileStore.load().profile)
  const current = sections.find(item => item.value === section) ?? sections[0]

  const changePreferences = (next: Preferences) => {
    setPreferences(next)
    profileStore.savePreferences(next)
  }

  const navigation = (
    <LumenNavigationBar
      accessibilityLabel="Settings sections"
      items={sections}
      layout={wide ? 'rail' : 'bar'}
      onValueChange={value => {
        const next = sections.find(item => item.value === value)

        if (next) setSection(next.value)
      }}
      value={section}
    />
  )

  return (
    <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
      {wide ? <View style={{ paddingLeft: insets.left, paddingTop: insets.top, width: 240 }}>{navigation}</View> : null}
      <View style={{ flex: 1 }}>
        <LumenScreen
          header={<LumenText accessibilityRole="header" variant="title">{current.label}</LumenText>}
          safeAreaInsets={wide ? { left: 0 } : { bottom: 0 }}
        >
          {section === 'profile' ? (
            <ProfileForm form={profileForm} offline={preferences.simulateOffline} />
          ) : section === 'notifications' ? (
            <NotificationSettings onChange={changePreferences} preferences={preferences} />
          ) : (
            <PrivacySettings onChange={changePreferences} preferences={preferences} />
          )}
        </LumenScreen>
      </View>
      {wide ? null : <View style={{ paddingBottom: insets.bottom }}>{navigation}</View>}
    </View>
  )
}

function ThemedApp() {
  const insets = useSafeAreaInsets()

  return (
    <LumenProvider ${theme.props} safeAreaInsets={insets}>
      <SettingsApp />
    </LumenProvider>
  )
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemedApp />
    </SafeAreaProvider>
  )
}
`

/** The Expo settings app sources. The manifests come from the blank starter. */
export const createSettingsExpoSources = (theme: LumenSettingsExpoTheme): LumenRegistryFile[] => [
  { path: 'App.tsx', source: appSource(theme) },
  { path: 'src/settings/profile.ts', source: profileSource },
  { path: 'src/settings/ProfileForm.tsx', source: profileFormSource },
  { path: 'src/settings/SettingsScreens.tsx', source: settingsScreensSource }
]
