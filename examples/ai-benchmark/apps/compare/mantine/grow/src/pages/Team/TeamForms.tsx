import { Button, Group, Radio, Stack, TextInput, Textarea } from '@mantine/core'
import { type FormEvent, useRef, useState } from 'react'
import { ACCESS_LABELS, ACCESS_LEVELS, EMAIL_PATTERN, isAccessLevel } from '../../lib/format'
import type { AccessLevel } from '../../types'

const ACCESS_HELP = 'Admins manage members and settings, editors change projects and viewers can only read them.'

interface AccessRadioGroupProps {
  value: AccessLevel
  onChange: (value: AccessLevel) => void
  /** Puts initial dialog focus on the selected option. */
  autoFocusSelected?: boolean
}

function AccessRadioGroup({ value, onChange, autoFocusSelected = false }: AccessRadioGroupProps) {
  return (
    <Radio.Group
      label="Access level"
      description={ACCESS_HELP}
      value={value}
      onChange={(next) => {
        if (isAccessLevel(next)) onChange(next)
      }}
    >
      <Stack gap="xs" mt="xs">
        {ACCESS_LEVELS.map((level) => (
          <Radio
            key={level}
            value={level}
            label={ACCESS_LABELS[level]}
            data-autofocus={autoFocusSelected && level === value ? true : undefined}
          />
        ))}
      </Stack>
    </Radio.Group>
  )
}

export interface InviteDraft {
  email: string
  access: AccessLevel
  message: string
}

interface InviteFormProps {
  /** Lower-cased emails already in the workspace, to catch duplicate invitations. */
  existingEmails: ReadonlySet<string>
  onSubmit: (draft: InviteDraft) => void
  onCancel: () => void
}

export function InviteForm({ existingEmails, onSubmit, onCancel }: InviteFormProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState<InviteDraft>({ email: '', access: 'viewer', message: '' })
  const [emailError, setEmailError] = useState<string | undefined>(undefined)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const email = values.email.trim()
    let error: string | undefined
    if (email.length === 0) error = 'Enter an email address'
    else if (!EMAIL_PATTERN.test(email)) error = 'Enter an email address like name@example.com'
    else if (existingEmails.has(email.toLowerCase())) error = 'This person is already invited'
    setEmailError(error)

    if (error) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }

    onSubmit({ email, access: values.access, message: values.message.trim() })
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate>
      <Stack gap="md">
        <TextInput
          type="email"
          label="Email"
          placeholder="name@example.com"
          required
          autoComplete="off"
          data-autofocus
          value={values.email}
          onChange={(event) => {
            const email = event.currentTarget.value
            setValues((current) => ({ ...current, email }))
            setEmailError(undefined)
          }}
          error={emailError}
        />
        <AccessRadioGroup
          value={values.access}
          onChange={(access) => setValues((current) => ({ ...current, access }))}
        />
        <Textarea
          label="Message"
          placeholder="Add a personal note to the invitation"
          autosize
          minRows={3}
          maxRows={6}
          value={values.message}
          onChange={(event) => {
            const message = event.currentTarget.value
            setValues((current) => ({ ...current, message }))
          }}
        />
        <Group justify="flex-end" gap="sm" mt="xs">
          <Button variant="default" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Send invitation</Button>
        </Group>
      </Stack>
    </form>
  )
}

interface AccessFormProps {
  access: AccessLevel
  onSubmit: (access: AccessLevel) => void
  onCancel: () => void
}

export function AccessForm({ access, onSubmit, onCancel }: AccessFormProps) {
  const [value, setValue] = useState<AccessLevel>(access)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit(value)
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Stack gap="md">
        <AccessRadioGroup value={value} onChange={setValue} autoFocusSelected />
        <Group justify="flex-end" gap="sm" mt="xs">
          <Button variant="default" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Save access</Button>
        </Group>
      </Stack>
    </form>
  )
}
