export const nativeExample = `---
import { Button, ErrorSummary, Field, Form, Input } from '@santi020k/lumen-astro'
---

<Form action="/profile" method="POST">
  <ErrorSummary />
  <Field label="Email" name="email" hint="We send receipts here." required>
    {(control) => <Input {...control} type="email" />}
  </Field>
  <Button type="submit">Save profile</Button>
</Form>`

export const scriptedExample = `import { lumenFormSubmitEventName, readLumenFormSubmitDetail } from '@santi020k/lumen-core'

document.addEventListener(lumenFormSubmitEventName, event => {
  const detail = readLumenFormSubmitDetail(event)

  // Resolve with errors such as { email: 'That email is taken.' }, or with nothing for success.
  if (detail?.form.id === 'profile') detail.waitUntil(saveProfile(detail.values))
})`

export const reactExample = `import { Button, ErrorSummary, Field, Form, Input } from '@santi020k/lumen-react'

export const ProfileForm = () => (
  <Form submit={async values => saveProfile(values)}>
    {({ pending }) => (
      <>
        <ErrorSummary />
        <Field hint="We send receipts here." label="Email" name="email" required>
          <Input type="email" />
        </Field>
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
import { Button, ErrorSummary, Field, Form, Input } from '@santi020k/lumen-react'

const validateTrip = createLumenSchemaValidator(tripSchema)

export const TripForm = () => (
  <Form submit={saveTrip} validate={validateTrip}>
    <ErrorSummary />
    <Field label="Start" name="start" required>
      <Input type="date" />
    </Field>
    <Field label="End" name="end" required>
      <Input type="date" />
    </Field>
    <Button type="submit">Save trip</Button>
  </Form>
)`

export const messagesExample = `---
import { Form } from '@santi020k/lumen-astro'
import { resolveLumenValidationMessages } from '@santi020k/lumen-core'
---

<Form lang="es" messages={resolveLumenValidationMessages('es')}>…</Form>`
