// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { SplitText, type SplitTextProps } from './split-text.js'

const observed: Element[] = []
let root: Root | undefined

const stubBrowser = (reduced: boolean): void => {
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: reduced }))

  vi.stubGlobal(
    'IntersectionObserver',
    class implements IntersectionObserver {
      root = null
      rootMargin = '0px'
      scrollMargin = '0px'
      thresholds = [0]
      disconnect = vi.fn<() => void>()
      observe = (element: Element): void => {
        observed.push(element)
      }

      unobserve = vi.fn<(element: Element) => void>()
      takeRecords = (): IntersectionObserverEntry[] => []
    }
  )
}

const mount = (props: SplitTextProps): HTMLElement => {
  const container = document.createElement('div')

  document.body.append(container)

  root = createRoot(container)

  act(() => {
    root?.render(createElement(SplitText, props))
  })

  const element = container.querySelector<HTMLElement>('[data-ui-split-text]')

  if (!element) throw new Error('Expected split text')

  return element
}

beforeEach(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)
  observed.length = 0
})

afterEach(() => {
  act(() => {
    root?.unmount()
  })
  root = undefined
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

test('renders one accessible copy and aria-hidden masked words', () => {
  const html = renderToStaticMarkup(createElement(SplitText, { as: 'h2', text: 'Ship  calm', trigger: 'load' }))
  const host = document.createElement('div')

  host.innerHTML = html

  const element = host.querySelector('h2')

  expect(element?.dataset.trigger).toBe('load')
  expect(element?.querySelector('.ui-split-text__label')?.textContent).toBe('Ship  calm')
  expect(element?.querySelector('.ui-split-text__visual')?.getAttribute('aria-hidden')).toBe('true')
  expect(element?.querySelector('.ui-split-text__visual')?.textContent).toBe('')
  expect(element?.textContent).toBe('Ship  calm')
  expect(
    [...host.querySelectorAll<HTMLElement>('[data-ui-split-value]')].map(item => item.dataset.uiSplitValue).join('')
  ).toBe('Ship  calm')
  expect(
    [...host.querySelectorAll<HTMLElement>('.ui-split-text__item')].map(item =>
      item.style.getPropertyValue('--ui-split-index')
    )
  ).toEqual(['0', '1'])
  expect(host.querySelectorAll('.ui-split-text__mask .ui-split-text__item')).toHaveLength(2)
})

test('continues the stagger from offset when splitting characters', () => {
  stubBrowser(false)

  const element = mount({ by: 'char', offset: 3, stagger: 25, text: 'Hi', trigger: 'none' })

  expect(
    [...element.querySelectorAll<HTMLElement>('.ui-split-text__item')].map(item =>
      item.style.getPropertyValue('--ui-split-index')
    )
  ).toEqual(['3', '4'])
  expect(element.style.getPropertyValue('--ui-split-stagger')).toBe('25ms')
  expect(element.dataset.uiScrollRevealBound).toBeUndefined()
})

test('binds the visible trigger to the shared reveal controller', () => {
  stubBrowser(false)

  const element = mount({ text: 'Ship calm' })

  expect(element.dataset.trigger).toBe('visible')
  expect(element.dataset.uiScrollRevealBound).toBe('true')
  expect(observed).toContain(element)
})

test('shows the text immediately with reduced motion', () => {
  stubBrowser(true)

  const element = mount({ text: 'Ship calm', trigger: 'visible' })

  expect(element.classList.contains('is-revealed')).toBe(true)
  expect(element.dataset.uiScrollRevealBound).toBeUndefined()
})

test('renders empty text instead of "undefined" when a JavaScript caller omits text', () => {
  const props: SplitTextProps = { text: 'placeholder', trigger: 'none' }

  // Simulate an untyped caller that leaves the required prop out.
  Reflect.deleteProperty(props, 'text')

  const markup = renderToStaticMarkup(createElement(SplitText, props))

  expect(markup).not.toContain('undefined')
  expect(markup).toContain('<span class="ui-sr-only ui-split-text__label"></span>')
})

test('writes the last stagger index and an optional maxDelay for the capped step', () => {
  const html = renderToStaticMarkup(
    createElement(SplitText, { by: 'char', maxDelay: 500, stagger: 20, text: 'Lumen', trigger: 'load' })
  )
  const host = document.createElement('div')

  host.innerHTML = html

  const element = host.querySelector<HTMLElement>('[data-ui-split-text]')

  expect(element?.style.getPropertyValue('--ui-split-stagger')).toBe('20ms')
  expect(element?.style.getPropertyValue('--ui-split-last')).toBe('4')
  expect(element?.style.getPropertyValue('--ui-split-max-delay')).toBe('500ms')
})

test('line mode groups the rendered words by line after mount', () => {
  stubBrowser(false)

  // jsdom lays every word out at the origin, so all of them share the first line.
  const element = mount({ by: 'line', offset: 2, text: 'Ship calm interfaces', trigger: 'load' })

  expect(element.dataset.by).toBe('line')
  expect(
    [...element.querySelectorAll<HTMLElement>('.ui-split-text__item')].map(item =>
      item.style.getPropertyValue('--ui-split-index')
    )
  ).toEqual(['2', '2', '2'])
  expect(element.style.getPropertyValue('--ui-split-last')).toBe('2')
})
