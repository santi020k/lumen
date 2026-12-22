import {
  type LumenDialogFormSubmitDetail,
  type LumenFormErrorInput,
  lumenDialogFormSubmitEventName,
  readLumenDialogFormSubmitDetail
} from '@santi020k/lumen-core'
import { afterEach, beforeAll, expect, test, vi } from 'vitest'

import { defineLumenDialogParts } from '../entries/dialog.js'
import { defineLumenElements, LumenDialogFormElement, lumenElementDefinitions } from '../index.js'

let listeners = new AbortController()

beforeAll(async () => {
  defineLumenElements()

  // Full registration starts both family imports. Let them finish before jsdom can tear down.
  await Promise.all([customElements.whenDefined('lumen-bar-chart'), customElements.whenDefined('lumen-phone-input')])
})

afterEach(() => {
  listeners.abort()

  listeners = new AbortController()

  document.body.replaceChildren()

  vi.restoreAllMocks()
})

const settle = (): Promise<void> =>
  new Promise(resolve => {
    setTimeout(resolve, 0)
  })

const onSubmitRequest = (handler: (detail: LumenDialogFormSubmitDetail) => void): void => {
  document.addEventListener(
    lumenDialogFormSubmitEventName,
    event => {
      const detail = readLumenDialogFormSubmitDetail(event)

      if (detail) handler(detail)
    },
    { signal: listeners.signal }
  )
}

interface Deferred {
  promise: Promise<LumenFormErrorInput>
  reject: (reason: Error) => void
  resolve: (value: LumenFormErrorInput) => void
}

const deferred = (): Deferred => {
  let resolve: (value: LumenFormErrorInput) => void = () => undefined
  let reject: (reason: Error) => void = () => undefined

  const promise = new Promise<LumenFormErrorInput>((_resolve, _reject) => {
    resolve = _resolve

    reject = _reject
  })

  return { promise, reject, resolve }
}

const element = <Type extends Element>(selector: string, type: abstract new () => Type): Type => {
  const match = document.querySelector(selector)

  if (!(match instanceof type)) throw new Error(`Missing ${selector}`)

  return match
}

const mount = (failureMessage = '') => {
  const failure = failureMessage ? ` failure-message="${failureMessage}"` : ''

  document.body.innerHTML = `<button id="opener" type="button">Rename</button><lumen-dialog aria-labelledby="rename-title"><dialog><lumen-dialog-form${failure}><form><lumen-dialog-header><lumen-dialog-title><h2 id="rename-title">Rename project</h2></lumen-dialog-title></lumen-dialog-header><lumen-dialog-body><section aria-labelledby="rename-errors-heading" class="ui-error-summary" data-ui-error-summary hidden id="rename-errors" tabindex="-1"><h2 id="rename-errors-heading">Check these fields</h2><ul></ul></section><label for="project-name">Project name</label><input data-error-required="Enter a project name." id="project-name" name="name" required value="Docs"></lumen-dialog-body><lumen-dialog-footer><lumen-dialog-close><button class="ui-button" type="button">Cancel</button></lumen-dialog-close><button class="ui-button" type="submit">Save</button></lumen-dialog-footer></form></lumen-dialog-form></dialog></lumen-dialog>`

  const native = element('dialog', HTMLDialogElement)

  vi.spyOn(native, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 100, 200, 200))

  const close = vi.fn(() => {
    native.open = false

    native.dispatchEvent(new Event('close'))
  })

  Object.defineProperty(native, 'close', { configurable: true, value: close })

  native.open = true

  const submit = (): Event => {
    const event = new Event('submit', { bubbles: true, cancelable: true })

    element('form', HTMLFormElement).dispatchEvent(event)

    return event
  }

  return {
    cancel: element('lumen-dialog-close button', HTMLButtonElement),
    close,
    form: element('form', HTMLFormElement),
    host: element('lumen-dialog-form', LumenDialogFormElement),
    input: element('#project-name', HTMLInputElement),
    native,
    save: element('button[type="submit"]', HTMLButtonElement),
    submit,
    summary: element('[data-ui-error-summary]', HTMLElement)
  }
}

test('puts the Form and DialogForm contract on the native form child', () => {
  const { form, host } = mount()

  expect(form.classList.contains('ui-form')).toBe(true)
  expect(form.classList.contains('ui-dialog-form')).toBe(true)
  expect(host.classList.contains('ui-dialog-form')).toBe(false)
  expect(form.dataset.slot).toBe('dialog-form')
  expect(form.hasAttribute('data-ui-dialog-form')).toBe(true)
  expect(form.dataset.status).toBe('idle')
  expect(form.getAttribute('method')).toBe('dialog')
  expect(form.noValidate).toBe(true)
  expect(host.pending).toBe(false)
})

test('keeps an authored method', () => {
  document.body.innerHTML =
    '<lumen-dialog><dialog><lumen-dialog-form><form method="post"></form></lumen-dialog-form></dialog></lumen-dialog>'

  expect(element('form', HTMLFormElement).getAttribute('method')).toBe('post')
})

test('client validation fills the summary and focuses the first invalid control', () => {
  const { form, input, submit, summary } = mount()
  const request = vi.fn()

  onSubmitRequest(request)

  input.value = ''

  expect(submit().defaultPrevented).toBe(true)
  expect(request).not.toHaveBeenCalled()
  expect(form.dataset.status).toBe('error')
  expect(summary.hidden).toBe(false)
  expect(summary.querySelector('a')?.getAttribute('href')).toBe('#project-name')
  expect(summary.textContent).toContain('Enter a project name.')
  expect(document.activeElement).toBe(input)
})

test('a pending request locks dismissal, then returned errors keep the dialog open and success closes it', async () => {
  const { cancel, close, form, host, input, native, save, submit, summary } = mount()
  let request = deferred()
  const values: (FormDataEntryValue | null)[] = []

  onSubmitRequest(detail => {
    values.push(detail.values.get('name'))

    detail.waitUntil(request.promise)
  })

  expect(submit().defaultPrevented).toBe(true)
  expect(values).toEqual(['Docs'])
  expect(host.pending).toBe(true)
  expect(native.hasAttribute('data-dismiss-locked')).toBe(true)
  expect(form.getAttribute('aria-busy')).toBe('true')
  expect(save.getAttribute('aria-busy')).toBe('true')
  expect(cancel.disabled).toBe(true)

  const escapeEvent = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' })

  input.dispatchEvent(escapeEvent)

  expect(escapeEvent.defaultPrevented).toBe(true)

  const cancelRequest = new Event('cancel', { cancelable: true })

  native.dispatchEvent(cancelRequest)

  expect(cancelRequest.defaultPrevented).toBe(true)

  native.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 50, clientY: 50 }))

  native.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, clientX: 50, clientY: 50, detail: 1 })
  )

  cancel.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))

  expect(submit().defaultPrevented).toBe(true)
  expect(values).toHaveLength(1)
  expect(close).not.toHaveBeenCalled()

  request.resolve([{ controlId: 'project-name', message: 'That name is taken.', name: 'name' }])

  await settle()

  expect(host.pending).toBe(false)
  expect(native.hasAttribute('data-dismiss-locked')).toBe(false)
  expect(form.dataset.status).toBe('error')
  expect(form.hasAttribute('aria-busy')).toBe(false)
  expect(cancel.disabled).toBe(false)
  expect(save.hasAttribute('aria-busy')).toBe(false)
  expect(summary.hidden).toBe(false)
  expect(summary.textContent).toContain('That name is taken.')
  expect(document.activeElement).toBe(input)
  expect(input.value).toBe('Docs')
  expect(close).not.toHaveBeenCalled()

  request = deferred()

  submit()

  expect(summary.hidden).toBe(true)

  request.resolve(undefined)

  await settle()

  expect(close).toHaveBeenCalledOnce()
  expect(native.open).toBe(false)
  expect(form.dataset.status).toBe('idle')
  expect(summary.hidden).toBe(true)
})

test('a rejected request shows the failure message and keeps every value', async () => {
  const { close, input, submit, summary } = mount('The project was not renamed.')
  const request = deferred()

  onSubmitRequest(detail => {
    detail.waitUntil(request.promise)
  })

  submit()

  request.reject(new Error('offline'))

  await settle()

  expect(summary.textContent).toContain('The project was not renamed.')
  expect(document.activeElement).toBe(summary)
  expect(input.value).toBe('Docs')
  expect(close).not.toHaveBeenCalled()
})

test('closing the dialog clears returned errors', async () => {
  const { form, native, submit, summary } = mount()

  onSubmitRequest(detail => {
    detail.waitUntil(Promise.resolve({ form: ['Try again later.'] }))
  })

  submit()

  await settle()

  expect(summary.hidden).toBe(false)

  native.close()

  expect(summary.hidden).toBe(true)
  expect(form.dataset.status).toBe('idle')
})

test('without a waitUntil listener a valid form submits natively', () => {
  const { submit } = mount()

  expect(submit().defaultPrevented).toBe(false)
})

test('disconnecting releases the controller', () => {
  const { form, host, submit } = mount()
  const request = vi.fn()

  onSubmitRequest(request)

  host.remove()

  document.body.append(form)

  submit()

  expect(request).not.toHaveBeenCalled()
})

test('registers with the dialog parts and the full element set', () => {
  const definitions = new Map<string, CustomElementConstructor>()

  defineLumenDialogParts({
    define: (name, elementConstructor) => {
      definitions.set(name, elementConstructor)
    },
    get: name => definitions.get(name)
  })

  expect(definitions.get('lumen-dialog-form')).toBe(LumenDialogFormElement)
  expect(lumenElementDefinitions.find(([name]) => name === 'lumen-dialog-form')?.[1]).toBe(LumenDialogFormElement)
})
