// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'

import { bindLumenLiquidButton } from './liquid-button.js'

test('waves start at the primary press and return to the center for keyboard input', () => {
  const button = document.createElement('button')
  vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 10, 200, 40))
  const cleanup = bindLumenLiquidButton(button)
  const press = () =>
    button.dispatchEvent(
      new PointerEvent('pointerdown', { clientX: 70, clientY: 40, isPrimary: true, cancelable: true })
    )

  expect(press()).toBe(true)
  expect(button.style.getPropertyValue('--ui-liquid-x')).toBe('25%')
  expect(button.style.getPropertyValue('--ui-liquid-y')).toBe('75%')
  button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true }))
  expect(button.style.getPropertyValue('--ui-liquid-x')).toBe('25%')
  expect(button.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', cancelable: true }))).toBe(true)
  expect(button.style.getPropertyValue('--ui-liquid-x')).toBe('')
  expect(button.hasAttribute('data-ui-liquid-press')).toBe(true)

  cleanup()
  press()
  expect(button.hasAttribute('data-ui-liquid-press')).toBe(false)
})

test('unavailable buttons, secondary presses and reduced motion skip the wave', () => {
  const button = document.createElement('button')
  const root = document.createElement('div')
  root.append(button)
  const cleanup = bindLumenLiquidButton(button)
  button.dispatchEvent(new PointerEvent('pointerdown', { button: 2, isPrimary: true }))
  expect(button.hasAttribute('data-ui-liquid-press')).toBe(false)
  button.dispatchEvent(new PointerEvent('pointerdown', { button: 0, isPrimary: false }))
  expect(button.hasAttribute('data-ui-liquid-press')).toBe(false)
  button.disabled = true
  button.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true }))
  expect(button.hasAttribute('data-ui-liquid-press')).toBe(false)
  button.disabled = false
  button.setAttribute('aria-disabled', 'true')
  button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
  expect(button.hasAttribute('data-ui-liquid-press')).toBe(false)
  button.removeAttribute('aria-disabled')
  root.dataset.uiMotion = 'reduce'
  button.dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true }))
  expect(button.hasAttribute('data-ui-liquid-press')).toBe(false)
  cleanup()
})
