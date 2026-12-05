import { useId, useRef, useState, type FormEvent, type RefObject } from 'react'
import { Dialog } from '../components/Dialog'
import { Icon } from '../components/Icon'
import { ACCESS_DESCRIPTIONS, ACCESS_LABELS, ACCESS_LEVELS } from '../lib/team'
import { isValidEmail } from '../lib/validation'
import type { AccessLevel, InviteInput, TeamMember } from '../types'

/* ------------------------------------------------------------ Access field */

interface AccessLevelFieldProps {
  legend: string
  value: AccessLevel
  onChange: (value: AccessLevel) => void
  /** Attached to the radio that is checked when the field first renders. */
  checkedRef?: RefObject<HTMLInputElement | null>
}

function AccessLevelField({ legend, value, onChange, checkedRef }: AccessLevelFieldProps) {
  const id = useId()
  return (
    <fieldset className="choice-group">
      <legend className="choice-group__legend field__label">{legend}</legend>
      <div className="choice-grid access-options">
        {ACCESS_LEVELS.map((level) => (
          <label key={level} className="choice-card">
            <span className="choice-card__top">
              <input
                ref={level === value ? checkedRef : undefined}
                type="radio"
                name={`${id}-access`}
                value={level}
                checked={value === level}
                aria-describedby={`${id}-${level}-desc`}
                onChange={() => onChange(level)}
              />
              {ACCESS_LABELS[level]}
            </span>
            <span id={`${id}-${level}-desc`} className="choice-card__desc">
              {ACCESS_DESCRIPTIONS[level]}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/* ----------------------------------------------------------- Invite member */

interface InviteValues {
  email: string
  access: AccessLevel
  message: string
}

function validateEmail(email: string, existingEmails: ReadonlySet<string>): string | undefined {
  const value = email.trim()
  if (value === '') return 'Enter an email address.'
  if (!isValidEmail(value)) return 'Enter an email address like name@example.com.'
  if (existingEmails.has(value.toLowerCase())) return 'This person is already on the team.'
  return undefined
}

interface InviteMemberDialogProps {
  /** Lower-cased emails of everyone already on the team, including pending invites. */
  existingEmails: ReadonlySet<string>
  onSubmit: (input: InviteInput) => void
  onClose: () => void
  /** Focus target if the button that opened the dialog is gone when it closes. */
  fallbackFocusRef?: RefObject<HTMLElement | null>
}

export function InviteMemberDialog({ existingEmails, onSubmit, onClose, fallbackFocusRef }: InviteMemberDialogProps) {
  const [values, setValues] = useState<InviteValues>({ email: '', access: 'viewer', message: '' })
  const [touched, setTouched] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)
  const id = useId()

  const emailError = validateEmail(values.email, existingEmails)
  const visibleEmailError = submitted || touched ? emailError : undefined

  const update = <K extends keyof InviteValues>(key: K, value: InviteValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    if (emailError) {
      emailRef.current?.focus()
      return
    }
    onSubmit({ email: values.email.trim(), access: values.access, message: values.message.trim() })
  }

  const emailId = `${id}-email`
  const emailHintId = `${id}-email-hint`
  const emailErrorId = `${id}-email-error`
  const messageId = `${id}-message`
  const messageHintId = `${id}-message-hint`

  return (
    <Dialog
      title="Invite member"
      description="Send an invitation to join your Fieldnote workspace."
      onClose={onClose}
      initialFocusRef={emailRef}
      fallbackFocusRef={fallbackFocusRef}
    >
      <form className="dialog__form" noValidate onSubmit={handleSubmit}>
        <div className="dialog__body">
          <p className="field__hint">
            Fields marked with <span aria-hidden="true">*</span>
            <span className="sr-only">an asterisk</span> are required.
          </p>

          <div className="field">
            <label className="field__label" htmlFor={emailId}>
              Email<span className="field__required" aria-hidden="true">*</span>
            </label>
            <input
              ref={emailRef}
              id={emailId}
              className="input"
              type="email"
              inputMode="email"
              autoComplete="off"
              spellCheck={false}
              required
              placeholder="name@example.com"
              value={values.email}
              aria-invalid={visibleEmailError ? true : undefined}
              aria-describedby={visibleEmailError ? `${emailHintId} ${emailErrorId}` : emailHintId}
              onChange={(event) => update('email', event.target.value)}
              onBlur={() => setTouched(true)}
            />
            <p id={emailHintId} className="field__hint">
              They’ll join as pending until they accept.
            </p>
            {visibleEmailError ? (
              <p id={emailErrorId} className="field__error">
                <Icon name="alert" size={14} />
                {visibleEmailError}
              </p>
            ) : null}
          </div>

          <AccessLevelField legend="Access level" value={values.access} onChange={(access) => update('access', access)} />

          <div className="field">
            <label className="field__label" htmlFor={messageId}>
              Message<span className="field__optional">(optional)</span>
            </label>
            <textarea
              id={messageId}
              className="textarea"
              rows={3}
              value={values.message}
              aria-describedby={messageHintId}
              onChange={(event) => update('message', event.target.value)}
            />
            <p id={messageHintId} className="field__hint">
              Added to the invitation email.
            </p>
          </div>
        </div>

        <div className="dialog__footer">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary">
            Send invitation
          </button>
        </div>
      </form>
    </Dialog>
  )
}

/* ----------------------------------------------------------- Change access */

interface ChangeAccessDialogProps {
  member: TeamMember
  onSubmit: (access: AccessLevel) => void
  onClose: () => void
  fallbackFocusRef?: RefObject<HTMLElement | null>
}

export function ChangeAccessDialog({ member, onSubmit, onClose, fallbackFocusRef }: ChangeAccessDialogProps) {
  const [access, setAccess] = useState<AccessLevel>(member.access)
  const checkedRef = useRef<HTMLInputElement>(null)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit(access)
  }

  return (
    <Dialog
      size="sm"
      title="Change access"
      description={
        <>
          Choose what <strong>{member.name}</strong> can do in Fieldnote.
        </>
      }
      onClose={onClose}
      initialFocusRef={checkedRef}
      fallbackFocusRef={fallbackFocusRef}
    >
      <form className="dialog__form" noValidate onSubmit={handleSubmit}>
        <div className="dialog__body">
          <AccessLevelField legend="Access level" value={access} onChange={setAccess} checkedRef={checkedRef} />
        </div>
        <div className="dialog__footer">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary">
            Save access
          </button>
        </div>
      </form>
    </Dialog>
  )
}

/* ------------------------------------------------------------ Remove member */

interface RemoveMemberDialogProps {
  member: TeamMember
  onConfirm: () => void
  onClose: () => void
  fallbackFocusRef?: RefObject<HTMLElement | null>
}

export function RemoveMemberDialog({ member, onConfirm, onClose, fallbackFocusRef }: RemoveMemberDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const pending = member.status === 'pending'

  return (
    <Dialog
      role="alertdialog"
      size="sm"
      title="Remove member?"
      description={
        pending ? (
          <>
            The pending invitation for <strong>{member.name}</strong> will be cancelled.
          </>
        ) : (
          <>
            <strong>{member.name}</strong> will lose access to this workspace. You can invite them again later.
          </>
        )
      }
      onClose={onClose}
      initialFocusRef={cancelRef}
      fallbackFocusRef={fallbackFocusRef}
    >
      <div className="dialog__footer dialog__footer--plain">
        <button ref={cancelRef} type="button" className="btn btn--secondary" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn btn--danger" onClick={onConfirm}>
          <Icon name="trash" size={16} />
          Remove member
        </button>
      </div>
    </Dialog>
  )
}
