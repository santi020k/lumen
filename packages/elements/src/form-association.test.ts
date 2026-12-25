import { afterEach, expect, test, vi } from 'vitest'

import { enhanceLumenForms } from './define.js'

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

test('defers field blur during a submit press and validates the whole form once', async () => {
  document.body.innerHTML = `<form data-ui-form><div data-ui-field>
    <input name="name" required><p data-ui-field-error hidden></p></div>
    <button type="submit">Save</button></form>`
  const form = document.querySelector('form')
  const input = document.querySelector('input')
  const submitter = document.querySelector('button')
  const error = document.querySelector<HTMLElement>('[data-ui-field-error]')
  if (!form || !input || !submitter || !error) throw new Error('Expected submit fixture')
  const invalid = vi.fn()
  form.addEventListener('ui:invalid', invalid)
  enhanceLumenForms(document)
  input.focus()
  submitter.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
  submitter.focus()
  expect(error.hidden).toBe(true)
  expect(invalid).not.toHaveBeenCalled()
  expect(form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))).toBe(false)
  submitter.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }))
  await new Promise(resolve => globalThis.setTimeout(resolve))
  expect(error.hidden).toBe(false)
  expect(invalid).toHaveBeenCalledOnce()
  expect(document.activeElement).toBe(input)
})

test('validates required controls associated outside the form', () => {
  document.body.innerHTML = `<form id="external-form" data-ui-form></form>
    <input required name="email" form="external-form">
    <input required name="disabled" disabled form="external-form">`
  const form = document.querySelector('form')
  const input = document.querySelector('input')
  if (!form || !input) throw new Error('Expected form fixture')
  const valid = vi.fn()
  const invalid = vi.fn()
  form.addEventListener('ui:valid', valid)
  form.addEventListener('ui:invalid', invalid)
  enhanceLumenForms(document)
  expect(form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }))).toBe(false)
  expect(invalid).toHaveBeenCalledOnce()
  expect(valid).not.toHaveBeenCalled()
  expect(input.getAttribute('aria-invalid')).toBe('true')
  input.value = 'valid'
  form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }))
  expect(valid).toHaveBeenCalledOnce()
})

test('error summary focuses external controls owned by the form and ignores other forms', () => {
  document.body.innerHTML = `<form id="owner" data-ui-form><div data-ui-error-summary>
    <a href="#owned">Email</a><a href="#other">Other form</a></div></form>
    <input id="owned" required form="owner"><form id="second"></form><input id="other" form="second">`
  const owned = document.querySelector<HTMLInputElement>('#owned')
  const links = document.querySelectorAll<HTMLAnchorElement>('a')
  if (!owned || !links[0] || !links[1]) throw new Error('Expected external control fixture')
  const scroll = vi.fn()
  owned.scrollIntoView = scroll
  enhanceLumenForms(document)
  const ownedClick = new MouseEvent('click', { bubbles: true, cancelable: true })
  links[0].dispatchEvent(ownedClick)
  expect(ownedClick.defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(owned)
  expect(scroll).toHaveBeenCalledOnce()
  const otherClick = new MouseEvent('click', { bubbles: true, cancelable: true })
  links[1].dispatchEvent(otherClick)
  expect(otherClick.defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(owned)
})

test('focuses the first invalid control without the browser bubble when its field error shows the message', () => {
  document.body.innerHTML = `<form data-ui-form><div data-ui-field>
    <label for="name">Name</label><input id="name" name="name" required data-error-required="Enter their name.">
    <p data-ui-field-error hidden></p></div>
    <div data-ui-field><label for="team">Team</label><input id="team" name="team" required>
    <p data-ui-field-error hidden></p></div></form>`
  const form = document.querySelector('form')
  const input = document.querySelector<HTMLInputElement>('#name')
  const error = document.querySelector<HTMLElement>('[data-ui-field-error]')
  if (!form || !input || !error) throw new Error('Expected field fixture')
  const reportValidity = vi.spyOn(HTMLInputElement.prototype, 'reportValidity')
  enhanceLumenForms(document)
  expect(form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }))).toBe(false)
  expect(error.hidden).toBe(false)
  expect(error.textContent).toBe('Enter their name.')
  expect(document.activeElement).toBe(input)
  expect(reportValidity).not.toHaveBeenCalled()
})

test('reports validity through the browser when no field error shows the message', () => {
  document.body.innerHTML = `<form data-ui-form><div data-ui-field>
    <label for="email">Email</label><input id="email" name="email" required></div>
    <label for="team">Team</label><input id="team" name="team" required></form>`
  const form = document.querySelector('form')
  const input = document.querySelector<HTMLInputElement>('#email')
  if (!form || !input) throw new Error('Expected field fixture')
  const reportValidity = vi.spyOn(HTMLInputElement.prototype, 'reportValidity')
  enhanceLumenForms(document)
  expect(form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }))).toBe(false)
  expect(document.activeElement).toBe(input)
  expect(reportValidity).toHaveBeenCalledOnce()
  expect(input.getAttribute('aria-invalid')).toBe('true')
})

test('reports validity through the browser while the field error sits in a hidden container', () => {
  document.body.innerHTML = `<form data-ui-form><div data-ui-field>
    <label for="email">Email</label><input id="email" name="email" required>
    <div hidden><p data-ui-field-error></p></div></div></form>`
  const form = document.querySelector('form')
  const input = document.querySelector<HTMLInputElement>('#email')
  if (!form || !input) throw new Error('Expected field fixture')
  const reportValidity = vi.spyOn(HTMLInputElement.prototype, 'reportValidity')
  enhanceLumenForms(document)
  form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }))
  expect(document.activeElement).toBe(input)
  expect(reportValidity).toHaveBeenCalledOnce()
})

const setupResetForm = () => {
  document.body.innerHTML = `<form data-ui-form>
    <div data-ui-field><input id="email" name="email" required><p id="email-error" data-ui-field-error hidden></p></div>
    <div data-ui-field data-invalid="true"><input id="name" name="name" value="taken" aria-invalid="true">
    <p id="name-error" data-ui-field-error>Name already taken</p></div></form>`
  const form = document.querySelector('form')
  const email = document.querySelector<HTMLInputElement>('#email')
  const emailError = document.querySelector<HTMLElement>('#email-error')
  const name = document.querySelector<HTMLInputElement>('#name')
  const nameError = document.querySelector<HTMLElement>('#name-error')
  if (!form || !email || !emailError || !name || !nameError) throw new Error('Expected reset fixture')
  enhanceLumenForms(document)
  return { email, emailError, form, name, nameError }
}

test('keeps a server error when its valid field loses focus', () => {
  const { name, nameError } = setupResetForm()
  name.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
  expect(name.getAttribute('aria-invalid')).toBe('true')
  expect(nameError.hidden).toBe(false)
  expect(nameError.textContent).toBe('Name already taken')
})

test('clears generated errors only when a reset is accepted', async () => {
  const { email, emailError, form, nameError } = setupResetForm()
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  expect(form.dataset.status).toBe('error')
  form.addEventListener(
    'reset',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  form.reset()
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(form.dataset.status).toBe('error')
  expect(email.getAttribute('aria-invalid')).toBe('true')
  expect(emailError.hidden).toBe(false)

  form.reset()
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(form.dataset.status).toBe('idle')
  expect(email.hasAttribute('aria-invalid')).toBe(false)
  expect(emailError.hidden).toBe(true)
  expect(nameError.textContent).toBe('Name already taken')
})
