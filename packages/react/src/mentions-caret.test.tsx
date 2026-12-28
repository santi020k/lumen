// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Mentions } from './components.js'

let container: HTMLDivElement
let root: Root

const run = async (action: () => void) => {
  await act(async () => {
    action()
    await new Promise(resolve => setTimeout(resolve, 0))
  })
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(async () => {
  await run(() => {
    root.unmount()
  })
  container.remove()
  vi.unstubAllGlobals()
})

const render = async (): Promise<HTMLTextAreaElement> => {
  await run(() => {
    root.render(<Mentions options={['anna', 'zoe']} />)
  })

  const input = container.querySelector('textarea')

  if (!input) throw new Error('Missing mentions input')

  input.focus()

  return input
}

const type = (input: HTMLTextAreaElement, value: string) => {
  Reflect.set(HTMLTextAreaElement.prototype, 'value', value, input)
  input.setSelectionRange(value.length, value.length)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

const moveCaret = (input: HTMLTextAreaElement, position: number) => {
  input.setSelectionRange(position, position)
  input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 'ArrowLeft' }))
  input.dispatchEvent(new Event('selectionchange', { bubbles: true }))
  document.dispatchEvent(new Event('selectionchange'))
}

const pressEnter = (input: HTMLTextAreaElement): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter' })

  input.dispatchEvent(event)

  return event
}

test('Mentions closes when the caret leaves the mention and lets Enter through', async () => {
  const input = await render()

  await run(() => {
    type(input, 'hi @a')
  })
  expect(input.getAttribute('aria-expanded')).toBe('true')

  await run(() => {
    moveCaret(input, 2)
  })
  expect(input.getAttribute('aria-expanded')).toBe('false')

  let enter: KeyboardEvent | undefined

  await run(() => {
    enter = pressEnter(input)
  })
  expect(enter?.defaultPrevented).toBe(false)
  expect(input.value).toBe('hi @a')
})

test('Mentions refilters for the mention under the moved caret', async () => {
  const input = await render()

  await run(() => {
    type(input, '@an @z')
  })
  expect(container.querySelector('[data-value="zoe"]')).not.toBeNull()

  await run(() => {
    moveCaret(input, 3)
  })
  expect(container.querySelector('[data-value="zoe"]')).toBeNull()
  expect(container.querySelector('[data-value="anna"]')).not.toBeNull()

  await run(() => {
    pressEnter(input)
  })
  expect(input.value).toBe('@anna  @z')
})

test('Mentions does not swallow Enter when the caret moved before the list refreshed', async () => {
  const input = await render()

  await run(() => {
    type(input, 'x @a')
  })
  input.setSelectionRange(1, 1)

  let enter: KeyboardEvent | undefined

  await run(() => {
    enter = pressEnter(input)
  })
  expect(enter?.defaultPrevented).toBe(false)
  expect(input.value).toBe('x @a')
  expect(input.getAttribute('aria-expanded')).toBe('false')
})
