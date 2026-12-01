// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { PasswordField } from './components.js'

let container: HTMLDivElement
let root: ReturnType<typeof createRoot>

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
  vi.unstubAllGlobals()
})

const query = <Target extends Element>(selector: string, type: new () => Target): Target => {
  const element = container.querySelector(selector)

  if (!(element instanceof type)) throw new Error(`Expected ${selector} to match ${type.name}`)

  return element
}

const icon = (state: 'hide' | 'show'): HTMLElement => query(`[data-ui-password-icon="${state}"]`, HTMLElement)

test('renders an icon-only toggle with eye and eye-off icons instead of a text label', () => {
  const markup = renderToStaticMarkup(<PasswordField id="password" name="password" />)

  expect(markup).toContain('aria-label="Show password"')
  expect(markup).toContain('aria-pressed="false"')
  expect(markup).toContain('data-ui-password-icon="show"')
  expect(markup).toContain('data-ui-password-icon="hide"')
  expect(markup).toContain('lucide-eye"')
  expect(markup).toContain('lucide-eye-off"')
  expect(markup).not.toContain('>Show<')
  expect(markup).not.toContain('>Hide<')
  expect(markup).not.toContain('data-ui-password-toggle-label')
})

test('switches the accessible name and pressed state while keeping both icons mounted', async () => {
  act(() => {
    root.render(<PasswordField id="password" name="password" />)
  })

  const input = query('#password', HTMLInputElement)
  const toggle = query('[data-ui-password-toggle]', HTMLButtonElement)

  expect(toggle.getAttribute('aria-controls')).toBe('password')
  expect(toggle.getAttribute('aria-label')).toBe('Show password')
  expect(toggle.getAttribute('aria-pressed')).toBe('false')
  expect(toggle.textContent).toBe('')

  for (const state of ['show', 'hide'] as const) {
    const element = icon(state)

    expect(element.className).toBe('ui-password-field__icon')
    expect(element.getAttribute('aria-hidden')).toBe('true')
    expect(element.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  }

  await act(async () => {
    toggle.click()
    await Promise.resolve()
  })

  expect(input.type).toBe('text')
  expect(document.activeElement).toBe(input)
  expect(toggle.getAttribute('aria-label')).toBe('Hide password')
  expect(toggle.getAttribute('aria-pressed')).toBe('true')
  expect(icon('show').querySelector('svg')).not.toBeNull()
  expect(icon('hide').querySelector('svg')).not.toBeNull()

  await act(async () => {
    toggle.click()
    await Promise.resolve()
  })

  expect(input.type).toBe('password')
  expect(toggle.getAttribute('aria-label')).toBe('Show password')
  expect(toggle.getAttribute('aria-pressed')).toBe('false')
})

test('uses localized show and hide labels as the toggle accessible name', async () => {
  act(() => {
    root.render(<PasswordField hideLabel="Ocultar" id="password" showLabel="Mostrar" />)
  })

  const toggle = query('[data-ui-password-toggle]', HTMLButtonElement)

  expect(toggle.getAttribute('aria-label')).toBe('Mostrar')

  await act(async () => {
    toggle.click()
    await Promise.resolve()
  })

  expect(toggle.getAttribute('aria-label')).toBe('Ocultar')
  expect(toggle.textContent).toBe('')
})
