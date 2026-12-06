import { useState, type FormEvent, type RefObject } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldTitle } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { accessDescriptions, accessLabels, accessOrder, isAccessLevel, type AccessLevel, type TeamMember } from '@/lib/team'
import { EMAIL_PATTERN } from '@/pages/settings'

/** Access level choice, laid out like the Theme and Density options in Settings. */
function AccessLevelField({
  idPrefix,
  value,
  onChange
}: {
  idPrefix: string
  value: AccessLevel
  onChange: (value: AccessLevel) => void
}) {
  const labelId = `${idPrefix}-access-label`
  const descriptionId = `${idPrefix}-access-description`
  return (
    <Field>
      <FieldTitle id={labelId}>Access level</FieldTitle>
      <ToggleGroup
        aria-labelledby={labelId}
        aria-describedby={descriptionId}
        variant="outline"
        value={[value]}
        onValueChange={(next) => {
          const level = next[0]
          if (isAccessLevel(level)) onChange(level)
        }}
        className="flex-wrap"
      >
        {accessOrder.map((level) => (
          <ToggleGroupItem key={level} value={level}>
            {accessLabels[level]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <FieldDescription id={descriptionId} aria-live="polite">
        {accessDescriptions[value]}
      </FieldDescription>
    </Field>
  )
}

/** Returns the stored element if it is still on the page, otherwise lets the dialog pick. */
function focusTarget(ref: RefObject<HTMLElement | null>): HTMLElement | true {
  const target = ref.current
  return target && target.isConnected ? target : true
}

/* ---------- Invite member ---------- */

export interface InviteValues {
  email: string
  access: AccessLevel
  message: string
}

interface InviteMemberDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Changes each time the dialog opens so the form starts empty. */
  formKey: number
  existingEmails: string[]
  onSubmit: (values: InviteValues) => void
  returnFocusRef: RefObject<HTMLElement | null>
}

export function InviteMemberDialog({
  open,
  onOpenChange,
  formKey,
  existingEmails,
  onSubmit,
  returnFocusRef
}: InviteMemberDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
        finalFocus={() => focusTarget(returnFocusRef)}
      >
        <DialogHeader>
          <DialogTitle>Invite member</DialogTitle>
          <DialogDescription>We’ll email them a link to join your Fieldnote workspace.</DialogDescription>
        </DialogHeader>
        <InviteForm key={formKey} existingEmails={existingEmails} onSubmit={onSubmit} />
      </DialogContent>
    </Dialog>
  )
}

function validateEmail(email: string, existingEmails: string[]): string | undefined {
  const trimmed = email.trim()
  if (trimmed === '') return 'Enter an email address.'
  if (!EMAIL_PATTERN.test(trimmed)) return 'Enter a valid email address, like name@example.com.'
  if (existingEmails.includes(trimmed.toLowerCase())) return 'This person has already been invited.'
  return undefined
}

function InviteForm({
  existingEmails,
  onSubmit
}: {
  existingEmails: string[]
  onSubmit: (values: InviteValues) => void
}) {
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<AccessLevel>('viewer')
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const emailError = submitted ? validateEmail(email, existingEmails) : undefined

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    if (validateEmail(email, existingEmails)) {
      document.getElementById('invite-email')?.focus()
      return
    }
    onSubmit({ email: email.trim(), access, message: message.trim() })
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FieldGroup className="gap-4">
        <Field data-invalid={emailError ? true : undefined}>
          <FieldLabel htmlFor="invite-email">Email</FieldLabel>
          <Input
            id="invite-email"
            type="email"
            autoComplete="off"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? 'invite-email-error' : undefined}
            aria-required="true"
          />
          {emailError && <FieldError id="invite-email-error">{emailError}</FieldError>}
        </Field>

        <AccessLevelField idPrefix="invite" value={access} onChange={setAccess} />

        <Field>
          <FieldLabel htmlFor="invite-message">Message</FieldLabel>
          <Textarea
            id="invite-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            aria-describedby="invite-message-hint"
            rows={3}
          />
          <FieldDescription id="invite-message-hint">Optional. Added to the invitation email.</FieldDescription>
        </Field>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
        <Button type="submit">Send invitation</Button>
      </DialogFooter>
    </form>
  )
}

/* ---------- Change access ---------- */

interface ChangeAccessDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: TeamMember | null
  onSubmit: (access: AccessLevel) => void
  returnFocusRef: RefObject<HTMLElement | null>
}

export function ChangeAccessDialog({ open, onOpenChange, member, onSubmit, returnFocusRef }: ChangeAccessDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md"
        finalFocus={() => focusTarget(returnFocusRef)}
      >
        <DialogHeader>
          <DialogTitle>Change access</DialogTitle>
          <DialogDescription>
            {member ? `Choose what ${member.name} can do in Fieldnote.` : 'Choose what this member can do in Fieldnote.'}
          </DialogDescription>
        </DialogHeader>
        {member && <ChangeAccessForm key={member.id} member={member} onSubmit={onSubmit} />}
      </DialogContent>
    </Dialog>
  )
}

function ChangeAccessForm({ member, onSubmit }: { member: TeamMember; onSubmit: (access: AccessLevel) => void }) {
  const [access, setAccess] = useState<AccessLevel>(member.access)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit(access)
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FieldGroup className="gap-4">
        <AccessLevelField idPrefix="change" value={access} onChange={setAccess} />
      </FieldGroup>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
        <Button type="submit">Save access</Button>
      </DialogFooter>
    </form>
  )
}
