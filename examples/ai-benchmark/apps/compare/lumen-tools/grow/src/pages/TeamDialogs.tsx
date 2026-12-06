import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogForm,
  DialogHeader,
  DialogTitle,
  ErrorSummary,
  Field,
  FieldError,
  Input,
  Label,
  Select,
  Textarea
} from '@santi020k/lumen-react'
import { useId } from 'react'
import { type AccessLevel, accessOptions, EMAIL_PATTERN, isAccessLevel, type TeamMember } from '../lib'

export interface InviteDraft {
  access: AccessLevel
  email: string
  message: string
}

interface FieldErrorLike {
  message: string
  name: string
}

const errorFor = (fields: readonly FieldErrorLike[], name: string): string | undefined =>
  fields.find(field => field.name === name)?.message

const readString = (values: FormData, key: string): string => {
  const value = values.get(key)

  return typeof value === 'string' ? value : ''
}

const selectOptions = accessOptions.map(option => ({ value: option.value, label: option.label }))

interface InviteDialogProps {
  /** Changes on every opening so the form starts from fresh values. */
  formKey: string
  isTaken: (email: string) => boolean
  onInvite: (draft: InviteDraft) => void
  onOpenChange: (open: boolean) => void
  open: boolean
}

export const InviteDialog = ({ formKey, isTaken, onInvite, onOpenChange, open }: InviteDialogProps) => {
  const id = useId()
  const titleId = `${id}-title`
  const descriptionId = `${id}-description`

  const submit = async (values: FormData): Promise<Record<string, string> | undefined> => {
    const errors: Record<string, string> = {}
    const email = readString(values, 'email').trim()
    const access = readString(values, 'access')

    if (!email) errors.email = 'Enter an email address.'
    else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter an email address like name@example.com.'
    else if (isTaken(email)) errors.email = `${email} is already on the team.`

    if (!isAccessLevel(access)) errors.access = 'Choose an access level.'

    if (Object.keys(errors).length > 0 || !isAccessLevel(access)) return errors

    onInvite({ email, access, message: readString(values, 'message').trim() })

    return undefined
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      layout="responsive"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      <DialogForm key={formKey} submit={submit} failureMessage="The invitation was not sent. Try again.">
        {({ errors, pending }) => {
          const emailError = errorFor(errors.fields, 'email')
          const accessError = errorFor(errors.fields, 'access')

          return (
            <>
              <DialogHeader>
                <DialogTitle id={titleId}>Invite member</DialogTitle>
                <p id={descriptionId} className="fn-muted">
                  They join as a pending member until they accept. Fields marked with * are required.
                </p>
              </DialogHeader>
              <DialogBody>
                <div className="fn-form-stack">
                  <ErrorSummary id={`${id}-errors`} heading="Check these fields" errors={errors} />

                  <Field invalid={emailError !== undefined}>
                    <Label htmlFor={`${id}-email`}>Email *</Label>
                    <Input
                      id={`${id}-email`}
                      name="email"
                      type="email"
                      required
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="name@example.com"
                      aria-invalid={emailError ? true : undefined}
                      aria-describedby={emailError ? `${id}-email-error` : undefined}
                      data-error-required="Enter an email address."
                      data-error-type="Enter an email address like name@example.com."
                    />
                    <FieldError id={`${id}-email-error`} message={emailError} />
                  </Field>

                  <Field invalid={accessError !== undefined}>
                    <Label htmlFor={`${id}-access`}>Access level</Label>
                    <Select
                      id={`${id}-access`}
                      name="access"
                      required
                      defaultValue="viewer"
                      options={selectOptions}
                      aria-describedby={accessError ? `${id}-access-error` : undefined}
                    />
                    <FieldError id={`${id}-access-error`} message={accessError} />
                  </Field>

                  <Field>
                    <Label htmlFor={`${id}-message`}>Message (optional)</Label>
                    <Textarea id={`${id}-message`} name="message" rows={3} maxLength={500} />
                  </Field>
                </div>
              </DialogBody>
              <DialogFooter>
                <DialogClose variant="outline">Cancel</DialogClose>
                <Button type="submit" loading={pending}>
                  Send invitation
                </Button>
              </DialogFooter>
            </>
          )
        }}
      </DialogForm>
    </Dialog>
  )
}

interface AccessDialogProps {
  formKey: string
  member: TeamMember | null
  onOpenChange: (open: boolean) => void
  onSave: (access: AccessLevel) => void
  open: boolean
}

export const AccessDialog = ({ formKey, member, onOpenChange, onSave, open }: AccessDialogProps) => {
  const id = useId()
  const titleId = `${id}-title`
  const descriptionId = `${id}-description`

  const submit = async (values: FormData): Promise<Record<string, string> | undefined> => {
    const access = readString(values, 'access')

    if (!isAccessLevel(access)) return { access: 'Choose an access level.' }

    onSave(access)

    return undefined
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      layout="responsive"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      <DialogForm key={formKey} submit={submit} failureMessage="Access was not updated. Try again.">
        {({ errors, pending }) => {
          const accessError = errorFor(errors.fields, 'access')

          return (
            <>
              <DialogHeader>
                <DialogTitle id={titleId}>Change access</DialogTitle>
                <p id={descriptionId} className="fn-muted">
                  Choose what {member ? member.name : 'this member'} can do in Fieldnote.
                </p>
              </DialogHeader>
              <DialogBody>
                <div className="fn-form-stack">
                  <ErrorSummary id={`${id}-errors`} heading="Check these fields" errors={errors} />

                  <Field invalid={accessError !== undefined}>
                    <Label htmlFor={`${id}-access`}>Access level</Label>
                    <Select
                      id={`${id}-access`}
                      name="access"
                      required
                      defaultValue={member?.access ?? 'viewer'}
                      options={selectOptions}
                      aria-describedby={accessError ? `${id}-access-error` : undefined}
                    />
                    <FieldError id={`${id}-access-error`} message={accessError} />
                  </Field>
                </div>
              </DialogBody>
              <DialogFooter>
                <DialogClose variant="outline">Cancel</DialogClose>
                <Button type="submit" loading={pending}>
                  Update access
                </Button>
              </DialogFooter>
            </>
          )
        }}
      </DialogForm>
    </Dialog>
  )
}
