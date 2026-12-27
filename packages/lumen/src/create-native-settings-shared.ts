/**
 * Local fixtures and rules shared by the React Native, SwiftUI and Compose settings starters, so the
 * three apps open with the same profile and accept the same edits.
 */
export const lumenSettingsProfileFixture = {
  displayName: 'Ada Lovelace',
  email: 'ada@example.com',
  bio: 'Writes notes on the analytical engine.'
} as const

export const lumenSettingsPreferenceFixture = {
  productUpdates: true,
  securityAlerts: true,
  digest: 'weekly',
  shareUsage: false,
  simulateOffline: false
} as const

export const lumenSettingsDigestOptions = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'never', label: 'Never' }
] as const

export const lumenSettingsRules = {
  displayNameMin: 2,
  displayNameMax: 50,
  bioMax: 160,
  /** A short delay on the local store, so the pending state is visible. */
  saveDelayMs: 600
} as const

/** Messages every platform shows for the same problem. */
export const lumenSettingsMessages = {
  displayNameMissing: 'Enter a display name.',
  displayNameShort: `Use at least ${lumenSettingsRules.displayNameMin} characters for the display name.`,
  displayNameLong: `Use ${lumenSettingsRules.displayNameMax} characters or fewer for the display name.`,
  emailMissing: 'Enter an email address.',
  emailInvalid: 'Enter an email address like name@example.com.',
  bioLong: `Keep the bio to ${lumenSettingsRules.bioMax} characters or fewer.`,
  offline: 'You appear to be offline. Your edits are kept, so try again when you reconnect.',
  saveFailedTitle: "Your profile wasn't saved",
  saving: 'Saving…',
  saved: 'All changes saved',
  unsaved: 'Unsaved changes'
} as const

/** Destinations of the adaptive navigation, in order. */
export const lumenSettingsSections = [
  { id: 'profile', title: 'Profile' },
  { id: 'notifications', title: 'Notifications' },
  { id: 'privacy', title: 'Privacy' }
] as const

/**
 * A double-quoted string literal that reads the same in TypeScript, Swift and Kotlin. Those languages
 * disagree on `$` and control escapes, so such fixtures are rejected instead of escaped.
 */
export const lumenSettingsLiteral = (value: string): string => {
  let output = '"'

  for (const character of value) {
    const code = character.codePointAt(0) ?? 0

    if (character === '$' || code < 0x20 || code === 0x7f) {
      throw new Error('Settings starter text cannot contain "$" or control characters.')
    }

    output += character === '\\' || character === '"' ? `\\${character}` : character
  }

  return `${output}"`
}
