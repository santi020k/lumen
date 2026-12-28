export const nativeExample = `---
import { Button, ErrorSummary, Form } from '@santi020k/lumen-astro'
import { TextField } from '@santi020k/lumen-astro/form-controls'
---

<Form id="profile" preset="soft" action="/profile" method="POST">
  <ErrorSummary />
  <TextField label="Email" name="email" type="email" hint="We send receipts here." required />
  <Button type="submit">Save profile</Button>
</Form>`

export const scriptedExample = `import { lumenFormSubmitEventName, readLumenFormSubmitDetail } from '@santi020k/lumen-core'

document.addEventListener(lumenFormSubmitEventName, event => {
  const detail = readLumenFormSubmitDetail(event)

  // Resolve with errors such as { email: 'That email is taken.' }, or with nothing for success.
  if (detail?.form.id === 'profile') detail.waitUntil(saveProfile(detail.values))
})`

export const reactExample = `import { Button, ErrorSummary, Form } from '@santi020k/lumen-react'
import { TextField } from '@santi020k/lumen-react/form-controls'

export const ProfileForm = () => (
  <Form preset="soft" submit={async values => saveProfile(values)}>
    {({ pending }) => (
      <>
        <ErrorSummary />
        <TextField label="Email" name="email" type="email" hint="We send receipts here." required />
        <Button loading={pending} type="submit">Save profile</Button>
      </>
    )}
  </Form>
)`

export const rulesExample = `import { setLumenFormValidator } from '@santi020k/lumen-core'

const form = document.querySelector<HTMLFormElement>('#trip')

if (form) {
  setLumenFormValidator(form, values => {
    const start = String(values.get('start'))
    const end = String(values.get('end'))

    return { end: start && end && end < start ? 'Choose an end date after the start date.' : null }
  })
}`

export const schemaExample = `import { createLumenSchemaValidator } from '@santi020k/lumen-core'
import { Button, ErrorSummary, Form } from '@santi020k/lumen-react'
import { FieldRow, TextField } from '@santi020k/lumen-react/form-controls'

const validateTrip = createLumenSchemaValidator(tripSchema)

export const TripForm = () => (
  <Form preset="default" submit={saveTrip} validate={validateTrip}>
    <ErrorSummary />
    <FieldRow>
      <TextField label="Start" name="start" type="date" required />
      <TextField label="End" name="end" type="date" required />
    </FieldRow>
    <Button type="submit">Save trip</Button>
  </Form>
)`

export const messagesExample = `---
import { Form } from '@santi020k/lumen-astro'
import { resolveLumenValidationMessages } from '@santi020k/lumen-core'
---

<Form preset="elevated" lang="es" messages={resolveLumenValidationMessages('es')}>…</Form>`
