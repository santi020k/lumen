// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, expect, test } from 'vitest'

import { initPasswordFields } from './runtime/features/password.js'

afterEach(() => {
  document.body.replaceChildren()
})

const iconMarkup = `<span aria-hidden="true" class="ui-password-field__icon" data-ui-password-icon="show"><svg class="ui-icon__svg lucide-eye"></svg></span>
  <span aria-hidden="true" class="ui-password-field__icon" data-ui-password-icon="hide"><svg class="ui-icon__svg lucide-eye-off"></svg></span>`

const markup = (toggleAttributes = '') => `<form data-status="idle">
  <div class="ui-password-field__control" data-ui-password-field>
    <input id="password" name="password" type="password" />
    <button type="button" class="ui-button ui-button--ghost ui-button--icon" aria-controls="password" aria-label="Show password" aria-pressed="false" data-slot="button" data-ui-password-toggle ${toggleAttributes}>
      <span class="ui-button__content">${iconMarkup}</span>
    </button>
  </div>
</form>`

const query = <Target extends Element>(selector: string, type: new () => Target): Target => {
  const element = document.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector} to match ${type.name}`)

  return element
}

test('PasswordField renders eye and eye-off icons instead of a visible text label', async () => {
  const source = await readFile(
    join(dirname(fileURLToPath(import.meta.url)), 'components', 'PasswordField.astro'),
    'utf8'
  )

  expect(source).toContain('aria-pressed="false"')
  expect(source).toContain('data-ui-password-icon="show"')
  expect(source).toContain('data-ui-password-icon="hide"')
  expect(source).toContain('class="ui-password-field__icon"')
  expect(source).toContain("renderLumenIconSvg('eye')")
  expect(source).toContain("renderLumenIconSvg('eye-off')")
  expect(source).toContain('data-show-label={showLabel}')
  expect(source).toContain('data-hide-label={hideLabel}')
  expect(source).not.toContain('data-ui-password-toggle-label')
})

test('switches the accessible name and pressed state without rewriting the icons', () => {
  document.body.innerHTML = markup('data-hide-label="Hide password" data-show-label="Show password"')

  initPasswordFields(document)

  const input = query('#password', HTMLInputElement)
  const toggle = query('[data-ui-password-toggle]', HTMLButtonElement)
  const icons = toggle.innerHTML

  expect(toggle.getAttribute('aria-label')).toBe('Show password')
  expect(toggle.getAttribute('aria-pressed')).toBe('false')

  toggle.click()

  expect(input.type).toBe('text')
  expect(document.activeElement).toBe(input)
  expect(toggle.getAttribute('aria-label')).toBe('Hide password')
  expect(toggle.getAttribute('aria-pressed')).toBe('true')
  expect(toggle.innerHTML).toBe(icons)
  expect(toggle.querySelector('[data-ui-password-icon="show"] svg')).not.toBeNull()
  expect(toggle.querySelector('[data-ui-password-icon="hide"] svg')).not.toBeNull()

  toggle.click()

  expect(input.type).toBe('password')
  expect(toggle.getAttribute('aria-label')).toBe('Show password')
  expect(toggle.getAttribute('aria-pressed')).toBe('false')
  expect(toggle.innerHTML).toBe(icons)
})

test('uses localized labels from the toggle data attributes', () => {
  document.body.innerHTML = markup('data-hide-label="Ocultar" data-show-label="Mostrar"')

  initPasswordFields(document)

  const toggle = query('[data-ui-password-toggle]', HTMLButtonElement)

  expect(toggle.getAttribute('aria-label')).toBe('Mostrar')

  toggle.click()

  expect(toggle.getAttribute('aria-label')).toBe('Ocultar')
  expect(toggle.textContent.trim()).toBe('')
})

test('hides the value again after reset and successful submission', async () => {
  document.body.innerHTML = markup()

  initPasswordFields(document)

  const form = query('form', HTMLFormElement)
  const input = query('#password', HTMLInputElement)
  const toggle = query('[data-ui-password-toggle]', HTMLButtonElement)

  toggle.click()
  form.reset()

  expect(input.type).toBe('password')
  expect(toggle.getAttribute('aria-pressed')).toBe('false')

  toggle.click()
  form.dataset.status = 'success'

  await Promise.resolve()

  expect(input.type).toBe('password')
  expect(toggle.getAttribute('aria-pressed')).toBe('false')
  expect(toggle.getAttribute('aria-label')).toBe('Show password')
})

test('keeps working with a legacy toggle that has no label span or icons', () => {
  document.body.innerHTML = `<div data-ui-password-field>
    <input id="legacy" type="password" />
    <button type="button" data-ui-password-toggle></button>
  </div>`

  initPasswordFields(document)

  const input = query('#legacy', HTMLInputElement)
  const toggle = query('[data-ui-password-toggle]', HTMLButtonElement)

  toggle.click()

  expect(input.type).toBe('text')
  expect(toggle.getAttribute('aria-label')).toBe('Hide password')
  expect(toggle.getAttribute('aria-pressed')).toBe('true')
  expect(toggle.childElementCount).toBe(0)
})
