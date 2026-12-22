import { beforeAll, describe, expect, test as it, test, vi } from 'vitest'

import { defineLumenBadge, LumenBadgeElement } from './components/badge.js'
import { defineLumenButton, LumenButtonElement } from './components/button.js'
import { defineLumenCard, LumenCardElement } from './components/card.js'
import { defineLumenCombobox, LumenComboboxElement } from './components/combobox.js'
import {
  defineLumenFoundations,
  LumenCardContentElement,
  LumenContainerElement,
  LumenGridElement,
  LumenStackElement,
  LumenVisuallyHiddenElement
} from './components/foundations.js'
import {
  LumenBadgeElement as CatalogBadgeElement,
  LumenButtonElement as CatalogButtonElement,
  LumenCardContentElement as CatalogCardContentElement,
  LumenCardElement as CatalogCardElement,
  LumenComboboxElement as CatalogComboboxElement,
  LumenContainerElement as CatalogContainerElement,
  LumenGridElement as CatalogGridElement,
  LumenStackElement as CatalogStackElement,
  LumenVisuallyHiddenElement as CatalogVisuallyHiddenElement,
  LumenElement
} from './define.js'

beforeAll(() => {
  defineLumenBadge()
  defineLumenButton()
  defineLumenCard()
  defineLumenCombobox()
  defineLumenFoundations()
})

describe('granular element entrypoints', () => {
  it('reuse the exact constructors exposed by the complete catalog', () => {
    expect(LumenBadgeElement).toBe(CatalogBadgeElement)
    expect(LumenButtonElement).toBe(CatalogButtonElement)
    expect(LumenCardElement).toBe(CatalogCardElement)
    expect(LumenComboboxElement).toBe(CatalogComboboxElement)
    expect(LumenCardContentElement).toBe(CatalogCardContentElement)
    expect(LumenContainerElement).toBe(CatalogContainerElement)
    expect(LumenGridElement).toBe(CatalogGridElement)
    expect(LumenStackElement).toBe(CatalogStackElement)
    expect(LumenVisuallyHiddenElement).toBe(CatalogVisuallyHiddenElement)
  })

  it('register independently and remain idempotent', () => {
    const constructors = new Map<string, CustomElementConstructor>()
    const registry = {
      define: vi.fn((name: string, elementConstructor: CustomElementConstructor) => {
        constructors.set(name, elementConstructor)
      }),
      get: vi.fn((name: string) => constructors.get(name))
    }

    defineLumenBadge(registry)
    defineLumenButton(registry)
    defineLumenCard(registry)
    defineLumenCard(registry)
    defineLumenCombobox(registry)
    defineLumenFoundations(registry)

    expect([...constructors.keys()]).toEqual([
      'lumen-badge',
      'lumen-button',
      'lumen-card',
      'lumen-combobox',
      'lumen-card-content',
      'lumen-card-description',
      'lumen-card-footer',
      'lumen-card-header',
      'lumen-card-title',
      'lumen-container',
      'lumen-direction',
      'lumen-grid',
      'lumen-label',
      'lumen-separator',
      'lumen-skeleton',
      'lumen-spinner',
      'lumen-stack',
      'lumen-typography',
      'lumen-visually-hidden'
    ])
    expect(registry.define).toHaveBeenCalledTimes(19)
  })

  it('applies defaults and responds to styling attributes', () => {
    const badge = document.createElement('lumen-badge')
    const button = document.createElement('lumen-button')
    const card = document.createElement('lumen-card')

    document.body.append(badge, button, card)

    expect(badge).toBeInstanceOf(LumenElement)
    expect(button).toBeInstanceOf(LumenElement)
    expect(card).toBeInstanceOf(LumenElement)
    expect(badge.className).toBe('ui-badge ui-badge--default')
    expect(button.className).toBe('ui-button ui-button--default ui-button--default-size')
    expect(button.getAttribute('role')).toBe('button')
    expect(card.className).toBe('ui-card ui-card--comfortable')

    badge.setAttribute('variant', 'success')
    button.setAttribute('loading', '')
    card.setAttribute('glass', 'strong')

    expect(badge.className).toBe('ui-badge ui-badge--success')
    expect(button.className).toContain('ui-button--loading')
    expect(card.className).toBe('ui-card ui-card--comfortable ui-card--glass ui-glass-strong')
  })
})

test('combobox binds late children, replaces controls and stops binding when disconnected', async () => {
  const root = document.createElement('lumen-combobox')

  document.body.append(root)
  const markup = '<input role="combobox"><div role="listbox"><button type="button" role="option">Astro</button></div>'

  root.innerHTML = markup
  await Promise.resolve()
  const input = root.querySelector('input')

  if (!input) throw new Error('Expected input')

  input.focus()
  expect(input.getAttribute('aria-expanded')).toBe('true')
  root.innerHTML = markup
  await Promise.resolve()
  const replacement = root.querySelector('input')

  if (!replacement) throw new Error('Expected replacement input')

  replacement.focus()
  expect(replacement.getAttribute('aria-expanded')).toBe('true')
  input.dispatchEvent(new Event('focus'))
  expect(input.getAttribute('aria-expanded')).toBe('false')
  root.remove()
  root.innerHTML = markup
  await Promise.resolve()
  expect(root.querySelector('input')?.hasAttribute('aria-controls')).toBe(false)
  document.body.append(root)
  root.querySelector('input')?.focus()
  expect(root.querySelector('input')?.getAttribute('aria-expanded')).toBe('true')
  root.remove()
})

test('combobox switches to select mode when a hidden value input joins it', async () => {
  const root = document.createElement('lumen-combobox')

  document.body.append(root)
  root.innerHTML =
    '<input role="combobox"><div role="listbox"><button type="button" role="option" data-value="co">Colombia</button><button type="button" role="option" data-value="jp">Japan</button></div>'
  await Promise.resolve()
  root.insertAdjacentHTML('beforeend', '<input type="hidden" data-ui-combobox-value name="country" value="jp">')
  await Promise.resolve()
  const input = root.querySelector<HTMLInputElement>('input[role="combobox"]')
  const hidden = root.querySelector<HTMLInputElement>('input[type="hidden"]')
  const colombia = root.querySelector<HTMLElement>('[data-value="co"]')

  if (!input || !hidden || !colombia) throw new Error('Expected select-mode combobox parts')

  expect(input.value).toBe('Japan')
  input.focus()
  colombia.click()
  expect(hidden.value).toBe('co')
  expect(input.value).toBe('Colombia')
  root.remove()
})

test('combobox keeps the original reset value across rebinds until the hidden input changes', async () => {
  const form = document.createElement('form')
  const root = document.createElement('lumen-combobox')

  root.innerHTML = `<input role="combobox">
    <input type="hidden" name="country" data-ui-combobox-value value="co">
    <div role="listbox">
      <button type="button" role="option" data-value="co">Colombia</button>
      <button type="button" role="option" data-value="jp">Japan</button>
    </div>`
  form.append(root)
  document.body.append(form)
  const input = root.querySelector<HTMLInputElement>('input[role="combobox"]')
  const hidden = root.querySelector<HTMLInputElement>('input[type="hidden"]')
  const japan = root.querySelector<HTMLElement>('[data-value="jp"]')

  if (!input || !hidden || !japan) throw new Error('Expected select-mode combobox parts')

  input.focus()
  japan.click()
  expect(hidden.value).toBe('jp')
  input.insertAdjacentHTML('afterend', '<button data-ui-combobox-clear type="button">Clear</button>')
  await Promise.resolve()
  expect(input.value).toBe('Japan')
  form.reset()
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(hidden.value).toBe('co')
  expect(input.value).toBe('Colombia')

  const replacement = document.createElement('input')

  replacement.type = 'hidden'
  replacement.dataset.uiComboboxValue = ''
  replacement.value = 'jp'
  hidden.replaceWith(replacement)
  await Promise.resolve()
  replacement.value = 'co'
  form.reset()
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(replacement.value).toBe('jp')
  expect(input.value).toBe('Japan')
  form.remove()
})

test('combobox shows a clear button that joins late and fills its no-match status', async () => {
  const root = document.createElement('lumen-combobox')

  document.body.append(root)
  root.innerHTML =
    '<input role="combobox" value="Colombia"><div role="listbox"><button type="button" role="option">Colombia</button></div><div data-message="No countries match" data-ui-combobox-empty role="status"></div>'
  await Promise.resolve()
  root
    .querySelector('input')
    ?.insertAdjacentHTML(
      'afterend',
      '<button aria-label="Clear country" data-ui-combobox-clear hidden type="button"></button>'
    )
  await Promise.resolve()
  const input = root.querySelector<HTMLInputElement>('input[role="combobox"]')
  const clear = root.querySelector<HTMLButtonElement>('[data-ui-combobox-clear]')
  const status = root.querySelector<HTMLElement>('[data-ui-combobox-empty]')

  if (!input || !clear || !status) throw new Error('Expected combobox clear and status parts')

  expect(clear.hidden).toBe(false)
  input.focus()
  input.value = 'zzz'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  expect(status.textContent).toBe('No countries match')
  clear.click()
  expect(input.value).toBe('')
  expect(clear.hidden).toBe(true)
  expect(status.textContent).toBe('')
  root.remove()
})

test('visually-hidden applies focusable modifier class from attribute', () => {
  const hidden = document.createElement('lumen-visually-hidden')

  document.body.append(hidden)
  expect(hidden.className).toBe('ui-visually-hidden')

  hidden.setAttribute('focusable', '')
  expect(hidden.className).toBe('ui-visually-hidden ui-visually-hidden--focusable')

  hidden.setAttribute('focusable', 'false')
  expect(hidden.className).toBe('ui-visually-hidden')
  hidden.remove()
})
