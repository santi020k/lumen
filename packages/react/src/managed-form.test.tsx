// @vitest-environment jsdom
import { type LumenFormErrorInput, resolveLumenValidationMessages } from '@santi020k/lumen-core'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { Button, ErrorSummary, Field, FieldError, Form, type FormProps, Input, Rating } from './index.js'

let container: HTMLDivElement
let root: Root

const nextTask = async (): Promise<void> => {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0))
  })
}

const render = async (content: ReactNode): Promise<void> => {
  act(() => {
    root.render(content)
  })

  await nextTask()
}

const query = <Type extends Element>(selector: string, type: abstract new () => Type): Type => {
  const element = container.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector}`)

  return element
}

const input = (name: string): HTMLInputElement => query(`[name="${name}"]`, HTMLInputElement)
const summary = (): HTMLElement => query('[data-ui-error-summary]', HTMLElement)
const entries = (): (string | null)[] => [...summary().querySelectorAll('li')].map(item => item.textContent)

const errorOf = (name: string): string =>
  input(name).closest('[data-ui-field]')?.querySelector('[data-ui-field-error]')?.textContent ?? ''

const submit = async (): Promise<Event> => {
  const event = new Event('submit', { bubbles: true, cancelable: true })

  act(() => {
    query('form', HTMLFormElement).dispatchEvent(event)
  })

  await nextTask()

  return event
}

const edit = async (name: string, value: string): Promise<void> => {
  const control = input(name)

  act(() => {
    // The prototype setter, so React sees the change.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(control, value)

    control.dispatchEvent(new Event('input', { bubbles: true }))
  })

  await nextTask()
}

const blur = async (name: string): Promise<void> => {
  act(() => {
    input(name).dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
  })

  await nextTask()
}

const Invite = (props: Partial<FormProps>) => (
  <Form submit={() => Promise.resolve(undefined)} {...props}>
    <ErrorSummary />
    <Field hint="Shown to your team" label="Name" name="name" required>
      <Input data-error-required="Enter a name." />
    </Field>
    <Field label="Email" name="email">
      {control => <Input {...control} type="email" />}
    </Field>
    <Button type="submit">Invite</Button>
  </Form>
)

beforeEach(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)

  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() })

  container = document.createElement('div')

  document.body.append(container)

  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })

  container.remove()

  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')

  vi.restoreAllMocks()
})

describe('Field with a label', () => {
  it('wires an element child and a function child', async () => {
    await render(<Invite />)

    const name = input('name')
    const label = container.querySelector(`label[for="${name.id}"]`)

    expect(name.required).toBe(true)
    expect(label?.textContent).toBe('Name*')
    expect(
      name
        .getAttribute('aria-describedby')
        ?.split(' ')
        .map(id => document.getElementById(id)?.textContent)
    ).toEqual(['Shown to your team', ''])

    expect(container.querySelector(`label[for="${input('email').id}"]`)?.textContent).toBe('Email')
  })

  it('renders on the server without a Form', () => {
    const html = renderToString(
      <Field controlId="email" error="That email is taken." label="Email">
        <input name="email" />
      </Field>
    )

    expect(html).toContain('for="email"')
    expect(html).toContain('aria-invalid="true"')
    expect(html).toContain('That email is taken.')
  })
})

describe('Form with submit', () => {
  it('validates on blur, then on every edit while the error shows', async () => {
    await render(<Invite />)

    await blur('name')

    expect(errorOf('name')).toBe('Enter a name.')
    expect(input('name').getAttribute('aria-invalid')).toBe('true')
    // One field that lost focus isn't a failed attempt.
    expect(summary().hidden).toBe(true)

    await edit('name', 'Ada')

    expect(errorOf('name')).toBe('')
    expect(input('name').hasAttribute('aria-invalid')).toBe(false)
  })

  it('fills and focuses the ErrorSummary after an invalid submit', async () => {
    const request = vi.fn(() => Promise.resolve(undefined))

    await render(<Invite submit={request} />)

    expect((await submit()).defaultPrevented).toBe(true)
    expect(request).not.toHaveBeenCalled()
    expect(entries()).toEqual(['Enter a name.'])
    expect(summary().querySelector('a')?.getAttribute('href')).toBe(`#${input('name').id}`)
    expect(document.activeElement).toBe(summary())
    expect(query('form', HTMLFormElement).dataset.status).toBe('error')

    await edit('name', 'Ada')

    expect(summary().hidden).toBe(true)
  })

  it('keeps its look, label position and field spans while it runs the submission', async () => {
    await render(
      <Form fieldVariant="filled" labelPlacement="inside" submit={() => Promise.resolve(undefined)}>
        <Field label="Expiry" name="expiry" span="half">
          <Input />
        </Field>
      </Form>
    )

    const { dataset } = query('form', HTMLFormElement)

    expect(dataset.uiFieldVariant).toBe('filled')
    expect(dataset.uiLabelPlacement).toBe('inside')
    expect(query('.ui-field', HTMLElement).dataset.uiFieldSpan).toBe('half')
    expect(query('.ui-field > .ui-label + input', HTMLInputElement).name).toBe('expiry')
  })

  it('passes the values, stays pending once and reports success', async () => {
    let finish: (value: LumenFormErrorInput) => void = () => undefined

    const request = vi.fn(
      (_values: FormData) =>
        new Promise<LumenFormErrorInput>(resolve => {
          finish = resolve
        })
    )
    const onSuccess = vi.fn()

    await render(<Invite submit={request} onSuccess={onSuccess} />)

    await edit('name', 'Ada')
    await submit()
    await submit()

    const form = query('form', HTMLFormElement)

    expect(request).toHaveBeenCalledOnce()
    expect(request.mock.calls[0]?.[0].get('name')).toBe('Ada')
    expect(form.dataset.status).toBe('submitting')
    expect(form.getAttribute('aria-busy')).toBe('true')

    finish(undefined)

    await nextTask()

    expect(form.dataset.status).toBe('success')
    expect(onSuccess).toHaveBeenCalledExactlyOnceWith(form)
  })

  it('keeps a returned error until its value changes', async () => {
    await render(<Invite submit={() => Promise.resolve({ email: 'That email is taken.', form: 'Not invited.' })} />)

    await edit('name', 'Ada')
    await submit()

    expect(entries()).toEqual(['Not invited.', 'That email is taken.'])
    expect(errorOf('email')).toBe('That email is taken.')

    await blur('email')

    expect(errorOf('email')).toBe('That email is taken.')

    await edit('email', 'ada@example.com')

    expect(errorOf('email')).toBe('')
    expect(entries()).toEqual(['Not invited.'])
  })

  it('shows the failure message when the request rejects', async () => {
    await render(
      <Invite failureMessage="The invite was not sent." submit={() => Promise.reject(new Error('offline'))} />
    )

    await edit('name', 'Ada')
    await submit()

    expect(entries()).toEqual(['The invite was not sent.'])
    expect(input('name').value).toBe('Ada')
  })

  it('marks fields that render their own label and error', async () => {
    await render(
      <Form submit={() => Promise.resolve({ code: 'That code expired.' })}>
        <Field>
          <Input aria-label="Code" name="code" />
          <FieldError />
        </Field>
      </Form>
    )

    await submit()

    expect(errorOf('code')).toBe('That code expired.')
    expect(input('code').getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(input('code'))

    await edit('code', '42')

    expect(errorOf('code')).toBe('')
    expect(input('code').hasAttribute('aria-invalid')).toBe(false)
  })
})

describe('Form with errors', () => {
  it('shows errors the page received and leaves a cleared one cleared', async () => {
    await render(<Invite errors={{ email: 'That email is taken.' }} submit={undefined} />)

    expect(errorOf('email')).toBe('That email is taken.')
    expect(entries()).toEqual(['That email is taken.'])

    await edit('email', 'ada@example.com')

    expect(errorOf('email')).toBe('')

    await render(<Invite errors={{ email: 'That email is taken.' }} submit={undefined} />)

    // The same content in a new object is only a new render, not a new answer.
    expect(errorOf('email')).toBe('')

    await render(<Invite errors={{ email: 'That address bounced.' }} submit={undefined} />)

    expect(errorOf('email')).toBe('That address bounced.')
  })
})

const orderMessage = 'Choose an end after the start.'
const totalMessage = 'Start and end can’t add up to more than 100.'

const Range = (props: Partial<FormProps>) => (
  <Form
    validate={values => {
      const start = Number(values.get('start'))
      const end = Number(values.get('end'))

      return { end: end < start ? [orderMessage] : [], form: start + end > 100 ? [totalMessage] : [] }
    }}
    {...props}
  >
    <ErrorSummary />
    <Field label="Start" name="start" required>
      <Input defaultValue="5" />
    </Field>
    <Field label="End" name="end">
      <Input defaultValue="3" />
    </Field>
    <Button type="submit">Save</Button>
  </Form>
)

describe('Form with validate', () => {
  it('clears an error when another field fixes it', async () => {
    const request = vi.fn(() => Promise.resolve(undefined))

    await render(<Range submit={request} />)

    expect((await submit()).defaultPrevented).toBe(true)
    expect(errorOf('end')).toBe(orderMessage)
    expect(entries()).toEqual([orderMessage])
    expect(request).not.toHaveBeenCalled()

    await edit('start', '2')

    expect(errorOf('end')).toBe('')
    expect(summary().hidden).toBe(true)

    await submit()

    expect(request).toHaveBeenCalledOnce()
  })

  it('shows a form message until the values settle it', async () => {
    await render(<Range />)

    await edit('end', '99')

    expect((await submit()).defaultPrevented).toBe(true)
    expect(entries()).toEqual([totalMessage])

    await edit('end', '6')

    expect(summary().hidden).toBe(true)
  })

  it('settles its messages and success when a Rating changes', async () => {
    const rateMessage = 'Rate the visit.'

    await render(
      <Form
        submit={() => Promise.resolve(undefined)}
        validate={values => ({ form: values.get('score') ? [] : [rateMessage] })}
      >
        <ErrorSummary />
        <Rating aria-label="Visit" name="score" />
        <Button type="submit">Send</Button>
      </Form>
    )

    const form = query('form', HTMLFormElement)
    const star = (index: number): HTMLButtonElement =>
      query(`[role="radio"]:nth-child(${index + 1})`, HTMLButtonElement)

    expect((await submit()).defaultPrevented).toBe(true)
    expect(entries()).toEqual([rateMessage])

    act(() => {
      star(2).click()
    })
    await nextTask()

    expect(summary().hidden).toBe(true)

    await submit()

    expect(form.dataset.status).toBe('success')

    act(() => {
      star(3).click()
    })
    await nextTask()

    expect(form.dataset.status).not.toBe('success')
  })

  it('waits until a field is left before it shows the error', async () => {
    await render(<Range />)

    await edit('end', '1')

    expect(errorOf('end')).toBe('')

    await blur('end')

    expect(errorOf('end')).toBe(orderMessage)
  })
})

describe('Form with messages', () => {
  it('writes native constraints in the language it was given', async () => {
    await render(
      <Form messages={resolveLumenValidationMessages('es')}>
        <ErrorSummary />
        <Field label="Nombre" name="name" required>
          <Input />
        </Field>
      </Form>
    )

    await submit()

    expect(errorOf('name')).toBe('Este campo es obligatorio.')
    expect(entries()).toEqual(['Nombre: Este campo es obligatorio.'])
  })
})

describe('Form without submit or errors', () => {
  it('stays a plain form', () => {
    const html = renderToString(<Form>Fields</Form>)

    expect(html).toBe('<form class="ui-form" data-status="idle">Fields</form>')
  })
})
