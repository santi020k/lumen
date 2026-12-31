// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { expect, test, vi } from 'vitest'

import { AnimatedNumber } from './components.js'

const render = (markup: string): HTMLElement => {
  const host = document.createElement('div')

  host.innerHTML = markup

  const root = host.firstElementChild

  if (!(root instanceof HTMLElement)) throw new Error('Expected an animated number')

  return root
}

test('odometer renders one readable copy and decorative reels on the scene duration', () => {
  const props = { locale: 'en-US', suffix: '+', value: 1204, variant: 'odometer' } as const
  const root = render(renderToStaticMarkup(createElement(AnimatedNumber, props)))

  expect(root.className).toBe('ui-animated-number ui-animated-number--odometer ui-motion-duration-scene')
  expect(root.dataset.variant).toBe('odometer')
  expect(root.querySelector('.ui-sr-only')?.textContent).toBe('1,204+')

  const output = root.querySelector('[data-ui-animated-number-output]')

  expect(output?.getAttribute('aria-hidden')).toBe('true')

  const digits = [...root.querySelectorAll<HTMLElement>('.ui-animated-number__digit')]

  expect(digits.map(digit => digit.style.getPropertyValue('--ui-odometer-digit'))).toEqual(['1', '2', '0', '4'])
  expect(digits.map(digit => digit.style.getPropertyValue('--ui-odometer-index'))).toEqual(['0', '1', '2', '3'])
  expect(digits[0]?.querySelector('.ui-animated-number__placeholder')?.textContent).toBe('1')
  // The reel is generated content, so the page text holds each digit once.
  expect(digits[0]?.querySelector('.ui-animated-number__reel')?.textContent).toBe('')
  expect(output?.textContent).toBe('1,204+')
})

test('count stays the default, and an explicit duration wins for the odometer', () => {
  const count = render(renderToStaticMarkup(createElement(AnimatedNumber, { locale: 'en-US', value: 12 })))

  expect(count.className).toBe('ui-animated-number ui-motion-duration-slow')
  expect(count.hasAttribute('data-variant')).toBe(false)
  expect(count.querySelector('.ui-animated-number__digit')).toBeNull()

  const fastProps = { duration: 'fast', value: 12, variant: 'odometer' } as const
  const fast = render(renderToStaticMarkup(createElement(AnimatedNumber, fastProps)))

  expect(fast.className).toContain('ui-motion-duration-fast')
})

test('grouping can be turned off for years', () => {
  const props = { grouping: false, locale: 'en-US', value: 2026, variant: 'odometer' } as const
  const year = render(renderToStaticMarkup(createElement(AnimatedNumber, props)))

  expect(year.querySelector('.ui-sr-only')?.textContent).toBe('2026')
})

test('a client render binds the reveal controller and leaves the reels to CSS', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }))

  const container = document.createElement('div')

  document.body.append(container)

  const root = createRoot(container)

  act(() => {
    root.render(createElement(AnimatedNumber, { locale: 'en-US', value: 2026, variant: 'odometer' }))
  })

  const number = container.querySelector<HTMLElement>('[data-ui-animated-number]')

  // jsdom has no IntersectionObserver, so the shared controller reveals at once.
  expect(number?.classList.contains('is-revealed')).toBe(true)
  expect(number?.querySelector('[data-ui-animated-number-output]')?.textContent).toBe('2,026')

  const restyled = { className: 'stat', locale: 'en-US', value: 2026, variant: 'odometer' } as const

  act(() => {
    root.render(createElement(AnimatedNumber, restyled))
  })

  expect(number?.classList.contains('stat')).toBe(true)
  expect(number?.classList.contains('is-revealed')).toBe(true)

  act(() => {
    root.unmount()
  })

  container.remove()
  vi.unstubAllGlobals()
})

test('a paused count keeps its formatted value and leaves no observer when replaced with reels', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }))
  const observe = vi.fn()
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe = observe
      disconnect = vi.fn()
    }
  )
  const scope = document.createElement('div')
  scope.dataset.uiMotion = 'reduce'
  document.body.append(scope)
  const root = createRoot(scope)
  try {
    act(() => {
      root.render(createElement(AnimatedNumber, { locale: 'en-US', value: 1234 }))
    })
    expect(scope.querySelector('[data-ui-animated-number-output]')?.textContent).toBe('1,234')
    expect(observe).not.toHaveBeenCalled()
    act(() => {
      root.render(createElement(AnimatedNumber, { locale: 'en-US', value: 1234, variant: 'odometer' }))
    })
    expect(scope.querySelectorAll('.ui-animated-number__digit')).toHaveLength(4)
  } finally {
    act(() => {
      root.unmount()
    })
    scope.remove()
    vi.unstubAllGlobals()
  }
})
