// @vitest-environment jsdom
import { afterEach, beforeAll, expect, test } from 'vitest'

import { LumenScalarFormControlElement } from './editorial-behaviors.js'
import { defineLumenElements } from './index.js'

const requireElement = <T extends Element>(element: T | null | undefined): T => {
  if (!element) throw new Error('Expected scalar form control')

  return element
}

beforeAll(() => {
  defineLumenElements()
})
afterEach(() => {
  document.body.replaceChildren()
})

test('reconnected scalar controls forward one host event and refresh validity', () => {
  document.body.innerHTML = '<form><lumen-input type="email" value="valid@example.com"></lumen-input></form>'
  const host = requireElement(document.querySelector('lumen-input'))
  const form = requireElement(document.querySelector('form'))
  const input = requireElement(host.querySelector('input'))
  const targets: (EventTarget | null)[] = []

  host.addEventListener('input', event => {
    targets.push(event.target)
  })
  host.remove()
  form.append(host)
  input.value = 'invalid'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  expect(targets).toEqual([host])
  input.dispatchEvent(new Event('change', { bubbles: true }))
  expect(host.getAttribute('aria-invalid')).toBe('true')
  host.remove()
  form.append(host)
  input.value = 'restored@example.com'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  expect(targets).toEqual([host, host])
  expect(host.hasAttribute('aria-invalid')).toBe(false)
})

test('textarea relocation preserves the configured reset default and edited value', () => {
  document.body.innerHTML =
    '<form id="first"><lumen-textarea name="bio">Initial biography</lumen-textarea></form><form id="second"></form>'
  const host = requireElement(document.querySelector('lumen-textarea'))
  const input = requireElement(host.querySelector('textarea'))
  const form = requireElement(document.querySelector<HTMLFormElement>('#second'))

  input.value = 'Edited biography'
  form.append(host)
  expect(input.value).toBe('Edited biography')
  expect(Reflect.get(host, 'defaultValue')).toBe('Initial biography')
  form.reset()
  expect(input.value).toBe('Initial biography')
})

test('checkbox property changes preserve the configured checked default', () => {
  document.body.innerHTML = '<form><lumen-checkbox checked name="updates" value="yes"></lumen-checkbox></form>'
  const host = requireElement(document.querySelector('lumen-checkbox'))

  Reflect.set(host, 'checked', false)
  expect(Reflect.get(host, 'defaultChecked')).toBe(true)
  expect(Reflect.get(host, 'checked')).toBe(false)
  expect(host.hasAttribute('checked')).toBe(true)
})

test('scalar controls forward dynamic accessibility and input attributes and clear removed host ids', () => {
  document.body.innerHTML = [
    '<lumen-input id="initial-email" type="file"></lumen-input>',
    '<lumen-textarea id="initial-bio"></lumen-textarea>',
    '<lumen-native-select id="initial-role"><option value="dev">Developer</option></lumen-native-select>',
    '<lumen-search-field id="initial-search"></lumen-search-field>'
  ].join('')

  const inputHost = requireElement(document.querySelector('lumen-input'))
  const inputControl = requireElement(inputHost.querySelector('input'))
  const textareaHost = requireElement(document.querySelector('lumen-textarea'))
  const textareaControl = requireElement(textareaHost.querySelector('textarea'))
  const selectHost = requireElement(document.querySelector('lumen-native-select'))
  const selectControl = requireElement(selectHost.querySelector('select'))
  const searchHost = requireElement(document.querySelector('lumen-search-field'))
  const searchControl = requireElement(searchHost.querySelector('input'))

  expect(inputControl.id).toBe('initial-email-control')

  inputHost.setAttribute('aria-describedby', 'email-error')
  inputHost.setAttribute('aria-label', 'Work email')
  inputHost.setAttribute('aria-labelledby', 'email-label')
  inputHost.setAttribute('accept', '.pdf,.png')
  inputHost.setAttribute('inputmode', 'email')
  inputHost.setAttribute('id', 'updated-email')
  inputHost.setAttribute('bins', '[]')
  inputHost.classList.add('custom-host-class')

  expect(inputControl.getAttribute('aria-describedby')).toBe('email-error')
  expect(inputControl.getAttribute('aria-label')).toBe('Work email')
  expect(inputControl.getAttribute('aria-labelledby')).toBe('email-label')
  expect(inputControl.getAttribute('accept')).toBe('.pdf,.png')
  expect(inputControl.getAttribute('inputmode')).toBe('email')
  expect(inputControl.id).toBe('updated-email-control')
  expect(inputControl.hasAttribute('bins')).toBe(false)

  inputHost.removeAttribute('aria-describedby')
  inputHost.removeAttribute('aria-label')
  inputHost.removeAttribute('aria-labelledby')
  inputHost.removeAttribute('accept')
  inputHost.removeAttribute('inputmode')
  inputHost.removeAttribute('id')

  expect(inputControl.hasAttribute('aria-describedby')).toBe(false)
  expect(inputControl.hasAttribute('aria-label')).toBe(false)
  expect(inputControl.hasAttribute('aria-labelledby')).toBe(false)
  expect(inputControl.hasAttribute('accept')).toBe(false)
  expect(inputControl.hasAttribute('inputmode')).toBe(false)
  expect(inputControl.hasAttribute('id')).toBe(false)

  textareaHost.setAttribute('aria-describedby', 'bio-hint')
  textareaHost.setAttribute('aria-label', 'Biography')
  textareaHost.removeAttribute('id')
  expect(textareaControl.getAttribute('aria-describedby')).toBe('bio-hint')
  expect(textareaControl.getAttribute('aria-label')).toBe('Biography')
  expect(textareaControl.hasAttribute('id')).toBe(false)

  selectHost.setAttribute('aria-labelledby', 'role-heading')
  selectHost.removeAttribute('id')
  expect(selectControl.getAttribute('aria-labelledby')).toBe('role-heading')
  expect(selectControl.hasAttribute('id')).toBe(false)

  searchHost.setAttribute('inputmode', 'search')
  searchHost.removeAttribute('id')
  expect(searchControl.getAttribute('inputmode')).toBe('search')
  expect(searchControl.hasAttribute('id')).toBe(false)
})

const mountHost = (markup: string) => {
  document.body.innerHTML = `<form>${markup}</form>`
  const host = document.querySelector('form > *')

  if (!(host instanceof LumenScalarFormControlElement)) throw new TypeError('Expected a Lumen form control')

  const control = requireElement(
    host.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('[data-ui-element-control]')
  )
  const type = (value: string): void => {
    control.value = value
    control.dispatchEvent(new Event('input', { bubbles: true }))
    control.dispatchEvent(new Event('change', { bubbles: true }))
  }

  return { control, form: requireElement(document.querySelector('form')), host, type }
}

const observed = () => new Promise(resolve => globalThis.setTimeout(resolve))

test.each([
  '<lumen-input name="field" required></lumen-input>',
  '<lumen-search-field name="field" required></lumen-search-field>',
  '<lumen-textarea name="field" required></lumen-textarea>',
  '<lumen-native-select name="field" required><option value="">Pick</option></lumen-native-select>'
])('an untouched required control is not marked invalid until it is checked: %s', markup => {
  const { form, host } = mountHost(markup)

  expect(host.hasAttribute('aria-invalid')).toBe(false)
  host.setAttribute('aria-label', 'Field')
  host.remove()
  form.append(host)
  expect(host.hasAttribute('aria-invalid')).toBe(false)
  expect(host.validity.valueMissing).toBe(true)

  expect(form.checkValidity()).toBe(false)
  expect(host.getAttribute('aria-invalid')).toBe('true')
})

test('an edit shows the state on the host, which dispatches both of its events', () => {
  const { host, type } = mountHost('<lumen-input name="field" required value="Ana"></lumen-input>')
  const events: string[] = []

  for (const name of ['input', 'change']) {
    host.addEventListener(name, event => {
      if (event.target === host) events.push(name)
    })
  }

  type('')
  expect(host.getAttribute('aria-invalid')).toBe('true')
  type('Ben')
  expect(host.hasAttribute('aria-invalid')).toBe(false)
  expect(events).toEqual(['input', 'change', 'input', 'change'])
})

test('a value someone is still typing is not marked, and a marked one updates while they fix it', () => {
  const { control, host } = mountHost('<lumen-input name="email" type="email"></lumen-input>')
  const input = (value: string): void => {
    control.value = value
    control.dispatchEvent(new Event('input', { bubbles: true }))
  }

  input('a')
  expect(host.hasAttribute('aria-invalid')).toBe(false)
  control.dispatchEvent(new Event('change', { bubbles: true }))
  expect(host.getAttribute('aria-invalid')).toBe('true')
  input('a@example.com')
  expect(host.hasAttribute('aria-invalid')).toBe(false)
  input('a@')
  expect(host.getAttribute('aria-invalid')).toBe('true')
})

test('a reset takes back the generated state', () => {
  const { host, type } = mountHost('<lumen-input name="field" required></lumen-input>')

  type('')
  expect(host.getAttribute('aria-invalid')).toBe('true')
  host.formResetCallback()
  expect(host.hasAttribute('aria-invalid')).toBe(false)
})

test('a clone of an invalid control starts unmarked', () => {
  const { form, host, type } = mountHost('<lumen-input name="field" required></lumen-input>')

  type('')

  form.append(host.cloneNode(true))

  const clone = requireElement(form.lastElementChild)

  expect(host.getAttribute('aria-invalid')).toBe('true')
  expect(clone.hasAttribute('aria-invalid')).toBe(false)
})

test('an error the page marks stays and reaches the native control', () => {
  const { control, host, type } = mountHost(
    '<lumen-input aria-invalid="true" name="email" value="taken@example.com"></lumen-input>'
  )

  expect(host.getAttribute('aria-invalid')).toBe('true')
  expect(control.getAttribute('aria-invalid')).toBe('true')
  type('free@example.com')
  expect(host.getAttribute('aria-invalid')).toBe('true')
  host.removeAttribute('aria-invalid')
  expect(control.hasAttribute('aria-invalid')).toBe(false)
  host.setAttribute('aria-invalid', 'true')
  expect(control.getAttribute('aria-invalid')).toBe('true')
})

test('an error a submission returns to the host goes away with the value it was about', () => {
  const { control, host, type } = mountHost('<lumen-input name="email" value="taken@example.com"></lumen-input>')

  host.setAttribute('aria-invalid', 'true')
  host.dataset.uiValidationInvalid = 'true'
  expect(control.getAttribute('aria-invalid')).toBe('true')
  type('free@example.com')
  expect(host.hasAttribute('aria-invalid')).toBe(false)
  expect(control.hasAttribute('aria-invalid')).toBe(false)
})

test('the host follows a form that validates its native control', async () => {
  const { control, host } = mountHost('<lumen-input name="field" required></lumen-input>')

  control.setAttribute('aria-invalid', 'true')
  control.dataset.uiValidationInvalid = 'true'
  await observed()
  expect(host.getAttribute('aria-invalid')).toBe('true')
  expect(control.getAttribute('aria-invalid')).toBe('true')

  control.value = 'Ana'
  control.removeAttribute('aria-invalid')
  delete control.dataset.uiValidationInvalid
  await observed()
  expect(host.hasAttribute('aria-invalid')).toBe(false)
})

test('the host follows an error a form returns for a value that passes its own checks', async () => {
  const { control, host } = mountHost('<lumen-input name="email" value="taken@example.com"></lumen-input>')

  control.setAttribute('aria-invalid', 'true')
  control.dataset.uiValidationInvalid = 'true'
  await observed()
  expect(host.getAttribute('aria-invalid')).toBe('true')

  control.removeAttribute('aria-invalid')
  delete control.dataset.uiValidationInvalid
  await observed()
  expect(host.hasAttribute('aria-invalid')).toBe(false)
  expect(control.hasAttribute('aria-invalid')).toBe(false)
})

test('the host drops a page error once a form clears it on the native control', async () => {
  const { control, host } = mountHost('<lumen-input aria-invalid="true" name="field" value="taken"></lumen-input>')

  await observed()
  control.removeAttribute('aria-invalid')
  await observed()
  expect(host.hasAttribute('aria-invalid')).toBe(false)
})
