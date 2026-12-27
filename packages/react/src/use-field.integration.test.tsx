// @vitest-environment jsdom

import { useForm as useTanStackForm } from '@tanstack/react-form'
import { act, type ComponentType, type ReactElement, type Ref } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { useController, useForm } from 'react-hook-form'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { AmountField } from './amount-field.js'
import { Button } from './editorial-controls.js'
import { FieldError } from './field-error.js'
import { Input } from './input.js'
import { Label } from './label.js'
import { type LumenFieldOptions, useLumenField, useLumenTextField } from './use-field.js'

interface Values {
  amount: string
  email: string
}

interface FormProps {
  onSubmit: (values: Values) => void
}

type FieldOptions = LumenFieldOptions<string> & { inputRef?: Ref<HTMLInputElement> }

const validateEmail = (value: string): string | undefined => {
  if (value === '') return 'Enter an email'

  return value.includes('@') ? undefined : 'Enter a valid email'
}

const validateAmount = (value: string): string | undefined => (value === '' ? 'Enter an amount' : undefined)

const EmailField = ({ inputRef, ...options }: FieldOptions) => {
  const field = useLumenTextField({ ...options, id: options.name })

  return (
    <div>
      <Label {...field.labelProps}>Email</Label>
      <Input ref={inputRef} {...field.inputProps} />
      <FieldError {...field.errorProps} />
    </div>
  )
}

const AmountInput = ({ inputRef, ...options }: FieldOptions) => {
  const field = useLumenField({ ...options, id: options.name })

  return (
    <div>
      <Label {...field.labelProps}>Amount (USD)</Label>
      <AmountField ref={inputRef} {...field.controlProps} />
      <FieldError {...field.errorProps} />
    </div>
  )
}

const ReactHookForm = ({ onSubmit }: FormProps) => {
  const { control, handleSubmit, reset } = useForm<Values>({
    defaultValues: { amount: '', email: '' },
    mode: 'onBlur',
    reValidateMode: 'onBlur'
  })

  const email = useController({ control, name: 'email', rules: { validate: value => validateEmail(value) ?? true } })
  const amount = useController({ control, name: 'amount', rules: { validate: value => validateAmount(value) ?? true } })

  return (
    <form
      noValidate
      onSubmit={event => {
        handleSubmit(onSubmit)(event).catch((error: unknown) => {
          throw error
        })
      }}
    >
      <EmailField
        name={email.field.name}
        inputRef={email.field.ref}
        error={email.fieldState.error?.message}
        onBlur={email.field.onBlur}
        onValueChange={email.field.onChange}
        value={email.field.value}
      />
      <AmountInput
        name={amount.field.name}
        inputRef={amount.field.ref}
        error={amount.fieldState.error?.message}
        onBlur={amount.field.onBlur}
        onValueChange={amount.field.onChange}
        value={amount.field.value}
      />
      <Button
        onClick={() => {
          reset()
        }}
        type="button"
      >
        Reset
      </Button>
    </form>
  )
}

const TanStackForm = ({ onSubmit }: FormProps) => {
  const form = useTanStackForm({
    defaultValues: { amount: '', email: '' },
    onSubmit: ({ value }) => {
      onSubmit(value)
    }
  })

  return (
    <form
      noValidate
      onSubmit={event => {
        event.preventDefault()

        form.handleSubmit().catch((error: unknown) => {
          throw error
        })
      }}
    >
      <form.Field name="email" validators={{ onBlur: ({ value }) => validateEmail(value) }}>
        {field => (
          <EmailField
            name={field.name}
            error={field.state.meta.errors[0]}
            onBlur={field.handleBlur}
            onValueChange={field.handleChange}
            value={field.state.value}
          />
        )}
      </form.Field>
      <form.Field name="amount" validators={{ onBlur: ({ value }) => validateAmount(value) }}>
        {field => (
          <AmountInput
            name={field.name}
            error={field.state.meta.errors[0]}
            onBlur={field.handleBlur}
            onValueChange={field.handleChange}
            value={field.state.value}
          />
        )}
      </form.Field>
      <Button
        onClick={() => {
          form.reset()
        }}
        type="button"
      >
        Reset
      </Button>
    </form>
  )
}

const mounted: Root[] = []

const mount = (element: ReactElement): HTMLDivElement => {
  const container = document.createElement('div')
  const root = createRoot(container)

  document.body.append(container)

  mounted.push(root)

  act(() => {
    root.render(element)
  })

  return container
}

const requireElement = <Type extends Element>(root: ParentNode, selector: string, type: new () => Type): Type => {
  const element = root.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector}`)

  return element
}

/** Lets both libraries finish their promise-based validation inside act. */
const settle = async (run: () => void): Promise<void> => {
  await act(async () => {
    run()

    await new Promise<void>(resolve => {
      setTimeout(resolve, 0)
    })
  })
}

const typeInto = (input: HTMLInputElement, value: string): void => {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')

  if (!descriptor?.set) throw new Error('Expected native input value setter')

  act(() => {
    descriptor.set?.call(input, value)

    input.dispatchEvent(new InputEvent('input', { bubbles: true, data: value, inputType: 'insertText' }))
  })
}

const blur = (input: HTMLInputElement): Promise<void> =>
  settle(() => {
    input.focus()

    input.blur()
  })

/** Asserts the label, control and FieldError links that `useLumenField` derives from the library state. */
const expectField = (container: ParentNode, id: string, error: string | undefined): void => {
  const control = requireElement(container, `#${id}`, HTMLInputElement)
  const label = requireElement(container, `label[for="${id}"]`, HTMLLabelElement)
  const message = requireElement(container, `#${id}-error`, HTMLParagraphElement)

  expect(label.id).toBe(`${id}-label`)

  if (error === undefined) {
    expect(control.hasAttribute('aria-invalid')).toBe(false)
    expect(control.hasAttribute('aria-describedby')).toBe(false)
    expect(message.hidden).toBe(true)

    return
  }

  expect(control.getAttribute('aria-invalid')).toBe('true')
  expect(control.getAttribute('aria-describedby')).toBe(`${id}-error`)
  expect(message.hidden).toBe(false)
  expect(message.textContent).toBe(error)
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
})

afterEach(() => {
  act(() => {
    for (const root of mounted.splice(0)) root.unmount()
  })

  document.body.replaceChildren()

  vi.unstubAllGlobals()
})

test('React Hook Form can focus the first invalid input through the forwarded ref', async () => {
  const container = mount(<ReactHookForm onSubmit={vi.fn()} />)
  const form = requireElement(container, 'form', HTMLFormElement)

  await settle(() => {
    form.requestSubmit()
  })

  expect(document.activeElement).toBe(requireElement(container, '#email', HTMLInputElement))
})

const adapters: [string, ComponentType<FormProps>][] = [
  ['React Hook Form', ReactHookForm],
  ['TanStack Form', TanStackForm]
]

test.each(adapters)('%s drives Input and AmountField through validation, submission and reset', async (_, Form) => {
  const onSubmit = vi.fn<(values: Values) => void>()
  const container = mount(<Form onSubmit={onSubmit} />)
  const form = requireElement(container, 'form', HTMLFormElement)
  const email = requireElement(container, '#email', HTMLInputElement)
  const amount = requireElement(container, '#amount', HTMLInputElement)

  expectField(container, 'email', undefined)
  expectField(container, 'amount', undefined)

  await settle(() => {
    form.requestSubmit()
  })

  expect(onSubmit).not.toHaveBeenCalled()
  expectField(container, 'email', 'Enter an email')
  expectField(container, 'amount', 'Enter an amount')

  typeInto(email, 'ada')

  expect(email.value).toBe('ada')
  expectField(container, 'email', 'Enter an email')

  await blur(email)

  expectField(container, 'email', 'Enter a valid email')

  typeInto(email, 'ada@example.com')
  await blur(email)
  typeInto(amount, '1234.50')
  await blur(amount)

  expect(amount.value).toBe('1,234.50')
  expectField(container, 'email', undefined)
  expectField(container, 'amount', undefined)

  await settle(() => {
    form.requestSubmit()
  })

  expect(onSubmit).toHaveBeenCalledOnce()
  // React Hook Form also passes the submit event as a second argument.
  expect(onSubmit.mock.calls[0]?.[0]).toEqual({ amount: '1234.50', email: 'ada@example.com' })

  expect(Object.fromEntries(new FormData(form))).toEqual({ amount: '1234.50', email: 'ada@example.com' })

  typeInto(email, 'invalid')
  await blur(email)
  expectField(container, 'email', 'Enter a valid email')

  await settle(() => {
    requireElement(container, 'button[type="button"]', HTMLButtonElement).click()
  })

  expect(email.value).toBe('')
  expect(amount.value).toBe('')
  expectField(container, 'email', undefined)
  expectField(container, 'amount', undefined)
})
