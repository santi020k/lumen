import { Button, Group, SimpleGrid, Stack, TextInput } from '@mantine/core'
import { useRef, useState, type FormEvent } from 'react'
import { showToast } from '../../toast'
import type { Profile } from '../../types'
import { SectionTitle } from './SectionTitle'
import classes from './Settings.module.css'

type ProfileErrors = Partial<Record<keyof Profile, string>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateProfile(values: Profile): ProfileErrors {
  const errors: ProfileErrors = {}
  if (values.name.trim() === '') errors.name = 'Enter your name'
  if (values.email.trim() === '') errors.email = 'Enter your email address'
  else if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Enter an email address like name@example.com'
  return errors
}

interface ProfileTabProps {
  profile: Profile
  onProfileChange: (profile: Profile) => void
}

export function ProfileTab({ profile, onProfileChange }: ProfileTabProps) {
  const [values, setValues] = useState<Profile>(profile)
  const [errors, setErrors] = useState<ProfileErrors>({})
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)

  const setField = (field: keyof Profile, value: string) => {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validateProfile(values)
    setErrors(nextErrors)
    if (nextErrors.name) return nameRef.current?.focus()
    if (nextErrors.email) return emailRef.current?.focus()
    const saved = { name: values.name.trim(), email: values.email.trim() }
    setValues(saved)
    onProfileChange(saved)
    showToast('Profile saved', 'Your name and email are up to date.')
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-labelledby="profile-heading">
      <Stack gap="lg">
        <SectionTitle id="profile-heading" title="Profile" description="How your teammates see you in Fieldnote." />
        <SimpleGrid cols={{ base: 1, sm: 2 }} className={classes.row}>
          <TextInput
            ref={nameRef}
            label="Name"
            placeholder="Your name"
            withAsterisk
            autoComplete="name"
            value={values.name}
            onChange={(event) => setField('name', event.currentTarget.value)}
            error={errors.name}
          />
          <TextInput
            ref={emailRef}
            type="email"
            label="Email"
            placeholder="you@example.com"
            withAsterisk
            autoComplete="email"
            value={values.email}
            onChange={(event) => setField('email', event.currentTarget.value)}
            error={errors.email}
          />
        </SimpleGrid>
        <Group>
          <Button type="submit">Save profile</Button>
        </Group>
      </Stack>
    </form>
  )
}
