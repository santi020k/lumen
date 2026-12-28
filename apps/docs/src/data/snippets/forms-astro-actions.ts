export const actionForm = `---
import { actions, isInputError } from 'astro:actions'
import { Button, ErrorSummary, Form, normalizeAstroActionErrors } from '@santi020k/lumen-astro'
import { TextField } from '@santi020k/lumen-astro/form-controls'

const result = Astro.getActionResult(actions.updateProfile)
const errors = result?.error && isInputError(result.error)
  ? normalizeAstroActionErrors(result.error, {
      email: 'profile-email',
      name: 'profile-name'
    })
  : normalizeAstroActionErrors(result?.error)
---

<Form preset="soft" action={actions.updateProfile} method="POST" status={result?.error ? 'error' : 'idle'}>
  <ErrorSummary errors={errors} />
  <TextField id="profile-name" label="Name" name="name" errors={errors} minlength={2} required />
  <TextField id="profile-email" label="Email" name="email" type="email" errors={errors} required />
  <Button type="submit">Save profile</Button>
</Form>`
