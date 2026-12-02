import { afterEach, expect, test } from 'vitest'

import { defineLumenButton, LumenButtonElement } from './components/button.js'

defineLumenButton()

afterEach(() => {
  document.body.replaceChildren()
})

// The Button stylesheet's disabled selector. A custom element has no `:disabled` state, so it
// matches through the class and aria-disabled that follow the `disabled` attribute.
const disabledButtonStyle = '.ui-button:disabled, .ui-button[aria-disabled="true"], .ui-button--disabled'

const mount = (attributes: string): LumenButtonElement => {
  document.body.innerHTML = `<lumen-button ${attributes}>Save</lumen-button>`

  const button = document.querySelector('lumen-button')

  if (!(button instanceof LumenButtonElement)) throw new Error('Missing button fixture')

  return button
}

test('a button rendered disabled drops the disabled look when a script enables it', () => {
  const button = mount('disabled')

  expect(button.classList.contains('ui-button--disabled')).toBe(true)
  expect(button.matches(disabledButtonStyle)).toBe(true)

  button.removeAttribute('disabled')

  expect(button.classList.contains('ui-button--disabled')).toBe(false)
  expect(button.hasAttribute('aria-disabled')).toBe(false)
  expect(button.matches(disabledButtonStyle)).toBe(false)
})

test('a button rendered enabled takes the disabled look when a script disables it', () => {
  const button = mount('variant="secondary"')

  expect(button.matches(disabledButtonStyle)).toBe(false)

  button.toggleAttribute('disabled', true)

  expect(button.classList.contains('ui-button--disabled')).toBe(true)
  expect(button.getAttribute('aria-disabled')).toBe('true')
  expect(button.matches(disabledButtonStyle)).toBe(true)

  button.toggleAttribute('disabled', false)

  expect(button.matches(disabledButtonStyle)).toBe(false)
  expect(button.classList.contains('ui-button--secondary')).toBe(true)
})
