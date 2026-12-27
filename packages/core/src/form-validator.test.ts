// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { createLumenDialogFormController, lumenDialogFormSubmitEventName } from './dialog-form.js'
import {
  enhanceLumenForm,
  type LumenFormValidator,
  lumenFormFailureMessage,
  lumenFormSubmitEventName,
  runLumenFormValidator,
  setLumenFormValidator
} from './form-controller.js'
import { createLumenSchemaValidator } from './forms.js'

const markup = `
<form data-ui-form data-status="idle" data-error-required="This field is required.">
  <section data-ui-error-summary hidden tabindex="-1"><h2>There is a problem</h2><ul></ul></section>
  <div data-ui-field>
    <label for="title">Title</label>
    <input id="title" name="title" required />
    <p data-ui-field-error hidden></p>
  </div>
  <div data-ui-field>
    <label for="start">Start</label>
    <input id="start" name="start" value="5" />
    <p data-ui-field-error hidden></p>
  </div>
  <div data-ui-field>
    <label for="end">End</label>
    <input id="end" name="end" value="3" />
    <p data-ui-field-error hidden></p>
  </div>
  <button name="intent" value="save">Save</button>
  <button formnovalidate name="intent" value="draft">Save draft</button>
</form>`

const orderMessage = 'Choose an end after the start.'
const totalMessage = 'Start and end can’t add up to more than 100.'

const checkOrder: LumenFormValidator = values => {
  const start = Number(values.get('start'))
  const end = Number(values.get('end'))

  return {
    end: end < start ? orderMessage : null,
    form: start + end > 100 ? totalMessage : null
  }
}

const query = <Type extends Element>(selector: string, type: abstract new () => Type): Type => {
  const element = document.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector}`)

  return element
}

const input = (id: string): HTMLInputElement => query(`#${id}`, HTMLInputElement)

const errorOf = (id: string): string =>
  input(id).closest('[data-ui-field]')?.querySelector('[data-ui-field-error]')?.textContent ?? ''

const entries = (): (string | null)[] =>
  [...document.querySelectorAll('[data-ui-error-summary]:not([hidden]) li')].map(item => item.textContent)

const nextTask = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 0))

const edit = async (id: string, value: string): Promise<void> => {
  input(id).value = value

  input(id).dispatchEvent(new Event('input', { bubbles: true }))

  await nextTask()
}

const blur = (id: string): void => {
  input(id).dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
}

const submit = (form: HTMLFormElement, submitter: HTMLElement | null = null): SubmitEvent => {
  const event = new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter })

  form.dispatchEvent(event)

  return event
}

const fixture = (validator: LumenFormValidator = checkOrder): HTMLFormElement => {
  document.body.innerHTML = markup

  const form = query('form', HTMLFormElement)

  enhanceLumenForm(form)

  setLumenFormValidator(form, validator)

  return form
}

let report = vi.fn()

beforeEach(() => {
  report = vi.fn()

  vi.stubGlobal('reportError', report)

  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() })
})

afterEach(() => {
  document.body.replaceChildren()

  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')

  vi.unstubAllGlobals()
})

describe('a form with a validator', () => {
  it('lists its errors with the native ones after a failed submit', () => {
    const form = fixture()

    expect(submit(form).defaultPrevented).toBe(true)

    // A message any field could have is named; one written for its field isn't.
    expect(entries()).toEqual(['Title: This field is required.', orderMessage])
    expect(errorOf('title')).toBe('This field is required.')
    expect(errorOf('end')).toBe(orderMessage)
    expect(input('end').getAttribute('aria-invalid')).toBe('true')
  })

  it('clears an error when another field fixes it', async () => {
    const form = fixture()

    submit(form)

    await edit('start', '2')

    expect(errorOf('end')).toBe('')
    expect(input('end').hasAttribute('aria-invalid')).toBe(false)
    expect(entries()).toEqual(['Title: This field is required.'])
  })

  it('waits until a field is left before it shows the error', async () => {
    fixture()

    await edit('end', '1')

    expect(errorOf('end')).toBe('')

    blur('start')

    expect(errorOf('end')).toBe('')

    blur('end')

    expect(errorOf('end')).toBe(orderMessage)
  })

  it('shows a form message in the summary and takes it down once it is settled', async () => {
    const form = fixture()

    input('title').value = 'Trip'
    input('end').value = '99'

    expect(submit(form).defaultPrevented).toBe(true)
    expect(entries()).toEqual([totalMessage])
    expect(form.dataset.status).toBe('error')

    await edit('end', '6')

    expect(entries()).toEqual([])
    expect(submit(form).defaultPrevented).toBe(false)
  })

  it('lets a formnovalidate button submit', () => {
    const form = fixture()

    expect(submit(form, query('[formnovalidate]', HTMLButtonElement)).defaultPrevented).toBe(false)
  })

  it('keeps the message when a listener clears its own custom validity', () => {
    const form = fixture()

    form.addEventListener('ui:validate', () => {
      input('end').setCustomValidity('')
    })

    submit(form)

    expect(errorOf('end')).toBe(orderMessage)
  })

  it('reports a control’s own constraint before the validator', async () => {
    const form = fixture(() => ({ title: 'Invalid input.' }))

    submit(form)

    expect(errorOf('title')).toBe('This field is required.')

    await edit('title', 'Trip')

    expect(errorOf('title')).toBe('Invalid input.')
    expect(entries()).toEqual(['Invalid input.'])
  })

  it('leaves the custom validity an application set', async () => {
    const form = fixture()

    input('end').setCustomValidity('Set by the application.')

    runLumenFormValidator(form)

    expect(input('end').validationMessage).toBe('Set by the application.')

    await edit('start', '2')

    expect(input('end').validationMessage).toBe('Set by the application.')
  })

  it('stops the submit when the validator breaks', () => {
    const failure = new Error('broken')
    const form = fixture(() => {
      throw failure
    })
    const requested = vi.fn()

    form.addEventListener(lumenFormSubmitEventName, requested)

    input('title').value = 'Trip'

    expect(submit(form).defaultPrevented).toBe(true)
    expect(entries()).toEqual([lumenFormFailureMessage])
    expect(report).toHaveBeenCalledExactlyOnceWith(failure)
    expect(requested).not.toHaveBeenCalled()
  })

  it('forgets its messages on reset and when it is removed', async () => {
    const form = fixture()

    submit(form)

    form.reset()

    await nextTask()

    expect(errorOf('end')).toBe('')
    expect(input('end').validity.customError).toBe(false)

    runLumenFormValidator(form)

    expect(input('end').validity.customError).toBe(true)

    setLumenFormValidator(form, null)

    expect(input('end').validity.customError).toBe(false)
  })

  it('reports a field that no control can show as an error of its own', () => {
    const form = fixture(() => ({ plan: 'Choose a plan.' }))

    expect(runLumenFormValidator(form)).toEqual({ fields: [{ message: 'Choose a plan.', name: 'plan' }], form: [] })
  })
})

describe('a DialogForm with a validator', () => {
  it('shows field and form errors and submits once they are fixed', async () => {
    document.body.innerHTML = `<dialog open>${markup.replace('<form', '<form data-ui-dialog-form')}</dialog>`

    const form = query('form', HTMLFormElement)
    const requested = vi.fn()

    enhanceLumenForm(form)
    createLumenDialogFormController(form)
    setLumenFormValidator(form, checkOrder)

    form.addEventListener(lumenDialogFormSubmitEventName, event => {
      event.preventDefault()

      requested()
    })

    input('title').value = 'Trip'
    input('start').value = '99'

    submit(form)

    expect(entries()).toEqual([totalMessage, orderMessage])
    expect(requested).not.toHaveBeenCalled()

    await edit('start', '1')

    expect(entries()).toEqual([])

    submit(form)

    expect(requested).toHaveBeenCalledOnce()
  })
})

describe('createLumenSchemaValidator', () => {
  const schema = {
    '~standard': {
      validate: (value: unknown) =>
        typeof value === 'object' && value !== null && Reflect.get(value, 'email') === 'ada@example.com'
          ? { value }
          : { issues: [{ message: 'Enter Ada’s address.', path: ['email'] }, { message: 'Check the form.' }] }
    }
  }

  it('turns schema issues into form errors', () => {
    const validate = createLumenSchemaValidator(schema)
    const values = new FormData()

    expect(validate(values)).toEqual({
      fields: [{ message: 'Enter Ada’s address.', name: 'email' }],
      form: ['Check the form.']
    })

    values.set('email', 'ada@example.com')

    expect(validate(values)).toEqual({ fields: [], form: [] })
  })

  it('reads the input the application maps', () => {
    const toInput = vi.fn(() => ({ email: 'ada@example.com' }))
    const values = new FormData()

    expect(createLumenSchemaValidator(schema, toInput)(values)).toEqual({ fields: [], form: [] })
    expect(toInput).toHaveBeenCalledExactlyOnceWith(values)
  })

  it('refuses a schema that answers with a promise', () => {
    const later = { '~standard': { validate: () => Promise.resolve({}) } }

    expect(() => createLumenSchemaValidator(later)(new FormData())).toThrow(TypeError)
  })
})
