// @vitest-environment jsdom

import { act, type ReactElement, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Select } from './components.js'
import { FieldError } from './field-error.js'
import { Input } from './input.js'
import { Label } from './label.js'
import { type LumenFieldControlProps, type LumenFieldOptions, useLumenField, useLumenTextField } from './use-field.js'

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

const typeInto = (input: HTMLInputElement, value: string): void => {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')

  if (!descriptor?.set) throw new Error('Expected native input value setter')

  act(() => {
    descriptor.set?.call(input, value)

    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

type TextFieldProps = Omit<LumenFieldOptions<string>, 'onValueChange' | 'value'> & {
  initial?: string
  onValue?: (value: string) => void
}

const TextField = ({ initial = '', onValue, ...options }: TextFieldProps) => {
  const [value, setValue] = useState(initial)

  const field = useLumenTextField({
    ...options,
    onValueChange: next => {
      setValue(next)

      onValue?.(next)
    },
    value
  })

  return (
    <div>
      <Label {...field.labelProps}>Email</Label>
      <Input {...field.inputProps} />
      <FieldError {...field.errorProps} />
    </div>
  )
}

/** A value-based control with a non-string value, as a stepper or rating would have. */
const Counter = ({ onValueChange, value, ...props }: LumenFieldControlProps<number>) => (
  <button
    {...props}
    onClick={() => {
      onValueChange(value + 1)
    }}
    type="button"
  >
    {value}
  </button>
)

const CounterField = ({ onBlur }: { onBlur: () => void }) => {
  const [value, setValue] = useState(1)
  const field = useLumenField({ invalid: value > 2, name: 'quantity', onBlur, onValueChange: setValue, value })

  return <Counter {...field.controlProps} />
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

test('wires the label, control and hidden error with generated ids', () => {
  const container = mount(<TextField name="email" />)
  const input = requireElement(container, 'input', HTMLInputElement)
  const label = requireElement(container, 'label', HTMLLabelElement)
  const error = requireElement(container, '[data-ui-field-error]', HTMLParagraphElement)

  expect(input.id).not.toBe('')
  expect(input.name).toBe('email')
  expect(label.htmlFor).toBe(input.id)
  expect(label.id).toBe(`${input.id}-label`)
  expect(error.id).toBe(`${input.id}-error`)
  expect(error.hidden).toBe(true)
  expect(input.hasAttribute('aria-invalid')).toBe(false)
  expect(input.hasAttribute('aria-describedby')).toBe(false)
})

test('reports typed text and calls onBlur without the event', () => {
  const values: string[] = []
  const onBlur = vi.fn()
  const container = mount(<TextField id="email" name="email" onBlur={onBlur} onValue={value => values.push(value)} />)
  const input = requireElement(container, 'input', HTMLInputElement)

  typeInto(input, 'ada@example.com')

  expect(values).toEqual(['ada@example.com'])
  expect(input.value).toBe('ada@example.com')

  act(() => {
    input.focus()

    input.blur()
  })

  expect(onBlur).toHaveBeenCalledExactlyOnceWith()
})

test('shows the error and links it after other descriptions', () => {
  const container = mount(<TextField describedBy="email-hint" error="Enter an email" id="email" name="email" />)
  const input = requireElement(container, 'input', HTMLInputElement)
  const error = requireElement(container, '#email-error', HTMLParagraphElement)

  expect(input.getAttribute('aria-invalid')).toBe('true')
  expect(input.getAttribute('aria-describedby')).toBe('email-hint email-error')
  expect(error.hidden).toBe(false)
  expect(error.textContent).toBe('Enter an email')
})

test('treats an empty message as no error and honors invalid without one', () => {
  const empty = mount(<TextField error="" id="empty" name="empty" />)
  const emptyInput = requireElement(empty, 'input', HTMLInputElement)

  expect(emptyInput.hasAttribute('aria-invalid')).toBe(false)
  expect(requireElement(empty, '#empty-error', HTMLParagraphElement).hidden).toBe(true)

  const flagged = mount(<TextField describedBy="flagged-hint" id="flagged" invalid name="flagged" />)
  const flaggedInput = requireElement(flagged, 'input', HTMLInputElement)

  expect(flaggedInput.getAttribute('aria-invalid')).toBe('true')
  expect(flaggedInput.getAttribute('aria-describedby')).toBe('flagged-hint')
})

test('passes typed values through to value-based controls', () => {
  const onBlur = vi.fn()
  const container = mount(<CounterField onBlur={onBlur} />)
  const button = requireElement(container, 'button', HTMLButtonElement)

  expect(button.getAttribute('name')).toBe('quantity')
  expect(button.hasAttribute('aria-invalid')).toBe(false)

  act(() => {
    button.click()
  })

  act(() => {
    button.click()
  })

  expect(button.textContent).toBe('3')
  expect(button.getAttribute('aria-invalid')).toBe('true')

  act(() => {
    button.focus()

    button.blur()
  })

  expect(onBlur).toHaveBeenCalledOnce()
})

const SelectField = ({ name, options, value }: { name: string; options: string[]; value: string }) => {
  const field = useLumenField({ id: name, name, onValueChange: () => undefined, value })

  return <Select {...field.controlProps} options={options} />
}

interface ProbeProps {
  rhf: LumenFieldOptions<string>
  tanstack: LumenFieldOptions<string>
}

/** Renders one text field per form library so both mappings run in the same tree. */
const Probe = ({ rhf, tanstack }: ProbeProps) => {
  const rhfField = useLumenTextField(rhf)
  const tanstackField = useLumenTextField(tanstack)

  return (
    <>
      <Input data-form="rhf" {...rhfField.inputProps} />
      <Input data-form="tanstack" {...tanstackField.inputProps} />
    </>
  )
}

test('spreads onto Select', () => {
  const markup = renderToStaticMarkup(<SelectField name="plan" options={['free', 'pro']} value="pro" />)

  expect(markup).toContain('id="plan"')
  expect(markup).toContain('name="plan"')
})

test('maps a React Hook Form controller and a TanStack Form field without adapters', () => {
  const rhfField = { name: 'email', onBlur: vi.fn(), onChange: vi.fn(), value: 'a@b.co' }
  const rhfState = { error: { message: 'Taken' }, invalid: true }
  const tanstackField = {
    handleBlur: vi.fn(),
    handleChange: vi.fn(),
    name: 'email',
    state: { meta: { errors: ['Required'] }, value: '' }
  }

  const container = mount(
    <Probe
      rhf={{
        error: rhfState.error.message,
        invalid: rhfState.invalid,
        name: rhfField.name,
        onBlur: rhfField.onBlur,
        onValueChange: rhfField.onChange,
        value: rhfField.value
      }}
      tanstack={{
        error: tanstackField.state.meta.errors[0],
        name: tanstackField.name,
        onBlur: tanstackField.handleBlur,
        onValueChange: tanstackField.handleChange,
        value: tanstackField.state.value
      }}
    />
  )

  typeInto(requireElement(container, '[data-form="rhf"]', HTMLInputElement), 'c@d.co')
  typeInto(requireElement(container, '[data-form="tanstack"]', HTMLInputElement), 'x')

  expect(rhfField.onChange).toHaveBeenCalledWith('c@d.co')
  expect(tanstackField.handleChange).toHaveBeenCalledWith('x')
  expect(requireElement(container, '[data-form="tanstack"]', HTMLInputElement).getAttribute('aria-invalid')).toBe(
    'true'
  )
})
