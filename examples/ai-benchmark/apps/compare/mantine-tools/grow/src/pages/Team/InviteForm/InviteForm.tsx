import { Button, Group, Stack, Text, TextInput, Textarea } from '@mantine/core'
import { useRef, useState, type FormEvent } from 'react'
import { AccessLevelField } from '../AccessLevelField'
import {
  INITIAL_INVITE_VALUES,
  MESSAGE_MAX_LENGTH,
  validateInvite,
  type InviteFormErrors,
  type InviteFormValues
} from './validation'
import classes from './InviteForm.module.css'

interface InviteFormProps {
  takenEmails: string[]
  onSubmit: (values: InviteFormValues) => void
  onCancel: () => void
}

export function InviteForm({ takenEmails, onSubmit, onCancel }: InviteFormProps) {
  const [values, setValues] = useState<InviteFormValues>(INITIAL_INVITE_VALUES)
  const [errors, setErrors] = useState<InviteFormErrors>({})
  const emailRef = useRef<HTMLInputElement>(null)
  const messageRef = useRef<HTMLTextAreaElement>(null)

  const setField = <K extends keyof InviteFormValues>(field: K, value: InviteFormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validateInvite(values, takenEmails)
    setErrors(nextErrors)
    if (nextErrors.email) return emailRef.current?.focus()
    if (nextErrors.message) return messageRef.current?.focus()
    onSubmit({ ...values, email: values.email.trim().toLowerCase(), message: values.message.trim() })
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="Invite member">
      <Stack gap="md">
        <TextInput
          ref={emailRef}
          type="email"
          label="Email"
          placeholder="name@example.com"
          withAsterisk
          autoComplete="off"
          data-autofocus
          value={values.email}
          onChange={(event) => setField('email', event.currentTarget.value)}
          error={errors.email}
        />
        <AccessLevelField value={values.access} onChange={(value) => setField('access', value)} />
        <Textarea
          ref={messageRef}
          label="Message"
          placeholder="Add a note to the invitation email"
          autosize
          minRows={3}
          maxRows={6}
          maxLength={MESSAGE_MAX_LENGTH}
          value={values.message}
          onChange={(event) => setField('message', event.currentTarget.value)}
          error={errors.message}
          bottomSection={
            <Text size="xs" className={classes.counter} aria-hidden="true">
              {values.message.length}/{MESSAGE_MAX_LENGTH}
            </Text>
          }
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
