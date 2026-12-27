// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { bindLumenFormBlurValidation } from './forms.js'

const nextTask = async (): Promise<void> => new Promise(resolve => setTimeout(resolve, 0))

const pointerEvent = (type: string, pointerId: number, isPrimary: boolean): MouseEvent => {
  const event = new MouseEvent(type, { bubbles: true, button: 0 })
  Object.defineProperties(event, { isPrimary: { value: isPrimary }, pointerId: { value: pointerId } })
  return event
}

afterEach(async () => {
  window.dispatchEvent(new Event('blur'))
  await nextTask()
  document.body.replaceChildren()
})

test.each(['pointerup', 'pointercancel'])('ignores another pointer’s %s while a submit press is held', async type => {
  document.body.innerHTML = '<form><input><button>Save</button></form>'
  const form = document.querySelector('form')
  const input = document.querySelector('input')
  const button = document.querySelector('button')
  if (!form || !input || !button) throw new Error('Missing pointer fixture')
  const validate = vi.fn()
  bindLumenFormBlurValidation(form, validate)

  input.focus()
  button.dispatchEvent(pointerEvent('pointerdown', 1, true))
  button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
  button.focus()

  document.body.dispatchEvent(pointerEvent(type, 2, false))
  document.body.dispatchEvent(pointerEvent(type, 3, true))
  document.body.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }))
  await nextTask()
  expect(validate).not.toHaveBeenCalled()

  button.dispatchEvent(pointerEvent(type, 1, true))
  await nextTask()
  expect(validate).toHaveBeenCalledExactlyOnceWith(input, 'blur')
})

test('retains mouse-only release fallback', async () => {
  document.body.innerHTML = '<form><input><button>Save</button></form>'
  const form = document.querySelector('form')
  const input = document.querySelector('input')
  const button = document.querySelector('button')
  if (!form || !input || !button) throw new Error('Missing mouse fixture')
  const validate = vi.fn()
  bindLumenFormBlurValidation(form, validate)

  input.focus()
  button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
  button.focus()
  await nextTask()
  expect(validate).not.toHaveBeenCalled()
  button.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }))
  await nextTask()
  expect(validate).toHaveBeenCalledOnce()
})

test('skips a control that loses focus because it was disabled', async () => {
  document.body.innerHTML = '<form><input><button>Save</button></form>'
  const form = document.querySelector('form')
  const input = document.querySelector('input')
  if (!form || !input) throw new Error('Missing disabled fixture')
  const validate = vi.fn()
  bindLumenFormBlurValidation(form, validate)

  input.focus()
  input.disabled = true
  // Browsers run the focus fixup rule at the next rendering update and fire focusout then.
  input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
  await nextTask()
  expect(validate).not.toHaveBeenCalled()

  input.disabled = false
  input.focus()
  input.blur()
  await nextTask()
  expect(validate).toHaveBeenCalledExactlyOnceWith(input, 'blur')
})

test('skips a control that loses focus because its fieldset was disabled', async () => {
  document.body.innerHTML = '<form><fieldset><input></fieldset><button>Save</button></form>'
  const form = document.querySelector('form')
  const fieldset = document.querySelector('fieldset')
  const input = document.querySelector('input')
  if (!form || !fieldset || !input) throw new Error('Missing fieldset fixture')
  const validate = vi.fn()
  bindLumenFormBlurValidation(form, validate)

  input.focus()
  fieldset.disabled = true
  expect(input.disabled).toBe(false)
  input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
  await nextTask()
  expect(validate).not.toHaveBeenCalled()

  fieldset.disabled = false
  input.focus()
  input.blur()
  await nextTask()
  expect(validate).toHaveBeenCalledExactlyOnceWith(input, 'blur')
})

test('skips a deferred control whose fieldset is disabled before the press ends', async () => {
  document.body.innerHTML = '<form><fieldset><input></fieldset><button>Save</button></form>'
  const form = document.querySelector('form')
  const fieldset = document.querySelector('fieldset')
  const input = document.querySelector('input')
  const button = document.querySelector('button')
  if (!form || !fieldset || !input || !button) throw new Error('Missing deferred fieldset fixture')
  const validate = vi.fn()
  bindLumenFormBlurValidation(form, validate)

  input.focus()
  button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
  button.focus()
  fieldset.disabled = true
  button.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }))
  await nextTask()
  expect(validate).not.toHaveBeenCalled()
})

test.each([false, true])('preserves reset cancellation semantics during an identified press: %s', async canceled => {
  document.body.innerHTML = '<form><input><button>Save</button></form>'
  const form = document.querySelector('form')
  const input = document.querySelector('input')
  const button = document.querySelector('button')
  if (!form || !input || !button) throw new Error('Missing reset fixture')
  const validate = vi.fn()
  bindLumenFormBlurValidation(form, validate)
  if (canceled) {
    form.addEventListener('reset', event => {
      event.preventDefault()
    })
  }

  input.focus()
  button.dispatchEvent(pointerEvent('pointerdown', 1, true))
  button.focus()
  button.dispatchEvent(pointerEvent('pointerup', 1, true))
  form.reset()
  await nextTask()

  expect(validate).toHaveBeenCalledTimes(canceled ? 1 : 0)
})

test('retains the first adapter callback and validates current external control values after release', async () => {
  document.body.innerHTML = '<form id="profile"></form><input form="profile"><button form="profile">Save</button>'
  const form = document.querySelector('form')
  const input = document.querySelector('input')
  const button = document.querySelector('button')
  if (!form || !input || !button) throw new Error('Missing external-control fixture')
  const values: string[] = []
  const duplicate = vi.fn()
  bindLumenFormBlurValidation(form, control => values.push(control.value))
  bindLumenFormBlurValidation(form, duplicate)

  input.focus()
  button.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }))
  button.focus()
  input.value = 'Current value'
  await nextTask()
  expect(values).toEqual([])
  document.body.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, button: 0 }))
  await nextTask()

  expect(values).toEqual(['Current value'])
  expect(duplicate).not.toHaveBeenCalled()
})

test('observes controls and submitters in their owning document', async () => {
  const iframe = document.createElement('iframe')
  document.body.append(iframe)
  const owner = iframe.contentDocument
  if (!owner) throw new Error('Missing iframe document')
  owner.body.innerHTML = '<form><input><button>Save</button></form>'
  const form = owner.querySelector('form')
  const input = owner.querySelector('input')
  const button = owner.querySelector('button')
  if (!form || !input || !button) throw new Error('Missing frame form')
  const validate = vi.fn()
  bindLumenFormBlurValidation(form, validate)

  input.focus()
  button.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }))
  button.focus()
  expect(validate).not.toHaveBeenCalled()
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  button.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, button: 0 }))
  await nextTask()

  expect(validate).not.toHaveBeenCalled()
})

test('reinitialization follows an adopted form without replacing its owning callback', () => {
  document.body.innerHTML = '<form><input><button>Save</button></form><iframe></iframe>'
  const form = document.querySelector('form')
  const input = document.querySelector('input')
  const button = document.querySelector('button')
  const owner = document.querySelector('iframe')?.contentDocument
  if (!form || !input || !button || !owner) throw new Error('Missing adopted-form fixture')
  const validate = vi.fn()
  const duplicate = vi.fn()
  bindLumenFormBlurValidation(form, validate)
  owner.body.append(owner.adoptNode(form))
  bindLumenFormBlurValidation(form, duplicate)

  input.focus()
  button.focus()

  expect(validate).toHaveBeenCalledExactlyOnceWith(input, 'blur')
  expect(duplicate).not.toHaveBeenCalled()
})

test('checks a marked control again when the custom element around it reports the edit', async () => {
  document.body.innerHTML = '<form><x-input><input required></x-input><x-input><input required></x-input></form>'
  const form = document.querySelector('form')
  const [marked, other] = document.querySelectorAll('input')
  if (!form || !marked || !other) throw new Error('Missing custom control fixture')
  const validate = vi.fn()
  bindLumenFormBlurValidation(form, validate)
  marked.dataset.uiValidationInvalid = 'true'

  // Such an element stops its control's event and dispatches its own.
  marked.parentElement?.dispatchEvent(new Event('input', { bubbles: true }))
  other.parentElement?.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTask()

  expect(validate).toHaveBeenCalledExactlyOnceWith(marked, 'edit')
})
