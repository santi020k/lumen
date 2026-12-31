import { afterEach, beforeAll, expect, test, vi } from 'vitest'

import { defineLumenElements } from './define.js'

beforeAll(() => {
  defineLumenElements()
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const reducedMotion = (): void => {
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }))
}

test('lumen-animated-number odometer renders reels, one readable copy, and the scene duration', () => {
  reducedMotion()

  document.body.innerHTML =
    '<lumen-animated-number locale="en-US" value="2026" variant="odometer"></lumen-animated-number>'

  const root = document.querySelector<HTMLElement>('lumen-animated-number')

  if (!root) throw new Error('Expected lumen-animated-number')

  expect(root.getAttribute('duration')).toBe('scene')
  expect(root.classList).toContain('ui-animated-number--odometer')
  expect(root.dataset.variant).toBe('odometer')
  expect(root.hasAttribute('aria-label')).toBe(false)
  expect(root.querySelector('.ui-sr-only')?.textContent).toBe('2,026')
  expect(
    [...root.querySelectorAll<HTMLElement>('.ui-animated-number__digit')].map(digit =>
      digit.style.getPropertyValue('--ui-odometer-digit')
    )
  ).toEqual(['2', '0', '2', '6'])
  expect(root.classList).toContain('is-revealed')
})

test('switching back to count drops the odometer markup and variant hook', () => {
  reducedMotion()

  document.body.innerHTML =
    '<lumen-animated-number locale="en-US" value="12" variant="odometer"></lumen-animated-number>'

  const root = document.querySelector<HTMLElement>('lumen-animated-number')

  if (!root) throw new Error('Expected lumen-animated-number')

  root.setAttribute('variant', 'count')

  expect(root.hasAttribute('data-variant')).toBe(false)
  expect(root.classList).not.toContain('ui-animated-number--odometer')
  expect(root.querySelector('.ui-animated-number__digit')).toBeNull()
  expect(root.textContent).toBe('12')
})

test('grouping="false" drops the thousands separator', () => {
  reducedMotion()

  document.body.innerHTML =
    '<lumen-animated-number grouping="false" locale="en-US" value="2026" variant="odometer"></lumen-animated-number>'

  expect(document.querySelector('lumen-animated-number .ui-sr-only')?.textContent).toBe('2026')
})

test('a pending count settles on the latest value when its ancestor pauses motion', async () => {
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }))
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe = vi.fn()
      disconnect = vi.fn()
    }
  )
  document.body.innerHTML = '<div><lumen-animated-number locale="en-US" value="100"></lumen-animated-number></div>'
  const number = document.querySelector('lumen-animated-number')
  if (!number?.parentElement) throw new Error('Expected a count fixture')
  number.setAttribute('value', '1234')
  expect(number.textContent).toBe('0')
  number.parentElement.dataset.uiMotion = 'reduce'
  await Promise.resolve()
  expect(number.textContent).toBe('1,234')
  expect(number.getAttribute('aria-label')).toBe('1,234')
})
