// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { trackLumenPointerInput } from './pointer-input.js'

afterEach(() => {
  vi.restoreAllMocks()
})

test('reports whether the latest input was a pointer press or a key', () => {
  const current = document.implementation.createHTMLDocument('input')
  const pointer = trackLumenPointerInput(current)

  expect(pointer()).toBe(false)

  current.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))

  expect(pointer()).toBe(true)

  current.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Tab' }))

  expect(pointer()).toBe(false)
})

test('sees presses and keys that their targets stop from bubbling', () => {
  const current = document.implementation.createHTMLDocument('input')
  const button = current.createElement('button')

  const stop = (event: Event): void => {
    event.stopPropagation()
  }

  current.body.append(button)
  button.addEventListener('pointerdown', stop)
  button.addEventListener('keydown', stop)

  const pointer = trackLumenPointerInput(current)

  button.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))

  expect(pointer()).toBe(true)

  button.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }))

  expect(pointer()).toBe(false)
})

test('shares one pair of listeners and one state per document', () => {
  const first = document.implementation.createHTMLDocument('first')
  const second = document.implementation.createHTMLDocument('second')
  const listen = vi.spyOn(first, 'addEventListener')
  const one = trackLumenPointerInput(first)
  const two = trackLumenPointerInput(first)
  const other = trackLumenPointerInput(second)

  expect(listen).toHaveBeenCalledTimes(2)

  first.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))

  expect(one()).toBe(true)
  expect(two()).toBe(true)
  expect(other()).toBe(false)
})
