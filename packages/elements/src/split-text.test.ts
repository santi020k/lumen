import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'

import { defineLumenElements, LumenSplitTextElement } from './define.js'

const observed: Element[] = []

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

const render = (html: string): HTMLElement => {
  document.body.innerHTML = html

  const element = document.querySelector<HTMLElement>('lumen-split-text')

  if (!element) throw new Error('Expected lumen-split-text')

  return element
}

const indexes = (element: HTMLElement): string[] =>
  [...element.querySelectorAll<HTMLElement>('.ui-split-text__item')].map(item =>
    item.style.getPropertyValue('--ui-split-index')
  )

beforeAll(() => {
  defineLumenElements()
})

beforeEach(() => {
  observed.length = 0
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

test('upgrades initial text into one accessible copy and aria-hidden masks', () => {
  stubBrowser(false)

  const element = render('<h2><lumen-split-text trigger="load">Ship calm</lumen-split-text></h2>')

  expect(element).toBeInstanceOf(LumenSplitTextElement)
  expect(element.classList.contains('ui-split-text')).toBe(true)
  expect(element.dataset.trigger).toBe('load')
  expect(element.querySelector('.ui-split-text__label')?.textContent).toBe('Ship calm')
  expect(element.querySelector('.ui-split-text__visual')?.getAttribute('aria-hidden')).toBe('true')
  expect(element.querySelector('.ui-split-text__visual')?.textContent).toBe('')
  expect(element.textContent).toBe('Ship calm')
  expect(
    [...element.querySelectorAll<HTMLElement>('[data-ui-split-value]')].map(item => item.dataset.uiSplitValue).join('')
  ).toBe('Ship calm')
  expect(indexes(element)).toEqual(['0', '1'])
  expect(element.dataset.uiScrollRevealBound).toBeUndefined()
})

test('re-renders from attributes and continues the stagger from offset', () => {
  stubBrowser(false)

  const element = render(
    '<lumen-split-text by="char" offset="2" stagger="30" text="Hi" trigger="none"></lumen-split-text>'
  )

  expect(indexes(element)).toEqual(['2', '3'])
  expect(element.style.getPropertyValue('--ui-split-stagger')).toBe('30ms')

  element.setAttribute('text', 'Hey')

  expect(indexes(element)).toEqual(['2', '3', '4'])
  expect(element.querySelector('.ui-split-text__label')?.textContent).toBe('Hey')
})

test('binds the visible trigger and reveals immediately with reduced motion', () => {
  stubBrowser(false)

  const visible = render('<lumen-split-text text="Ship calm"></lumen-split-text>')

  expect(visible.dataset.trigger).toBe('visible')
  expect(visible.dataset.uiScrollRevealBound).toBe('true')
  expect(observed).toContain(visible)

  stubBrowser(true)

  const reduced = render('<lumen-split-text text="Ship calm"></lumen-split-text>')

  expect(reduced.classList.contains('is-revealed')).toBe(true)
  expect(reduced.dataset.uiScrollRevealBound).toBeUndefined()
})

test('splits text content that arrives after the element connects', async () => {
  const element = document.createElement('lumen-split-text')

  element.setAttribute('trigger', 'none')

  document.body.append(element)

  expect(element.childNodes).toHaveLength(0)

  element.textContent = 'Ship calm'

  await Promise.resolve()

  expect(element.querySelector('.ui-split-text__label')?.textContent).toBe('Ship calm')
  expect(element.querySelector('.ui-split-text__visual')?.textContent).toBe('')
  expect(element.textContent).toBe('Ship calm')

  element.setAttribute('by', 'char')

  expect(element.querySelector('.ui-split-text__label')?.textContent).toBe('Ship calm')

  const appended = document.createElement('lumen-split-text')

  appended.setAttribute('trigger', 'none')

  document.body.append(appended)

  appended.append('Late ', 'words')

  await Promise.resolve()

  expect(appended.querySelector('.ui-split-text__label')?.textContent).toBe('Late words')
})

test('falls back to the authored text when the text attribute is removed', () => {
  const element = render('<lumen-split-text text="Hello world" trigger="none">Authored</lumen-split-text>')

  expect(element.querySelector('.ui-split-text__label')?.textContent).toBe('Hello world')

  element.removeAttribute('text')

  expect(element.querySelector('.ui-split-text__label')?.textContent).toBe('Authored')

  const bare = render('<lumen-split-text text="Hello world" trigger="none"></lumen-split-text>')

  bare.removeAttribute('text')

  expect(bare.querySelector('.ui-split-text__label')?.textContent).toBe('')
  expect(bare.textContent).toBe('')
})

test('writes max-delay and the last stagger index, and drops max-delay when removed', () => {
  const element = render(
    '<lumen-split-text by="char" max-delay="500" stagger="20" text="Lumen" trigger="load"></lumen-split-text>'
  )

  expect(element.style.getPropertyValue('--ui-split-stagger')).toBe('20ms')
  expect(element.style.getPropertyValue('--ui-split-last')).toBe('4')
  expect(element.style.getPropertyValue('--ui-split-max-delay')).toBe('500ms')

  element.removeAttribute('max-delay')

  expect(element.style.getPropertyValue('--ui-split-max-delay')).toBe('')
})

test('line mode groups words by line and word mode restores word indices', () => {
  // jsdom lays every word out at the origin, so all of them share the first line.
  const element = render(
    '<lumen-split-text by="line" offset="2" text="Ship calm interfaces" trigger="load"></lumen-split-text>'
  )

  expect(element.dataset.by).toBe('line')
  expect(indexes(element)).toEqual(['2', '2', '2'])
  expect(element.style.getPropertyValue('--ui-split-last')).toBe('2')

  element.setAttribute('by', 'word')

  expect(indexes(element)).toEqual(['2', '3', '4'])
})
