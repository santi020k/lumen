// @vitest-environment jsdom
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, expect, test, vi } from 'vitest'

import { clearComboboxes, initComboboxes } from './runtime/controllers/combobox.js'

// Vite rewrites a literal new URL('./…', import.meta.url) into a location-relative asset URL under jsdom.
const comboboxSource = join(dirname(fileURLToPath(import.meta.url)), 'components', 'Combobox.astro')

afterEach(() => {
  clearComboboxes()

  document.body.replaceChildren()
})

const fixture = () => {
  const form = document.createElement('form')

  form.innerHTML =
    '<fieldset><div data-ui-combobox><input role="combobox"><div role="listbox"><span role="option">Alpha</span><span role="option">Beta</span></div></div></fieldset>'

  document.body.append(form)

  const root = form.querySelector<HTMLElement>('[data-ui-combobox]')
  const input = form.querySelector('input')
  const list = form.querySelector<HTMLElement>('[role="listbox"]')
  const fieldset = form.querySelector('fieldset')

  if (!root || !input || !list || !fieldset) throw new Error('Missing combobox adoption fixture')

  return { form, root, input, list, fieldset }
}

const settle = async (): Promise<void> => {
  await new Promise<void>(resolve => setTimeout(resolve, 0))
}

test('only Astro comboboxes consume ArrowDown and Enter on a page with React and Elements controls', () => {
  const { input: astro } = fixture()
  const parts = '<input role="combobox"><div role="listbox" hidden><button role="option">Beta</button></div>'
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div data-ui-owner="react" data-ui-combobox>${parts}<select data-ui-combobox-value></select></div>
     <lumen-combobox data-ui-combobox>${parts}</lumen-combobox>`
  )
  initComboboxes(document)

  for (const input of document.querySelectorAll('input')) {
    input.focus()
    for (const key of ['ArrowDown', 'Enter']) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
      input.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(input === astro)
    }
    expect(input.value).toBe(input === astro ? 'Alpha' : '')
  }
})

test('reinitializing a mixed page releases a combobox now owned by another adapter', () => {
  const { input, list, root } = fixture()
  root.insertAdjacentHTML('beforeend', '<input type="hidden" data-ui-combobox-value value="Alpha">')
  fixture()
  initComboboxes(document)
  root.dataset.uiOwner = 'react'
  input.value = 'New draft'
  input.setAttribute('aria-expanded', 'true')
  list.hidden = false
  initComboboxes(document)
  expect(input.value).toBe('New draft')
  expect(input.getAttribute('aria-expanded')).toBe('true')
  expect(list.hidden).toBe(false)
  input.focus()
  const event = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
  input.dispatchEvent(event)
  expect(event.defaultPrevented).toBe(false)
})

test('adopted combobox initialization moves reset and disabled observers to its current document', async () => {
  const { form, input, list, fieldset } = fixture()
  const frame = document.createElement('iframe')

  document.body.append(frame)

  const destination = frame.contentDocument

  if (!destination) throw new Error('Missing combobox destination document')

  initComboboxes(document)

  destination.body.append(destination.adoptNode(form))

  initComboboxes(destination)

  const listener = vi.spyOn(input, 'addEventListener')

  initComboboxes(destination)

  expect(listener).not.toHaveBeenCalled()

  input.value = 'Beta'

  input.dispatchEvent(new Event('input'))

  expect(list.hidden).toBe(false)

  form.addEventListener(
    'reset',
    event => {
      event.preventDefault()
    },
    { once: true }
  )

  form.reset()

  await settle()

  expect(input.value).toBe('Beta')

  expect(list.hidden).toBe(false)

  form.reset()

  await settle()

  expect(input.value).toBe('')

  expect(list.hidden).toBe(true)

  input.dispatchEvent(new Event('focus'))

  expect(list.hidden).toBe(false)

  fieldset.disabled = true

  await settle()

  expect(list.hidden).toBe(true)
})

test('moving a connected combobox into a shadow root rebinds reset without changing documents', async () => {
  const { form, input, list } = fixture()
  const host = document.createElement('div')

  document.body.append(host)

  const shadow = host.attachShadow({ mode: 'open' })

  initComboboxes(document)

  shadow.append(form)

  initComboboxes(shadow)

  input.value = 'Beta'

  input.dispatchEvent(new Event('input'))

  expect(list.hidden).toBe(false)

  form.reset()

  await settle()

  expect(input.value).toBe('')

  expect(list.hidden).toBe(true)
})

test('select mode renders the label in the field and the value in a hidden input', async () => {
  const source = await readFile(comboboxSource, 'utf8')

  expect(source).toContain('const mode = resolveLumenComboboxMode(modeProp)')
  expect(source).toContain('data-ui-combobox-value')
  expect(source).toContain('type="hidden"')
  expect(source).toContain('autocomplete="off"')
  expect(source).toContain('value={selectText}')
  expect(source).toContain('value={selectValue}')
})

test('the runtime enhances select mode: a choice writes the hidden value and shows its label', () => {
  const form = document.createElement('form')

  form.innerHTML = `<div data-ui-combobox data-mode="select">
    <input role="combobox" autocomplete="off" value="Colombia">
    <input type="hidden" data-ui-combobox-value name="country" value="co">
    <div role="listbox" hidden>
      <button type="button" role="option" data-value="co">Colombia</button>
      <button type="button" role="option" data-value="jp">Japan</button>
    </div>
  </div>`

  document.body.append(form)

  const input = form.querySelector<HTMLInputElement>('input[role="combobox"]')
  const japan = form.querySelector<HTMLElement>('[data-value="jp"]')

  if (!input || !japan) throw new Error('Missing select-mode combobox fixture')

  initComboboxes(document)

  input.focus()

  input.value = 'jap'

  input.dispatchEvent(new Event('input', { bubbles: true }))

  japan.click()

  expect(new FormData(form).get('country')).toBe('jp')
  expect(input.value).toBe('Japan')
})

test('select mode submits only while the field is enabled, including an initially disabled field', async () => {
  const form = document.createElement('form')

  form.innerHTML = `<div data-ui-combobox data-mode="select">
    <input role="combobox" disabled value="Colombia">
    <input type="hidden" data-ui-combobox-value name="country" disabled value="co">
    <div role="listbox" hidden>
      <button type="button" role="option" data-value="co">Colombia</button>
    </div>
  </div>`

  document.body.append(form)
  const input = form.querySelector<HTMLInputElement>('input[role="combobox"]')

  if (!input) throw new Error('Missing select-mode combobox input')

  initComboboxes(document)
  expect(new FormData(form).has('country')).toBe(false)

  input.disabled = false
  await settle()
  expect(new FormData(form).get('country')).toBe('co')

  input.disabled = true
  await settle()
  expect(new FormData(form).has('country')).toBe(false)

  input.disabled = false
  input.readOnly = true
  await settle()
  expect(new FormData(form).get('country')).toBe('co')
})

test('clearLabel renders a hidden clear button and emptyMessage an empty status', async () => {
  const source = await readFile(comboboxSource, 'utf8')

  expect(source).toContain('const clearName = clearLabel?.trim() ? clearLabel : undefined')
  expect(source).toContain('data-ui-combobox-clear')
  expect(source).toContain("renderLumenIconDataSvg(X, { className: 'ui-combobox__clear-icon' })")
  expect(source).toContain('data-message={message}')
  expect(source).toContain('data-ui-combobox-empty')
  expect(source).toContain('data-ui-combobox-status')
  expect(source).not.toContain('@santi020k/lumen-core/icon-data')
})

test('the runtime shows the clear button and the no-match status', () => {
  document.body.innerHTML = `<div data-ui-combobox>
    <input role="combobox" value="Colombia">
    <button aria-label="Clear country" data-ui-combobox-clear hidden type="button"></button>
    <div role="listbox" hidden>
      <button type="button" role="option" data-value="Colombia">Colombia</button>
    </div>
    <div data-message="No countries match" data-state="closed" data-ui-combobox-empty role="status"></div>
  </div>`

  const input = document.querySelector<HTMLInputElement>('input[role="combobox"]')
  const clear = document.querySelector<HTMLButtonElement>('[data-ui-combobox-clear]')
  const status = document.querySelector<HTMLElement>('[data-ui-combobox-empty]')

  if (!input || !clear || !status) throw new Error('Missing combobox parts fixture')

  initComboboxes(document)

  expect(clear.hidden).toBe(false)

  input.focus()

  input.value = 'zzz'

  input.dispatchEvent(new Event('input', { bubbles: true }))

  expect(status.textContent).toBe('No countries match')

  clear.click()

  expect(input.value).toBe('')
  expect(clear.hidden).toBe(true)
  expect(status.textContent).toBe('')
})
