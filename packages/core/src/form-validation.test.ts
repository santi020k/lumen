// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { flushLumenFormReset, handleLumenFormReset, setLumenFieldValidity, validateLumenFormControl } from './forms.js'

const nextTask = async (): Promise<void> => new Promise(resolve => setTimeout(resolve, 0))

const setup = (onAccepted?: () => void) => {
  document.body.innerHTML = `<form>
    <div data-ui-field><input id="email" required data-error-required="Enter an email.">
      <p id="email-error" data-ui-field-error hidden></p></div>
    <div data-ui-field data-invalid="true"><input id="name" value="taken" aria-invalid="true">
      <p id="name-error" data-ui-field-error>Name already taken</p></div>
  </form>`

  const form = document.querySelector('form')
  const email = document.querySelector<HTMLInputElement>('#email')
  const emailError = document.querySelector<HTMLElement>('#email-error')
  const name = document.querySelector<HTMLInputElement>('#name')
  const nameError = document.querySelector<HTMLElement>('#name-error')

  if (!form || !email || !emailError || !name || !nameError) throw new Error('Missing validation fixture')

  form.addEventListener('reset', event => {
    handleLumenFormReset(form, event, onAccepted)
  })

  return { email, emailError, form, name, nameError }
}

afterEach(() => {
  document.body.replaceChildren()
})

test('shows a generated error and clears it once the control is valid', () => {
  const { email, emailError, form } = setup()
  const onValidate = vi.fn()

  expect(validateLumenFormControl(email, form, onValidate)).toBe(false)
  expect(onValidate).toHaveBeenCalledExactlyOnceWith({ control: email, form, value: '' })
  expect(email.getAttribute('aria-invalid')).toBe('true')
  expect(emailError.hidden).toBe(false)
  expect(emailError.textContent).toBe('Enter an email.')

  email.value = 'ada@example.com'

  expect(validateLumenFormControl(email, form)).toBe(true)
  expect(email.hasAttribute('aria-invalid')).toBe(false)
  expect(emailError.hidden).toBe(true)
  expect(emailError.textContent).toBe('')
})

test('keeps a server error when a valid control validates, and clears it on an explicit request', () => {
  const { form, name, nameError } = setup()

  expect(validateLumenFormControl(name, form)).toBe(true)
  expect(name.getAttribute('aria-invalid')).toBe('true')
  expect(nameError.hidden).toBe(false)
  expect(nameError.textContent).toBe('Name already taken')

  setLumenFieldValidity(name, false)

  expect(nameError.hidden).toBe(true)
  expect(nameError.textContent).toBe('')
})

test('clears generated errors after an accepted reset and keeps server errors', async () => {
  const onAccepted = vi.fn()
  const { email, emailError, form, nameError } = setup(onAccepted)

  validateLumenFormControl(email, form)
  form.reset()
  expect(onAccepted).not.toHaveBeenCalled()
  await nextTask()

  expect(onAccepted).toHaveBeenCalledOnce()
  expect(email.hasAttribute('aria-invalid')).toBe(false)
  expect(emailError.hidden).toBe(true)
  expect(nameError.textContent).toBe('Name already taken')
})

test('ignores a reset that a later listener cancels', async () => {
  const onAccepted = vi.fn()
  const { email, emailError, form } = setup(onAccepted)

  form.addEventListener('reset', event => {
    flushLumenFormReset(form)
    event.preventDefault()
  })
  validateLumenFormControl(email, form)
  form.reset()
  await nextTask()

  expect(onAccepted).not.toHaveBeenCalled()
  expect(email.getAttribute('aria-invalid')).toBe('true')
  expect(emailError.textContent).toBe('Enter an email.')
})

test('finishes an accepted reset before the next validation so its result survives', async () => {
  const onAccepted = vi.fn()
  const { email, emailError, form } = setup(onAccepted)

  form.reset()
  validateLumenFormControl(email, form)
  expect(onAccepted).toHaveBeenCalledOnce()
  await nextTask()

  expect(onAccepted).toHaveBeenCalledOnce()
  expect(emailError.textContent).toBe('Enter an email.')
})
