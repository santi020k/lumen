import { countLumenCharacters } from '@santi020k/lumen-core'
import {
  Button,
  Card,
  CharacterCount,
  type DialogFormState,
  Field,
  FieldError,
  Input,
  Label,
  Stack,
  Textarea
} from '@santi020k/lumen-react'
import { useState } from 'react'

import {
  CaptchaFieldRecipe,
  type CaptchaFieldRecipeProps
} from '../../../../packages/lumen/templates/react/captcha-field/src/lumen/captcha-field'
import { FormDialogRecipe } from '../../../../packages/lumen/templates/react/form-dialog/src/lumen/form-dialog'
import {
  SchemaFormRecipe,
  type SchemaFormSchema
} from '../../../../packages/lumen/templates/react/schema-form/src/lumen/schema-form'

interface Profile {
  bio: string
  email: string
}

const bioLimit = 80

const readText = (input: unknown, key: string): string => {
  if (typeof input !== 'object' || input === null) return ''

  const value: unknown = Reflect.get(input, key)

  return typeof value === 'string' ? value.trim() : ''
}

const isEmail = (value: string): boolean => {
  const at = value.indexOf('@')

  return at > 0 && at === value.lastIndexOf('@') && at < value.length - 1 && !value.includes(' ')
}

// A hand-written Standard Schema, so the docs need no schema library. Zod, Valibot or ArkType fit here.
const profileSchema: SchemaFormSchema<Profile> = {
  '~standard': {
    validate: input => {
      const email = readText(input, 'email')
      const bio = readText(input, 'bio')

      const issues = [
        ...(isEmail(email) ? [] : [{ message: 'Enter an email address such as ada@example.com.', path: ['email'] }]),
        ...(countLumenCharacters(bio) > bioLimit
          ? [{ message: `Shorten your bio to ${bioLimit} characters or fewer.`, path: ['bio'] }]
          : [])
      ]

      return issues.length ? { issues } : { value: { bio, email } }
    }
  }
}

const wait = (ms: number): Promise<void> =>
  new Promise(resolve => {
    window.setTimeout(resolve, ms)
  })

// Stands in for a vendor widget such as Turnstile. No third-party script loads in the docs.
const createDemoCaptcha =
  (fail: boolean): CaptchaFieldRecipeProps['mount'] =>
  async (container, { onError, onReady, onVerify }) => {
    await wait(600)

    if (fail) {
      onError()

      return () => undefined
    }

    // Vendor widgets render their own markup, so this stand-in uses a plain native checkbox.
    const label = container.ownerDocument.createElement('label')
    const checkbox = container.ownerDocument.createElement('input')

    checkbox.type = 'checkbox'

    checkbox.addEventListener('change', () => {
      if (checkbox.checked) onVerify('demo-token')
    })

    label.append(checkbox, ' Verify you are human (demo widget)')

    container.append(label)

    onReady()

    return () => {
      label.remove()
    }
  }

const passingCaptcha = createDemoCaptcha(false)
const failingCaptcha = createDemoCaptcha(true)

export const FormRecipesDemo = () => {
  const [bio, setBio] = useState('Builds accessible interfaces.')
  const [saved, setSaved] = useState('')
  const [dialog, setDialog] = useState<'default' | 'destructive' | undefined>(undefined)
  const [captchaFails, setCaptchaFails] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | undefined>(undefined)
  const [captchaError, setCaptchaError] = useState<string | undefined>(undefined)
  const [captchaResult, setCaptchaResult] = useState('')

  return (
    <>
      <Card>
        <h2>Schema-validated form with a character limit</h2>
        <SchemaFormRecipe
          id="schema-profile"
          label="Profile"
          schema={profileSchema}
          summaryHeading="Check these fields"
          successMessage="Profile saved."
          failureMessage="We couldn't save the profile. Your changes are still here."
          submit={async values => {
            await wait(300)

            setSaved(values.email)
          }}
        >
          {({ fieldError, pending }) => (
            <Stack gap="group">
              <Field invalid={Boolean(fieldError('email'))}>
                <Label htmlFor="schema-email">Email</Label>
                <Input
                  id="schema-email"
                  name="email"
                  type="email"
                  disabled={pending}
                  aria-invalid={Boolean(fieldError('email'))}
                  aria-describedby="schema-email-error"
                />
                <FieldError id="schema-email-error" message={fieldError('email')} />
              </Field>
              <Field invalid={Boolean(fieldError('bio'))}>
                <Label htmlFor="schema-bio">Bio</Label>
                <Textarea
                  id="schema-bio"
                  name="bio"
                  rows={3}
                  value={bio}
                  disabled={pending}
                  aria-invalid={Boolean(fieldError('bio'))}
                  aria-describedby="schema-bio-error"
                  onChange={event => {
                    setBio(event.target.value)
                  }}
                />
                <CharacterCount controlId="schema-bio" max={bioLimit} value={bio} />
                <FieldError id="schema-bio-error" message={fieldError('bio')} />
              </Field>
              <Button type="submit" loading={pending}>
                Save profile
              </Button>
            </Stack>
          )}
        </SchemaFormRecipe>
        <output aria-live="polite">{saved ? `Saved ${saved}.` : 'Not saved yet.'}</output>
      </Card>
      <Card>
        <h2>Forms in dialogs</h2>
        <Stack direction="horizontal" wrap gap="related">
          <Button
            onClick={() => {
              setDialog('default')
            }}
          >
            Rename project
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              setDialog('destructive')
            }}
          >
            Delete project
          </Button>
        </Stack>
        <FormDialogRecipe
          open={dialog === 'default'}
          onOpenChange={open => {
            if (!open) setDialog(undefined)
          }}
          title="Rename project"
          summaryHeading="Check these fields"
          cancelLabel="Cancel"
          submitLabel="Rename"
          failureMessage="We couldn't rename the project. Try again."
          submit={async values => {
            await wait(800)

            return values.get('name') === 'taken'
              ? [{ controlId: 'dialog-project-name', message: 'That name is taken.', name: 'name' }]
              : undefined
          }}
        >
          {({ errors, pending }: DialogFormState) => {
            const error = errors.fields.find(item => item.name === 'name')?.message

            return (
              <Field invalid={Boolean(error)}>
                <Label htmlFor="dialog-project-name">Project name</Label>
                <Input
                  id="dialog-project-name"
                  name="name"
                  required
                  disabled={pending}
                  defaultValue="Lumen docs"
                  aria-invalid={Boolean(error)}
                  aria-describedby="dialog-project-name-hint dialog-project-name-error"
                />
                <p id="dialog-project-name-hint">Type “taken” to see a server error.</p>
                <FieldError id="dialog-project-name-error" message={error} />
              </Field>
            )
          }}
        </FormDialogRecipe>
        <FormDialogRecipe
          variant="destructive"
          open={dialog === 'destructive'}
          onOpenChange={open => {
            if (!open) setDialog(undefined)
          }}
          title="Delete this project?"
          description="This removes the project and its history. You can't undo this."
          summaryHeading="Check these fields"
          cancelLabel="Keep project"
          submitLabel="Delete project"
          failureMessage="We couldn't delete the project. Try again."
          submit={async () => {
            await wait(800)
          }}
        >
          {({ pending }) => (
            <Field>
              <Label htmlFor="dialog-delete-reason">Reason (optional)</Label>
              <Input id="dialog-delete-reason" name="reason" disabled={pending} />
            </Field>
          )}
        </FormDialogRecipe>
      </Card>
      <Card>
        <h2>Captcha slot</h2>
        <p>A simulated widget stands in for Turnstile; the docs load no third-party script.</p>
        <form
          noValidate
          onSubmit={event => {
            event.preventDefault()

            setCaptchaError(captchaToken ? undefined : 'Complete the security check.')

            setCaptchaResult(captchaToken ? 'Token ready for server verification.' : '')
          }}
        >
          <Stack gap="group">
            <CaptchaFieldRecipe
              id="demo-captcha"
              label="Security check"
              error={captchaError}
              mount={captchaFails ? failingCaptcha : passingCaptcha}
              labels={{
                expired: 'The check expired.',
                failed: 'The check could not load.',
                loading: 'Loading the security check…',
                retry: 'Try again',
                verified: 'Check complete.'
              }}
              onTokenChange={token => {
                setCaptchaToken(token)

                if (token) setCaptchaError(undefined)
              }}
            />
            <Stack direction="horizontal" wrap gap="related">
              <Button type="submit">Create account</Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCaptchaFails(current => !current)
                }}
              >
                {captchaFails ? 'Load normally' : 'Simulate a load failure'}
              </Button>
            </Stack>
          </Stack>
        </form>
        <output aria-live="polite">{captchaResult}</output>
      </Card>
    </>
  )
}
