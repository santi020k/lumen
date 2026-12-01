export const actionForm = `---
import { actions, isInputError } from 'astro:actions'
import {
  Button,
  ErrorSummary,
  Field,
  FieldError,
  Form,
  Input,
  Label,
  normalizeAstroActionErrors
} from '@santi020k/lumen-astro'

const result = Astro.getActionResult(actions.updateProfile)
const errors = result?.error && isInputError(result.error)
  ? normalizeAstroActionErrors(result.error, {
      email: 'profile-email',
      name: 'profile-name'
    })
  : normalizeAstroActionErrors(result?.error)

const emailError = errors.fields.find(error => error.name === 'email')
---

<Form action={actions.updateProfile} method="POST" status={result?.error ? 'error' : 'idle'}>
  <ErrorSummary errors={errors} />
  <Field controlId="profile-email" describedBy="profile-email-error">
    <Label for="profile-email">Email</Label>
    <Input
      aria-describedby={emailError ? 'profile-email-error' : undefined}
      aria-invalid={emailError ? 'true' : undefined}
      id="profile-email"
      name="email"
      required
      type="email"
    />
    <FieldError id="profile-email-error" message={emailError?.message} />
  </Field>
  <Button type="submit">Save profile</Button>
</Form>`
