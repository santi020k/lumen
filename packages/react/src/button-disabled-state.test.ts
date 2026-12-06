// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Button, type ButtonProps } from './components.js'

// The Button stylesheet's disabled selector; native buttons match it through `:disabled` alone.
const disabledButtonStyle = '.ui-button:disabled, .ui-button[aria-disabled="true"], .ui-button--disabled'

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => {
    await Promise.resolve()
    root.unmount()
  })
  container.remove()
  vi.unstubAllGlobals()
})

const render = async (props: ButtonProps): Promise<void> => {
  await act(async () => {
    await Promise.resolve()
    root.render(createElement(Button, props))
  })
}

const nativeButton = (): HTMLButtonElement => {
  const button = container.querySelector('button')

  if (!button) throw new Error('Expected native button')

  return button
}

test('a native button rendered disabled drops the disabled look when a script enables it', async () => {
  await render({ children: 'Save', disabled: true })

  const button = nativeButton()

  expect(button.disabled).toBe(true)
  expect(button.matches(disabledButtonStyle)).toBe(true)
  expect(button.classList.contains('ui-button--disabled')).toBe(false)

  button.disabled = false

  expect(button.matches(disabledButtonStyle)).toBe(false)
})

test('a native button rendered enabled takes the disabled look when a script disables it', async () => {
  await render({ children: 'Save', variant: 'secondary' })

  const button = nativeButton()

  expect(button.matches(disabledButtonStyle)).toBe(false)

  button.disabled = true

  expect(button.matches(disabledButtonStyle)).toBe(true)

  button.disabled = false

  expect(button.matches(disabledButtonStyle)).toBe(false)
})

test('disabled and loading prop changes restyle a native button without a disabled class', async () => {
  await render({ children: 'Save', disabled: true })
  await render({ children: 'Save', disabled: false })

  expect(nativeButton().matches(disabledButtonStyle)).toBe(false)

  await render({ children: 'Save', loading: true })

  const button = nativeButton()

  // Loading matches the disabled look through aria-disabled and keeps the button focusable.
  expect(button.matches(disabledButtonStyle)).toBe(true)
  expect(button.disabled).toBe(false)
  expect(button.classList.contains('ui-button--loading')).toBe(true)
  expect(button.classList.contains('ui-button--disabled')).toBe(false)
})

test('a slotted child keeps the disabled class because it has no native disabled state', async () => {
  await render({ asChild: true, children: createElement('a', { href: '/upload' }, 'Upload'), disabled: true })

  const link = container.querySelector('a')

  if (!link) throw new Error('Expected slotted link')

  expect(link.classList.contains('ui-button--disabled')).toBe(true)
  expect(link.matches(disabledButtonStyle)).toBe(true)

  await render({ asChild: true, children: createElement('a', { href: '/upload' }, 'Upload') })

  expect(link.classList.contains('ui-button--disabled')).toBe(false)
  expect(link.matches(disabledButtonStyle)).toBe(false)
})
