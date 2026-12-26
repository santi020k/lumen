// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test as it, type Mock, vi } from 'vitest'

import {
  createLumenDialogFormController,
  isLumenDialogDismissLocked,
  type LumenDialogFormController,
  type LumenDialogFormSubmitDetail,
  lumenDialogDismissLockAttribute,
  lumenDialogFormFailureMessage,
  lumenDialogFormSubmitEventName,
  readLumenDialogFormSubmitDetail,
  readLumenFormValidationErrors,
  resolveLumenFormErrorFocusTarget,
  setLumenDialogDismissLock
} from './dialog-form.js'
import type { LumenFormErrorInput } from './forms.js'

const markup = `
<button type="button" id="opener">Rename</button>
<dialog id="rename" data-ui-dialog open>
  <form class="ui-form ui-dialog-form" data-ui-dialog-form data-status="idle" method="dialog" novalidate>
    <section data-ui-error-summary hidden tabindex="-1" aria-labelledby="summary-heading">
      <h2 id="summary-heading">Check these fields</h2>
      <ul></ul>
    </section>
    <div class="ui-field" data-ui-field>
      <label for="name">Project name</label>
      <input id="name" name="name" required data-error-required="Enter a project name." value="Docs" aria-describedby="name-error" />
      <p class="ui-field__error" id="name-error" data-ui-field-error hidden></p>
    </div>
    <label for="code">Code</label>
    <input id="code" name="code" />
    <button type="button" class="ui-button" data-ui-dialog-close>Cancel</button>
    <button type="submit" class="ui-button" id="save" name="intent" value="save">Rename</button>
  </form>
</dialog>`

interface Fixture {
  cancel: HTMLButtonElement
  close: Mock<() => void>
  dialog: HTMLDialogElement
  form: HTMLFormElement
  name: HTMLInputElement
  save: HTMLButtonElement
  summary: HTMLElement
}

const query = <Type extends Element>(selector: string, type: abstract new () => Type): Type => {
  const element = document.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector}`)

  return element
}

const fixture = (): Fixture => {
  document.body.innerHTML = markup

  const dialog = query('dialog', HTMLDialogElement)

  const close = vi.fn(() => {
    dialog.open = false

    dialog.dispatchEvent(new Event('close'))
  })

  dialog.close = close

  return {
    cancel: query('[data-ui-dialog-close]', HTMLButtonElement),
    close,
    dialog,
    form: query('form', HTMLFormElement),
    name: query('#name', HTMLInputElement),
    save: query('#save', HTMLButtonElement),
    summary: query('[data-ui-error-summary]', HTMLElement)
  }
}

const flush = async (): Promise<void> => {
  for (let index = 0; index < 6; index++) await Promise.resolve()
}

interface Deferred {
  promise: Promise<LumenFormErrorInput>
  reject: (reason: unknown) => void
  resolve: (value: LumenFormErrorInput) => void
}

const deferred = (): Deferred => {
  let resolve: (value: LumenFormErrorInput) => void = () => undefined
  let reject: (reason: unknown) => void = () => undefined

  const promise = new Promise<LumenFormErrorInput>((_resolve, _reject) => {
    resolve = _resolve

    reject = _reject
  })

  return { promise, reject, resolve }
}

const readDetail = (event: Event): LumenDialogFormSubmitDetail => {
  const detail = readLumenDialogFormSubmitDetail(event)

  if (!detail) throw new Error('Expected a dialog form submit detail')

  return detail
}

const onSubmitRequest = (form: HTMLFormElement, listener: (detail: LumenDialogFormSubmitDetail) => void): void => {
  form.addEventListener(lumenDialogFormSubmitEventName, event => {
    listener(readDetail(event))
  })
}

let controller: LumenDialogFormController | undefined

beforeEach(() => {
  controller = undefined
})

afterEach(() => {
  controller?.destroy()

  document.body.replaceChildren()

  vi.restoreAllMocks()
})

describe('dialog dismissal lock', () => {
  it('sets, reads and clears one attribute on the surface', () => {
    const { dialog } = fixture()

    expect(isLumenDialogDismissLocked(dialog)).toBe(false)

    setLumenDialogDismissLock(dialog, true)

    expect(dialog.hasAttribute(lumenDialogDismissLockAttribute)).toBe(true)
    expect(isLumenDialogDismissLocked(dialog)).toBe(true)

    setLumenDialogDismissLock(dialog, false)

    expect(isLumenDialogDismissLocked(dialog)).toBe(false)
    expect(isLumenDialogDismissLocked(null)).toBe(false)
    expect(() => {
      setLumenDialogDismissLock(undefined, true)
    }).not.toThrow()
  })
})

describe('form error helpers', () => {
  it('reads invalid controls with their data-error messages and one entry per radio group', () => {
    document.body.innerHTML = `
      <form>
        <div data-ui-field data-error-required="Choose a plan.">
          <input type="radio" id="plan-a" name="plan" required />
          <input type="radio" id="plan-b" name="plan" required />
        </div>
        <input id="email" name="email" required data-error-required="Enter an email." />
        <input id="ok" name="ok" value="filled" required />
        <input id="off" name="off" required disabled />
      </form>`

    const form = query('form', HTMLFormElement)

    expect(readLumenFormValidationErrors(form)).toEqual({
      fields: [
        { controlId: 'plan-a', message: 'Choose a plan.', name: 'plan' },
        { controlId: 'email', message: 'Enter an email.', name: 'email' }
      ],
      form: []
    })
    expect(readLumenFormValidationErrors(form, [query('#email', HTMLInputElement), 'not a control'])).toEqual({
      fields: [{ controlId: 'email', message: 'Enter an email.', name: 'email' }],
      form: []
    })
  })

  it('reports a wrapped unnamed control once through its form-associated element', () => {
    // Stands in for a form-associated element that wraps an unnamed native input.
    class ConstraintControlElement extends HTMLElement {
      get validationMessage(): string {
        return this.#inner().validationMessage
      }

      get validity(): ValidityState {
        return this.#inner().validity
      }

      get willValidate(): boolean {
        return this.#inner().willValidate
      }

      #inner(): HTMLInputElement {
        const inner = this.querySelector('input')

        if (!inner) throw new Error('Missing the wrapped input')

        return inner
      }
    }

    customElements.define('dialog-form-constraint-control', ConstraintControlElement)

    document.body.innerHTML = `
      <form>
        <dialog-form-constraint-control id="handle" name="handle" data-error-required="Enter a handle.">
          <input id="wrapped" required />
        </dialog-form-constraint-control>
        <input id="loose" required />
      </form>`

    const form = query('form', HTMLFormElement)
    const host = query('#handle', ConstraintControlElement)
    const wrapped = query('#wrapped', HTMLInputElement)

    wrapped.removeAttribute('id')

    query('#loose', HTMLInputElement).removeAttribute('id')

    const expected = { fields: [{ controlId: 'handle', message: 'Enter a handle.', name: 'handle' }], form: [] }

    // The Form workflow reports the wrapped native input; the loose unnamed input reports nothing.
    expect(readLumenFormValidationErrors(form, [wrapped])).toEqual(expected)
    expect(readLumenFormValidationErrors(form, [host, wrapped])).toEqual(expected)
    expect(readLumenFormValidationErrors(form)).toEqual(expected)

    // Elements give the input they render an ID for its label; it is still the same control.
    wrapped.id = 'handle-control'

    expect(readLumenFormValidationErrors(form, [wrapped])).toEqual(expected)
    expect(readLumenFormValidationErrors(form)).toEqual(expected)
  })

  it('focuses the first reachable error control, then a visible summary', () => {
    const { form, name, summary } = fixture()

    const outside = document.createElement('input')

    outside.id = 'outside'

    document.body.append(outside)

    expect(
      resolveLumenFormErrorFocusTarget(form, {
        fields: [
          { controlId: 'missing', message: 'Missing.', name: 'missing' },
          { controlId: 'outside', message: 'Elsewhere.', name: 'outside' },
          { controlId: 'name', message: 'Taken.', name: 'name' }
        ],
        form: []
      })
    ).toBe(name)

    expect(resolveLumenFormErrorFocusTarget(form, { fields: [], form: ['Failed.'] })).toBeNull()

    summary.hidden = false

    expect(resolveLumenFormErrorFocusTarget(form, { fields: [], form: ['Failed.'] })).toBe(summary)

    name.disabled = true

    expect(
      resolveLumenFormErrorFocusTarget(form, {
        fields: [{ controlId: 'name', message: 'Taken.', name: 'name' }],
        form: []
      })
    ).toBe(summary)
  })
})

describe('createLumenDialogFormController', () => {
  it('lets the form submit natively when no listener waits', () => {
    const { form } = fixture()
    const seen = vi.fn()

    controller = createLumenDialogFormController(form)

    onSubmitRequest(form, detail => {
      seen(detail.values.get('name'))
    })

    const event = new SubmitEvent('submit', { bubbles: true, cancelable: true })

    form.dispatchEvent(event)

    expect(seen).toHaveBeenCalledWith('Docs')
    expect(event.defaultPrevented).toBe(false)
    expect(controller.pending).toBe(false)
  })

  it('cancels native submission when a listener prevents the request without waiting', () => {
    const { form } = fixture()

    controller = createLumenDialogFormController(form)

    form.addEventListener(lumenDialogFormSubmitEventName, event => {
      event.preventDefault()
    })

    const event = new SubmitEvent('submit', { bubbles: true, cancelable: true })

    form.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(true)
    expect(form.dataset.status).toBe('idle')
  })

  it('locks the dialog and shows pending actions until waitUntil resolves, then closes', async () => {
    const { cancel, close, dialog, form, save } = fixture()
    const request = deferred()
    let values: FormData | undefined

    controller = createLumenDialogFormController(form)

    onSubmitRequest(form, detail => {
      values = detail.values

      detail.waitUntil(request.promise)
    })

    const event = new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: save })

    form.dispatchEvent(event)

    await flush()

    expect(event.defaultPrevented).toBe(true)
    expect(values?.get('name')).toBe('Docs')
    expect(values?.get('intent')).toBe('save')
    expect(controller.pending).toBe(true)
    expect(isLumenDialogDismissLocked(dialog)).toBe(true)
    expect(form.dataset.status).toBe('submitting')
    expect(form.getAttribute('aria-busy')).toBe('true')
    expect(save.getAttribute('aria-busy')).toBe('true')
    expect(save.classList.contains('ui-button--loading')).toBe(true)
    expect(cancel.disabled).toBe(true)

    // A second submit while pending is refused.
    const repeat = new SubmitEvent('submit', { bubbles: true, cancelable: true })

    form.dispatchEvent(repeat)

    expect(repeat.defaultPrevented).toBe(true)

    request.resolve(undefined)

    await flush()

    expect(controller.pending).toBe(false)
    expect(isLumenDialogDismissLocked(dialog)).toBe(false)
    expect(save.hasAttribute('aria-busy')).toBe(false)
    expect(cancel.disabled).toBe(false)
    expect(form.dataset.status).toBe('idle')
    expect(close).toHaveBeenCalledTimes(1)
    expect(dialog.open).toBe(false)
  })

  it('keeps the dialog open, fills the summary and focuses the field for returned errors', async () => {
    const { close, dialog, form, name, summary } = fixture()

    controller = createLumenDialogFormController(form)

    onSubmitRequest(form, detail => {
      detail.waitUntil(
        Promise.resolve([
          { controlId: 'name', message: 'That name is taken.', name: 'name' },
          { message: 'x', name: '' }
        ])
      )
    })

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    await flush()

    expect(dialog.open).toBe(true)
    expect(close).not.toHaveBeenCalled()
    expect(form.dataset.status).toBe('error')
    expect(summary.hidden).toBe(false)
    expect(summary.querySelector('a')?.getAttribute('href')).toBe('#name')
    expect(summary.querySelector('a')?.textContent).toBe('That name is taken.')
    expect(summary.querySelectorAll('li')).toHaveLength(1)
    expect(document.activeElement).toBe(name)
    expect(name.value).toBe('Docs')
  })

  it('focuses the summary for form-level errors and merges several waitUntil results', async () => {
    const { form, summary } = fixture()

    controller = createLumenDialogFormController(form)

    onSubmitRequest(form, detail => {
      detail.waitUntil(Promise.resolve({ form: ['Your session expired.'] }))

      detail.waitUntil(Promise.resolve({ code: 'Use letters only.' }))
    })

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    await flush()

    expect([...summary.querySelectorAll('li')].map(item => item.textContent)).toEqual([
      'Your session expired.',
      'Use letters only.'
    ])
    expect(document.activeElement).toBe(summary)
  })

  it('keeps dismissal locked after a rejection until the last request settles', async () => {
    const { cancel, close, dialog, form, summary } = fixture()
    const request = deferred()

    controller = createLumenDialogFormController(form)

    onSubmitRequest(form, detail => {
      detail.waitUntil(Promise.reject(new Error('offline')))
      detail.waitUntil(request.promise)
    })

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))
    await flush()

    expect(controller.pending).toBe(true)
    expect(isLumenDialogDismissLocked(dialog)).toBe(true)
    expect(cancel.disabled).toBe(true)

    request.resolve({ code: 'Use letters only.' })
    await flush()

    expect(controller.pending).toBe(false)
    expect(isLumenDialogDismissLocked(dialog)).toBe(false)
    expect(cancel.disabled).toBe(false)
    expect(close).not.toHaveBeenCalled()
    expect([...summary.querySelectorAll('li')].map(item => item.textContent)).toEqual([
      lumenDialogFormFailureMessage,
      'Use letters only.'
    ])
  })

  it('shows the failure message and keeps values when the request rejects', async () => {
    const { dialog, form, name, summary } = fixture()

    form.dataset.failureMessage = 'We could not rename the project.'

    controller = createLumenDialogFormController(form)

    onSubmitRequest(form, detail => {
      detail.waitUntil(Promise.reject(new Error('offline')))
    })

    name.value = 'Lumen'

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    await flush()

    expect(dialog.open).toBe(true)
    expect(isLumenDialogDismissLocked(dialog)).toBe(false)
    expect(summary.textContent).toContain('We could not rename the project.')
    expect(document.activeElement).toBe(summary)
    expect(name.value).toBe('Lumen')
  })

  it('prefers the failure message option over the default', async () => {
    const { form, summary } = fixture()

    controller = createLumenDialogFormController(form, { failureMessage: () => '  ' })

    onSubmitRequest(form, detail => {
      detail.waitUntil(Promise.reject(new Error('offline')))
    })

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    await flush()

    expect(summary.textContent).toContain(lumenDialogFormFailureMessage)
  })

  it('validates a form that skips native validation and fills the summary with client errors', () => {
    const { form, name, summary } = fixture()
    const seen = vi.fn()

    controller = createLumenDialogFormController(form)

    form.addEventListener(lumenDialogFormSubmitEventName, seen)

    name.value = ''

    const event = new SubmitEvent('submit', { bubbles: true, cancelable: true })

    form.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(true)
    expect(seen).not.toHaveBeenCalled()
    expect(form.dataset.status).toBe('error')
    expect(summary.querySelector('a')?.textContent).toBe('Enter a project name.')
    expect(document.activeElement).toBe(name)
  })

  it('fills the summary from the Form workflow invalid event during a submit only', () => {
    const { form, name, summary } = fixture()

    controller = createLumenDialogFormController(form)

    name.value = ''

    // Stands in for the Form workflow, which validates in its own submit listener.
    form.addEventListener('submit', event => {
      event.preventDefault()

      form.dispatchEvent(new CustomEvent('ui:invalid', { bubbles: true, detail: { controls: [name], form } }))
    })

    form.dispatchEvent(new CustomEvent('ui:invalid', { bubbles: true, detail: { controls: [name], form } }))

    expect(summary.hidden).toBe(true)

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    expect(summary.hidden).toBe(false)
    expect(summary.textContent).toContain('Enter a project name.')
  })

  it('clears returned errors when a new attempt starts and when the dialog closes', async () => {
    const { close, form, summary } = fixture()
    let result: LumenFormErrorInput = { name: 'That name is taken.' }

    controller = createLumenDialogFormController(form)

    onSubmitRequest(form, detail => {
      detail.waitUntil(Promise.resolve(result))
    })

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    await flush()

    expect(summary.hidden).toBe(false)

    result = { form: ['Try later.'] }

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    expect(summary.hidden).toBe(true)

    await flush()

    expect(summary.textContent).toContain('Try later.')

    close()

    expect(summary.hidden).toBe(true)
    expect(form.dataset.status).toBe('idle')
  })

  it('marks the controls of returned field errors until the next attempt starts', async () => {
    const { form, name } = fixture()
    const field = query('[data-ui-field]', HTMLElement)
    const fieldError = query('#name-error', HTMLElement)
    let result: LumenFormErrorInput = { name: 'That name is taken.' }

    controller = createLumenDialogFormController(form)

    onSubmitRequest(form, detail => {
      detail.waitUntil(Promise.resolve(result))
    })

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    await flush()

    expect(name.getAttribute('aria-invalid')).toBe('true')
    expect(field.dataset.invalid).toBe('true')
    expect(fieldError.hidden).toBe(false)
    expect(fieldError.textContent).toBe('That name is taken.')

    result = { form: ['Try later.'] }

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    expect(name.hasAttribute('aria-invalid')).toBe(false)
    expect(field.dataset.invalid).toBe('false')
    expect(fieldError.hidden).toBe(true)
    expect(fieldError.textContent).toBe('')

    await flush()

    expect(name.hasAttribute('aria-invalid')).toBe(false)
  })

  it('clears returned field marks when the dialog closes, unless the Form workflow already did', async () => {
    const { close, form, name } = fixture()
    const fieldError = query('#name-error', HTMLElement)

    controller = createLumenDialogFormController(form)

    onSubmitRequest(form, detail => {
      detail.waitUntil(Promise.resolve([{ controlId: 'name', message: 'That name is taken.', name: 'name' }]))
    })

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    await flush()

    expect(name.getAttribute('aria-invalid')).toBe('true')

    close()

    expect(name.hasAttribute('aria-invalid')).toBe(false)
    expect(fieldError.hidden).toBe(true)

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    await flush()

    // Stands in for the Form workflow, which clears its own marks once the field validates again.
    name.removeAttribute('aria-invalid')

    delete name.dataset.uiValidationInvalid

    name.setAttribute('aria-invalid', 'false')

    close()

    expect(name.getAttribute('aria-invalid')).toBe('false')
  })

  it('marks client errors in a form that skips native validation', () => {
    const { form, name } = fixture()

    controller = createLumenDialogFormController(form)

    name.value = ''

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    expect(name.getAttribute('aria-invalid')).toBe('true')
    expect(query('#name-error', HTMLElement).textContent).toBe('Enter a project name.')
  })

  it('rejects waitUntil after the event dispatch', () => {
    const { form } = fixture()
    let late: LumenDialogFormSubmitDetail | undefined

    controller = createLumenDialogFormController(form)

    onSubmitRequest(form, detail => {
      late = detail
    })

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    expect(() => late?.waitUntil(Promise.resolve(undefined))).toThrow(lumenDialogFormSubmitEventName)
  })

  it('releases the lock and stops listening when destroyed mid-request', async () => {
    const { close, dialog, form, save } = fixture()
    const request = deferred()
    const seen = vi.fn()

    controller = createLumenDialogFormController(form)

    onSubmitRequest(form, detail => {
      seen()

      detail.waitUntil(request.promise)
    })

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    controller.destroy()

    expect(isLumenDialogDismissLocked(dialog)).toBe(false)
    expect(save.hasAttribute('aria-busy')).toBe(false)

    request.resolve(undefined)

    await flush()

    expect(close).not.toHaveBeenCalled()

    form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))

    expect(seen).toHaveBeenCalledTimes(1)
  })
})
