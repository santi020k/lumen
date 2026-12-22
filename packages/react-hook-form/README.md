<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-dark.svg">
      <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen UI · React Hook Form</h1>

<p align="center">Composite controls · Managed field state · Typed adapters</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@santi020k/lumen-react-hook-form"><img src="https://img.shields.io/npm/v/@santi020k/lumen-react-hook-form?style=flat-square&color=0369a0" alt="npm version"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://lumen.santi020k.com/docs/forms/react-hook-form">Documentation</a>
  ·
  <a href="https://www.npmjs.com/package/@santi020k/lumen-react-hook-form">npm</a>
  ·
  <a href="https://github.com/santi020k/lumen/tree/main/packages/react-hook-form">Source</a>
  ·
  <a href="https://github.com/santi020k/lumen/issues">Issues</a>
</p>

**Package:** `@santi020k/lumen-react-hook-form`

**On this page:** [Install](#install) · [Usage](#usage) · [Resources](#resources)

Optional React Hook Form adapters for Lumen composite controls.

Use React Hook Form's `register()` directly with native-backed controls such as `Input`,
`Textarea`, `Checkbox`, `Switch`, `Slider`, `NativeSelect`, `NumberField`, `SearchField`,
`TimeField`, and `FileUpload`. Install this package only for composite controls whose public value
is managed through `Controller`.

## Install

Install both Lumen packages together in a React 19 or newer app. The command uses the
published versions and keeps React Hook Form in its supported range.

```bash
pnpm add @santi020k/lumen-react @santi020k/lumen-react-hook-form react-hook-form@^7.76.0
```

Lumen 7 requires both Lumen packages on major 7. Keep `@santi020k/lumen-react-hook-form@6`
in apps using Lumen React 4, 5 or 6 until you migrate. If you haven't set up Lumen styles
yet, import the full stylesheet once in the application entry.

```tsx
import '@santi020k/lumen-react/styles.css'
```

## Usage

```tsx
import { Button, Field, FieldError, Form, Label } from '@santi020k/lumen-react'
import { getLumenManagedFieldState, LumenSelectController } from '@santi020k/lumen-react-hook-form'
import { useForm } from 'react-hook-form'

type ProfileValues = {
  role: string
}

export function ProfileForm() {
  const {
    control,
    formState: { errors },
    handleSubmit
  } = useForm<ProfileValues>({ defaultValues: { role: '' } })
  const state = getLumenManagedFieldState(
    {
      error: errors.role,
      invalid: Boolean(errors.role)
    },
    'role'
  )

  return (
    <Form onSubmit={handleSubmit(console.log)} status="idle">
      <Field invalid={state.invalid}>
        <Label htmlFor={state.controlId}>Role</Label>
        <LumenSelectController
          aria-describedby={state['aria-describedby']}
          aria-invalid={state['aria-invalid']}
          control={control}
          id={state.controlId}
          name="role"
          options={[
            { label: 'Designer', value: 'designer' },
            { label: 'Engineer', value: 'engineer' }
          ]}
          placeholder="Choose a role"
          rules={{ required: 'Choose a role' }}
        />
        <FieldError id={state.errorId} message={state.errorMessage} />
      </Field>
      <Button type="submit">Save</Button>
    </Form>
  )
}
```

The package also exports `LumenDatePickerController`, `LumenInputOTPController`, and
`LumenListBoxController`. Schema resolvers, field arrays, authorization, and persistence remain
application concerns.

`LumenDatePickerController`, `LumenSelectController`, and `LumenListBoxController` register their
visible trigger or list as the focus target, so `setFocus` and invalid submits move focus to the
control people use while native validity stays on the submitted native field. The field is marked
touched when focus leaves the whole component, not when it moves into its calendar or options.
A ListBox focus exit invokes blur validation once, including when its native proxy forwards focus events.

### Empty selections and reset in Lumen 6

Initialize a required Select with an empty string when the person must make a choice. Lumen 6 keeps
that value empty and shows the placeholder; it does not silently select the first option. Use
`rules={{ required: 'Choose a role' }}` for React Hook Form validation. Add `required` too when the
native field should expose browser validity. The generated empty placeholder is not a real choice.

Call `reset()` to restore the form defaults, or `resetField('role')` to restore only that field.
Both the visible selection and the native submitted value follow React Hook Form. Pass `disabled`
to the controller when a field must be excluded from submission; disabling only a surrounding
visual element does not update React Hook Form's field state.

## Zod and Yup

Use the official React Hook Form resolvers for schema validation. Zod and Yup stay optional and are
not bundled by Lumen.

```bash
# Zod
pnpm add @hookform/resolvers zod

# Yup
pnpm add @hookform/resolvers yup
```

```tsx
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import * as z from 'zod'

const schema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  role: z.string().trim().min(1, 'Choose a role')
})

const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
  defaultValues: { email: '', role: '' },
  resolver: zodResolver(schema)
})
```

```tsx
import { yupResolver } from '@hookform/resolvers/yup'
import { useForm } from 'react-hook-form'
import * as yup from 'yup'

const schema = yup.object({
  email: yup.string().trim().email('Enter a valid email').required('Email is required'),
  role: yup.string().trim().required('Choose a role')
})

const form = useForm<yup.InferType<typeof schema>>({
  defaultValues: { email: '', role: '' },
  resolver: yupResolver(schema)
})
```

Read errors from `form.formState.errors` and pass them through `getLumenManagedFieldState` as in
the adapter example above. React Hook Form remains the only validation owner; do not also mount
Lumen's `useFormValidation` on the same form.

## Exact amount drafts

`LumenAmountFieldController` keeps React Hook Form's value as an ASCII decimal string while the
visible field formats its locale. Use `getLumenManagedFieldState` to link host errors and supply
host rules for required values, complete drafts and domain limits. Do not register the formatted
visible input separately. React Hook Form remains the validation owner.

```tsx
;<LumenAmountFieldController
  control={form.control}
  name="amount"
  locale="es-CO"
  aria-label="Amount COP"
  rules={{ required: 'Enter an amount' }}
/>
```

Initialize `amount` to a string such as `"1234.50"`; `form.reset()` restores the managed draft.
See [consumer workflows](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md#executable-consumer-workflows).

## Resources

| Guide                                                                                 | What you will find                                        |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| [React setup](https://github.com/santi020k/lumen/blob/main/packages/react/README.md)  | React setup guidance and examples.                        |
| [Error handling](https://github.com/santi020k/lumen/blob/main/docs/error-handling.md) | Field feedback, summaries, alerts, and recovery surfaces. |
| [Contributing](https://github.com/santi020k/lumen/blob/main/CONTRIBUTING.md)          | Setup, checks, and contribution workflow.                 |
| [Release history](https://github.com/santi020k/lumen/releases)                        | Published releases and version notes.                     |

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](https://github.com/santi020k/lumen/blob/main/LICENSE); third-party artwork retains its own notices.
