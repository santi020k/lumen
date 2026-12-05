// @vitest-environment jsdom
import { lumenDialogFormSubmitEventName, readLumenDialogFormSubmitDetail } from '@santi020k/lumen-core'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { initDialogControllers } from './runtime/controllers/dialogs.js'
import { cleanupDialogForms, initDialogForms } from './runtime/features/dialog-form.js'
import { initFields, initForms } from './runtime/features/forms.js'
import { runtimeFeatures } from './runtime/features.js'

const nativeShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal')
const nativeClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close')

// Mirrors Dialog.astro with a DialogForm, ErrorSummary, Field and DialogClose inside.
const markup = `
<button type="button" class="ui-button" data-ui-dialog-trigger="rename">Rename project</button>
<dialog id="rename" class="ui-dialog" data-ui-dialog aria-labelledby="rename-title">
  <form class="ui-form ui-dialog-form" data-ui-form data-ui-dialog-form data-slot="dialog-form" data-status="idle"
    data-failure-message="The project was not renamed." method="dialog">
    <header class="ui-dialog-header" data-slot="dialog-header"><h2 id="rename-title">Rename project</h2></header>
    <div class="ui-dialog-body" data-slot="dialog-body">
      <section class="ui-error-summary" data-ui-error-summary hidden tabindex="-1" aria-labelledby="errors-heading">
        <h2 id="errors-heading">Check these fields</h2><ul></ul>
      </section>
      <div class="ui-field" data-ui-field>
        <label for="name">Project name</label>
        <input id="name" name="name" required data-error-required="Enter a project name." />
        <p class="ui-field__error" data-ui-field-error hidden></p>
      </div>
    </div>
    <footer class="ui-dialog-footer" data-slot="dialog-footer">
      <button type="button" class="ui-button ui-dialog-close" data-slot="dialog-close" data-ui-dialog-close>Cancel</button>
      <button type="submit" class="ui-button" id="save">Rename</button>
    </footer>
  </form>
</dialog>`

interface Fixture {
  cancel: HTMLButtonElement
  dialog: HTMLDialogElement
  form: HTMLFormElement
  input: HTMLInputElement
  save: HTMLButtonElement
  summary: HTMLElement
  trigger: HTMLButtonElement
}

const query = <Type extends Element>(selector: string, type: abstract new () => Type): Type => {
  const element = document.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector}`)

  return element
}

const setup = (): Fixture => {
  document.body.innerHTML = markup

  initDialogControllers(document)

  initFields(document)

  initForms(document)

  initDialogForms(document)

  return {
    cancel: query('[data-ui-dialog-close]', HTMLButtonElement),
    dialog: query('dialog', HTMLDialogElement),
    form: query('form', HTMLFormElement),
    input: query('#name', HTMLInputElement),
    save: query('#save', HTMLButtonElement),
    summary: query('[data-ui-error-summary]', HTMLElement),
    trigger: query('[data-ui-dialog-trigger]', HTMLButtonElement)
  }
}

const flush = async (): Promise<void> => {
  for (let index = 0; index < 6; index++) await Promise.resolve()
}

const submit = (form: HTMLFormElement, submitter?: HTMLElement): SubmitEvent => {
  const event = new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: submitter ?? null })

  form.dispatchEvent(event)

  return event
}

beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: vi.fn(function showModal(this: HTMLDialogElement) {
      this.open = true
    })
  })

  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value: vi.fn(function close(this: HTMLDialogElement) {
      this.open = false

      this.dispatchEvent(new Event('close'))
    })
  })
})

afterEach(() => {
  cleanupDialogForms()

  document.body.replaceChildren()

  vi.restoreAllMocks()

  if (nativeShowModal) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', nativeShowModal)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')

  if (nativeClose) Object.defineProperty(HTMLDialogElement.prototype, 'close', nativeClose)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

describe('DialogForm runtime', () => {
  it('registers a lazily loaded runtime feature for the behavior hook', () => {
    expect(runtimeFeatures.find(feature => feature.name === 'dialog-form')?.selector).toBe('form[data-ui-dialog-form]')
  })

  it('fills the summary from client validation and leaves focus on the first invalid control', () => {
    const { form, input, summary, trigger } = setup()
    const requested = vi.fn()

    form.addEventListener(lumenDialogFormSubmitEventName, requested)

    trigger.click()

    const event = submit(form)

    expect(event.defaultPrevented).toBe(true)
    expect(requested).not.toHaveBeenCalled()
    expect(summary.hidden).toBe(false)
    expect(summary.querySelector('a')?.getAttribute('href')).toBe('#name')
    expect(summary.querySelector('a')?.textContent).toBe('Enter a project name.')
    expect(document.activeElement).toBe(input)
  })

  it('locks every dismissal path while pending, shows returned errors, then closes on success', async () => {
    const { cancel, dialog, form, input, save, summary, trigger } = setup()
    let finish: ((value: { name: string } | undefined) => void) | undefined

    form.addEventListener(lumenDialogFormSubmitEventName, event => {
      readLumenDialogFormSubmitDetail(event)?.waitUntil(
        new Promise<{ name: string } | undefined>(resolve => {
          finish = resolve
        })
      )
    })

    trigger.click()

    input.value = 'taken'

    expect(submit(form, save).defaultPrevented).toBe(true)

    await flush()

    expect(dialog.hasAttribute('data-dismiss-locked')).toBe(true)
    expect(form.dataset.status).toBe('submitting')
    expect(form.getAttribute('aria-busy')).toBe('true')
    expect(save.getAttribute('aria-disabled')).toBe('true')
    expect(cancel.disabled).toBe(true)

    const escapeEvent = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Escape' })

    input.dispatchEvent(escapeEvent)

    expect(escapeEvent.defaultPrevented).toBe(true)

    const cancelRequest = new Event('cancel', { cancelable: true })

    dialog.dispatchEvent(cancelRequest)

    expect(cancelRequest.defaultPrevented).toBe(true)

    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 100, 200, 200))

    dialog.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 }))

    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 10, clientY: 10, detail: 1 }))

    cancel.disabled = false

    cancel.click()

    expect(dialog.open).toBe(true)

    finish?.({ name: 'That name is taken.' })

    await flush()

    expect(dialog.open).toBe(true)
    expect(dialog.hasAttribute('data-dismiss-locked')).toBe(false)
    expect(form.dataset.status).toBe('error')
    expect(summary.textContent).toContain('That name is taken.')
    expect(document.activeElement).toBe(summary)
    expect(input.value).toBe('taken')

    const fieldError = query('[data-ui-field-error]', HTMLElement)

    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(fieldError.hidden).toBe(false)
    expect(fieldError.textContent).toBe('That name is taken.')

    input.value = 'Lumen docs'

    // The Form workflow's blur validation clears the returned error once the field is valid.
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))

    expect(input.hasAttribute('aria-invalid')).toBe(false)
    expect(fieldError.hidden).toBe(true)

    submit(form, save)

    finish?.(undefined)

    await flush()

    expect(dialog.open).toBe(false)
    expect(summary.hidden).toBe(true)
    expect(form.dataset.status).toBe('idle')
    expect(document.activeElement).toBe(trigger)
  })

  it('shows the failure message when the request rejects', async () => {
    const { dialog, form, input, save, summary, trigger } = setup()

    form.addEventListener(lumenDialogFormSubmitEventName, event => {
      readLumenDialogFormSubmitDetail(event)?.waitUntil(Promise.reject(new Error('offline')))
    })

    trigger.click()

    input.value = 'Lumen docs'

    submit(form, save)

    await flush()

    expect(dialog.open).toBe(true)
    expect(summary.textContent).toContain('The project was not renamed.')
    expect(input.value).toBe('Lumen docs')
  })

  it('skips markup another adapter owns and binds each form once', () => {
    document.body.innerHTML = `
      <dialog data-ui-dialog><form data-ui-dialog-form data-ui-owner="react" id="react-form"></form></dialog>
      <dialog data-ui-dialog><form data-ui-dialog-form id="astro-form"></form></dialog>`

    initDialogForms(document)

    initDialogForms(document)

    const requests: string[] = []

    document.addEventListener(lumenDialogFormSubmitEventName, event => {
      const form = readLumenDialogFormSubmitDetail(event)?.form

      if (form) requests.push(form.id)
    })

    for (const form of document.querySelectorAll('form')) {
      form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }))
    }

    expect(requests).toEqual(['astro-form'])
  })
})
