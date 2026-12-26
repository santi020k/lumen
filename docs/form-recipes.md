# Form recipes

These recipes cover gaps that consumer projects kept rebuilding: a character counter, a captcha
slot, schema validation, feedback, a form inside a dialog, and two layouts for short public forms.
Only the counter is a library component. The rest are editable recipes built from public Lumen components. Captcha fields support Astro,
React and Elements. See the [live examples](https://lumen.santi020k.com/docs/web/consumer-workflows).

```bash
lumen add schema-form --target react
lumen add form-dialog --target react
lumen add captcha-field --target react
lumen add captcha-field --target astro
lumen add captcha-field --target elements
lumen add question-form --target astro
lumen add sentence-form --target astro
```

Every recipe leaves requests, authorization, idempotency, and business rules to the application.

## Character limits

`CharacterCount` shows how many characters are left under an input or textarea. It's available in
Astro (with `UIPrimitives`), React, and Elements.

```astro
<Field>
  <Label for="bio">Bio</Label>
  <Textarea id="bio" name="bio" />
  <CharacterCount controlId="bio" max={160} />
  <FieldError />
</Field>
```

```tsx
;<Field>
  <Label htmlFor="bio">Bio</Label>
  <Textarea id="bio" name="bio" value={bio} onChange={event => setBio(event.target.value)} />
  <CharacterCount controlId="bio" max={160} value={bio} />
</Field>
```

```html
<lumen-field>
  <lumen-label for="bio">Bio</lumen-label>
  <lumen-textarea id="bio" name="bio"></lumen-textarea>
  <lumen-character-count for="bio" max="160"></lumen-character-count>
</lumen-field>
```

- It pairs with the control named by `controlId` (Elements: `for`), or with the control of the
  enclosing `Field`. It adds its text to the control's `aria-describedby`, so the count is read when
  the control gets focus, and removes it on unmount.
- It counts user-perceived characters: grapheme clusters through `Intl.Segmenter`, or code points
  where that isn't available. An emoji with a skin tone or a family emoji counts once. The core
  helper `countLumenCharacters` uses the same rule for validation.
- A visually hidden polite live region announces only when typing crosses a threshold
  (`announceAt`, default 20, 10 and 0 characters left), goes over the limit, or comes back within
  it. Ordinary keystrokes and deletions stay silent, and nothing is announced during IME
  composition until it ends.
- `data-state` is `within`, `near` (at or below the highest threshold under the limit), or `over`.
  Over the limit, the control also gets `data-ui-character-count-over="true"` for styling. The
  text, not the color, says the limit was passed.
- Localize with `remainingLabel` and `overLabel`. Each takes a `{count}` template or one template per
  `Intl.PluralRules` category, and `locale` formats the number. Elements accepts a JSON object in
  `remaining-label` and `over-label` for plural forms.

The counter never truncates or validates. Keep the limit in form validation so the error appears in
`FieldError` and `ErrorSummary` like any other rule:

```ts
form.addEventListener('ui:validate', event => {
  const control = event.detail.control

  if (control.name === 'bio') {
    control.setCustomValidity(countLumenCharacters(control.value) > 160 ? 'Shorten your bio to 160 characters.' : '')
  }
})
```

Avoid the native `maxlength` attribute when you show an over-limit state. It silently cuts pasted
text, and it counts UTF-16 code units, so an emoji can use two or more of the allowed characters.
The server must enforce the same limit with the same counting rule.

There is no `counter` prop on `Field`. Compose `CharacterCount` beside the hint and error to keep the
order and the copy in your markup.

## Captcha slot

Lumen doesn't ship a captcha component or load any vendor script. A widget such as Cloudflare
Turnstile renders its own iframe, sizes, theme, language, and callbacks, so a Lumen component would
only add a minimum height and some status text. The `captcha-field` recipe provides exactly that
around a vendor-neutral `mount` function:

- A `Field` with a `Label` that names a `fieldset` around the widget slot. The widget labels
  its own checkbox; the group gives it the field's name and description.
- A reserved `minBlockSize` (65px for Turnstile's normal and flexible sizes, 140px for compact), so
  the form doesn't shift when the widget appears.
- Polite status text for loading, verified, expired, and failed states, with a Spinner while
  loading and a Retry button after a failure or expiry. Retry remounts a fresh widget.
- A hidden input (`captcha-token` by default) that carries the token, and a `FieldError` for the
  form's own message, such as "Complete the security check".

```tsx
declare global {
  interface Window {
    turnstile?: {
      remove: (widgetId: string) => void
      render: (container: HTMLElement, options: Record<string, unknown>) => string
    }
  }
}

let turnstileScript: Promise<void> | undefined

const loadTurnstile = (): Promise<void> => {
  turnstileScript ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')

    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      turnstileScript = undefined
      reject(new Error('Turnstile failed to load'))
    }
    document.head.append(script)
  })

  return turnstileScript
}

// In Astro or Elements, use the installed CaptchaMount type for this function.
const mountTurnstile: CaptchaFieldRecipeProps['mount'] = async (
  container,
  { onError, onExpire, onReady, onVerify }
) => {
  await loadTurnstile()

  const turnstile = window.turnstile

  if (!turnstile) throw new Error('Turnstile is unavailable')

  const widgetId = turnstile.render(container, {
    sitekey: import.meta.env.PUBLIC_TURNSTILE_SITE_KEY,
    callback: onVerify,
    'expired-callback': onExpire,
    'error-callback': onError,
    'response-field': false
  })

  onReady()

  return () => turnstile.remove(widgetId)
}

;<CaptchaFieldRecipe
  id="signup-captcha"
  label="Security check"
  error={captchaError}
  mount={mountTurnstile}
  labels={{
    expired: 'The check expired.',
    failed: 'The check could not load.',
    loading: 'Loading the security check…',
    retry: 'Try again',
    verified: 'Check complete.'
  }}
/>
```

### Astro and Elements

Render `captcha-field.astro` with the same `id`, `label`, `labels`, optional `error`, `minBlockSize`
and `name` as above. Supply the mount function from a client script. With Astro's client router,
bind on page load and dispose before each swap.

```ts
import { bindCaptchaField } from '../lumen/captcha-controller'
import { mountTurnstile } from './my-widget'

const connect = () => {
  const field = document.getElementById('signup-captcha')
  if (!field) return

  const dispose = bindCaptchaField(field, mountTurnstile)
  document.addEventListener('astro:before-swap', dispose, { once: true })
}

document.addEventListener('astro:page-load', connect)
```

Without a client router, call `connect()` once after the markup loads. For Elements, import
the foundation stylesheet, edit `captcha-field.html` and import `bindCaptchaField` from the
installed `captcha-field.ts`. Call the returned disposer before removing the field. Each retry
uses a new container. Late callbacks from a previous attempt cannot replace the current token.

Before adding a captcha:

- Verify every token on the server with the vendor's verification endpoint (for Turnstile,
  `siteverify` with your secret key). A token in the browser proves nothing on its own.
- Allow the vendor's script and frame origins in your Content Security Policy.
- A captcha is a third-party request. Check your privacy notice and consent requirements, and keep
  secret keys in your secret store, never in client code.
- Disable the submit button only while a request is pending, not while the check is incomplete.
  Submit and show the missing check in `FieldError`, so keyboard and screen-reader users learn why.

## Schema-validated forms

For a form with native constraints and server errors, use [`Form` with `submit`](powerful-forms.md#start-with-form)
and no recipe. When the schema answers synchronously, add
[`validate={createLumenSchemaValidator(schema)}`](../packages/react/README.md#rules-across-fields).
Install this recipe for asynchronous schema rules or when `submit` needs the schema's typed output.
`SchemaFormRecipe` validates submitted values with any schema that implements
[Standard Schema](https://standardschema.dev), such as Zod, Valibot, or ArkType. The recipe reads the
schema's `~standard.validate` and imports no schema library.

```tsx
const profileSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  bio: z.string().max(160, 'Shorten your bio to 160 characters.')
})

<SchemaFormRecipe
  id="profile"
  label="Profile"
  schema={profileSchema}
  summaryHeading="Check these fields"
  successMessage="Profile saved."
  failureMessage="We couldn't save your profile. Your changes are still here."
  submit={async values => saveProfile(values)}
>
  {({ fieldError, pending }) => (
    <>
      <Field invalid={Boolean(fieldError('email'))}>
        <Label htmlFor="profile-email">Email</Label>
        <Input id="profile-email" name="email" type="email" disabled={pending}
          aria-invalid={Boolean(fieldError('email'))} aria-describedby="profile-email-error" />
        <FieldError id="profile-email-error" message={fieldError('email')} />
      </Field>
      <Button type="submit" loading={pending}>Save</Button>
    </>
  )}
</SchemaFormRecipe>
```

- Values come from `FormData`, one entry per field name. Pass `toInput` for repeated names,
  checkboxes, numbers, or nested objects.
- `submit` receives the schema's typed output. Return server errors in any `LumenFormErrorInput`
  shape and they appear in place; thrown errors show `failureMessage` and keep every value.
- After the first attempt, each change re-runs the schema so fixed fields clear. Only the latest
  run is applied.
- Errors link to controls whose `name` matches the issue path, so the summary links and focus land
  on the right field. Nested paths become names such as `contacts.0.email`.

The shared mapping is the core helper `normalizeLumenSchemaIssues(issues, getControlId?)`. It turns
Standard Schema issues into `LumenFormErrors`: a path becomes a field name, and an issue without a
path becomes a form-level message. Use it directly in server handlers and Astro Actions, or with
`useLumenFormWorkflow` (`validateValues`) when a synchronous schema should validate as people type.

## Forms in dialogs

`FormDialogRecipe` puts a form inside a modal `Dialog`, with the title, an error summary, your
fields, and a footer with Cancel and Submit. It's a thin layout over the `DialogForm` component,
which owns the submit, pending, error, and close behavior.

```tsx
;<FormDialogRecipe
  open={open}
  onOpenChange={setOpen}
  title="Rename project"
  summaryHeading="Check these fields"
  cancelLabel="Cancel"
  submitLabel="Rename"
  failureMessage="We couldn't rename the project. Try again."
  submit={async values => renameProject(values.get('name'))}
>
  {({ pending }) => (
    <Field>
      <Label htmlFor="project-name">Project name</Label>
      <Input id="project-name" name="name" required disabled={pending} />
    </Field>
  )}
</FormDialogRecipe>
```

- While a request is pending, Escape and outside presses don't close the dialog, Cancel is disabled,
  and Submit shows its loading state. The form sets `aria-busy`.
- Field or form errors returned from `submit` keep the dialog open and show the summary. Focus moves
  to the summary when it has a form-level message, else to the first invalid control. A thrown error
  shows `failureMessage` and keeps every value.
- Success closes the dialog and calls `onSuccess`. Closing or cancelling clears the errors.
- `variant="destructive"` uses `AlertDialog` and a destructive submit button, and ignores outside
  presses. Name the action in the button ("Delete project", not "OK"), and describe the result in
  `description`.

In Astro and Web Components, compose the same parts directly: put a `DialogForm` inside `Dialog` or
`AlertDialog`, with `DialogHeader`, `DialogBody`, and `DialogFooter` inside it. The runtime
dispatches a cancelable `ui:dialog-form-submit` event after the form passes validation. Call
`waitUntil` with your request while the event dispatches, and the same pending, error, and close
rules apply. Without a listener the form submits natively.

```ts
import { lumenDialogFormSubmitEventName, readLumenDialogFormSubmitDetail } from '@santi020k/lumen-core'

document.addEventListener(lumenDialogFormSubmitEventName, event => {
  const detail = readLumenDialogFormSubmitDetail(event)

  if (detail?.form.id === 'rename-form') detail.waitUntil(renameProject(detail.values.get('name')))
})
```

## Sign-in codes and provider slots

Install `auth-onboarding` for the target framework. It includes a six-digit InputOTP, one-time-code
autofill, and a disabled resend control. The application owns verification, rate limits, redirects
and provider credentials. Only enable a provider action after wiring its handler.

In React, pass `oauth` and `captcha` nodes and an `onResend(signal)` callback that resolves to the
next allowed time in epoch milliseconds. `resendAt` sets the initial deadline. In Astro use the
named `oauth` and `captcha` slots. In Elements replace the contents of the corresponding
`data-slot` containers. For either markup target, include the framework runtime and bind the
installed helper once the component mounts.

```ts
import { bindAuthResend, type RequestCode } from './auth-resend.js'

export function mountResend(container: HTMLElement, request: RequestCode, availableAt: number) {
  const controls = container.querySelector<HTMLElement>('[data-auth-resend]')
  if (!controls) throw new Error('Missing resend controls')
  return bindAuthResend(controls, request, availableAt)
}
```

Run the returned cleanup function when the screen unmounts. It aborts a pending request and
stops the timer. Supply localized strings in `data-wait` (with `{seconds}`), `data-sent` and
`data-failed` on the controls. Enforce the resend deadline on the server too.

## One question at a time

`lumen add question-form` installs a form that shows a single question with Back and Next. It suits
onboarding, surveys and short applications. Use a normal form when people compare or edit
their answers. Choose `astro`, `react` or `elements` with `--target`.

- Without JavaScript every question and the submit button are visible, so the form still works.
- Next and Enter check the current question with the browser's own validation before moving on.
- Focus moves to the new question's field, so its text is announced.
- Submitting returns to the first question that isn't valid. Answers stay in one native form.

Edit the questions in place. In Astro and Elements, keep `data-question` on each one; in React,
update `questionCount`. For forms added after the page loads in Elements, call `bindQuestionForm`:

```ts
import { bindQuestionForm } from './lumen/question-form'

const form = document.querySelector<HTMLFormElement>('#project-questions')

if (form) bindQuestionForm(form)
```

## Fill in the sentence

`lumen add sentence-form` installs a contact form written as two sentences, with underlined fields
that grow with their content. It works for up to about five short answers. Each field keeps an
`aria-label`, because the words around it don't name it. Pass `values` and `errors` back to the Astro
or React form when the server rejects it; messages appear under the text and are linked to their
field.

The project choice is a `NativeSelect`, so it can sit in a line of text and size to its option.
Translate the sentences as a whole: word order changes between languages, so don't translate the
fragments between the fields one by one.

## Support feedback

Install the editable form with `lumen add support-feedback --target astro`, substituting
`react` or `elements` for those adapters. Supply the HTTP POST endpoint as `action` and an
`id` prefix in Astro. In Elements, edit the form action and give each instance unique IDs.
Use the Astro slot or React children for any app-owned hidden fields.

The form submits a required `message` of up to 2,000 characters. Trim and validate it on the
server. On failure, pass the original `message` and a localized `error` back to the Astro or
React form. The draft stays editable for the next POST. Confirm delivery only after your
application accepts the message. The recipe includes no analytics or transport client.

In Elements, import `showFeedbackError` from the installed `support-feedback.ts`. For a full
page response, restore the draft in the field's `value` before calling the helper. For an
in-place retry, keep the submitted message until the response arrives.

```ts
import { showFeedbackError } from './support-feedback'

function onRejected(form: HTMLFormElement, submittedMessage: string) {
  showFeedbackError(form, submittedMessage, 'We could not send your feedback. Try again.')
}
```

The helper focuses the field, displays the error as text and clears it on the next edit.
It returns `false` if the draft has changed, so a late response leaves newer edits alone.
