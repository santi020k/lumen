import type { AccessLevel } from '../../../types'

export interface InviteFormValues {
  email: string
  access: AccessLevel
  message: string
}

export type InviteFormErrors = Partial<Record<keyof InviteFormValues, string>>

export const MESSAGE_MAX_LENGTH = 300

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const INITIAL_INVITE_VALUES: InviteFormValues = { email: '', access: 'viewer', message: '' }

export function validateInvite(values: InviteFormValues, takenEmails: string[]): InviteFormErrors {
  const errors: InviteFormErrors = {}
  const email = values.email.trim().toLowerCase()
  if (email === '') errors.email = 'Enter an email address'
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter an email address like name@example.com'
  else if (takenEmails.includes(email)) errors.email = 'This person is already on the team'
  if (values.message.length > MESSAGE_MAX_LENGTH) {
    errors.message = `Keep the message under ${MESSAGE_MAX_LENGTH} characters`
  }
  return errors
}
