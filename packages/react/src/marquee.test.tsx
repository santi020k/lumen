// @vitest-environment jsdom
import { act, createRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Marquee } from './marquee.js'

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

const render = (node: ReactNode) => {
  act(() => {
    root.render(node)
  })
}

const marqueeRoot = (): HTMLElement => {
  const element = container.querySelector<HTMLElement>('[data-slot="marquee"]')
  if (!element) throw new Error('Missing marquee root')
  return element
}

test('exposes each item once through a labelled list and hides the loop clone', () => {
  const ref = createRef<HTMLDivElement>()

  render(
    <Marquee label="Partner organizations" ref={ref}>
      <li><a href="/partners/north">North Studio</a></li>
      <li>Harbor Labs</li>
      <li className="custom-item">Summit Group</li>
    </Marquee>
  )
  const [list, clone] = container.querySelectorAll<HTMLUListElement>('.ui-marquee__track')
  if (!list || !clone) throw new Error('Missing marquee tracks')

  expect(ref.current).toBe(marqueeRoot())
  expect(list.getAttribute('role')).toBe('list')
  expect(list.getAttribute('aria-label')).toBe('Partner organizations')
  expect(list.getAttribute('aria-hidden')).toBeNull()
  expect(list.children).toHaveLength(3)
  expect(list.querySelector('.custom-item')?.parentElement).toBe(list)
  expect(clone.getAttribute('aria-hidden')).toBe('true')
  expect(clone.hasAttribute('inert')).toBe(true)
  expect(clone.hasAttribute('data-marquee-clone')).toBe(true)
  expect(clone.hasAttribute('aria-label')).toBe(false)
  expect(clone.textContent).toBe(list.textContent)
  expect(container.querySelectorAll('a:not([inert] a)')).toHaveLength(1)
})

test('maps direction, gap, fade, hover pausing, and loop duration to the shared contract', () => {
  render(
    <Marquee className="custom" direction="up" duration={18} fade gap="lg" label="Updates" pauseOnHover={false} style={{ color: 'red' }}>
      <li>One</li>
    </Marquee>
  )
  const element = marqueeRoot()

  expect([...element.classList]).toEqual([
    'ui-marquee', 'ui-marquee--up', 'ui-marquee--vertical', 'ui-marquee--gap-lg', 'ui-marquee--fade', 'custom'
  ])
  expect(element.style.getPropertyValue('--ui-marquee-duration')).toBe('18s')
  expect(element.style.color).toBe('red')

  render(<Marquee label="Updates" speed="fast"><li>One</li></Marquee>)
  expect(marqueeRoot().style.getPropertyValue('--ui-marquee-duration')).toBe('20s')
  expect(marqueeRoot().classList.contains('ui-marquee--pause-on-hover')).toBe(true)
})

test('renders a native, labelled pause toggle that reports user changes', () => {
  const onPausedChange = vi.fn()

  render(<Marquee defaultPaused label="Partners" onPausedChange={onPausedChange} pauseLabel="Pause partner logos"><li>One</li></Marquee>)
  const toggle = container.querySelector<HTMLInputElement>('.ui-marquee__toggle')
  if (!toggle) throw new Error('Missing pause toggle')

  expect(toggle.type).toBe('checkbox')
  expect(toggle.checked).toBe(true)
  expect(toggle.labels?.[0]?.textContent).toBe('Pause partner logos')
  act(() => {
    toggle.click()
  })
  expect(toggle.checked).toBe(false)
  expect(onPausedChange).toHaveBeenCalledWith(false)

  render(<Marquee controls={false} label="Partners"><li>One</li></Marquee>)
  expect(container.querySelector('.ui-marquee__toggle')).toBeNull()
})

test('hides a decorative marquee completely and omits its controls and name', () => {
  render(<Marquee decorative><li>One</li></Marquee>)
  const element = marqueeRoot()

  expect(element.getAttribute('aria-hidden')).toBe('true')
  expect(element.hasAttribute('inert')).toBe(true)
  expect(element.querySelector('.ui-marquee__toggle')).toBeNull()
  expect(element.querySelector('[aria-label]')).toBeNull()
})

test('keeps item ids on the labelled list only', () => {
  render(
    <Marquee label="Partner organizations">
      <li id="partner-north">North Studio</li>
      <li>Harbor Labs</li>
    </Marquee>
  )
  const [list, clone] = container.querySelectorAll<HTMLUListElement>('.ui-marquee__track')
  if (!list || !clone) throw new Error('Missing marquee tracks')

  expect(container.querySelectorAll('#partner-north')).toHaveLength(1)
  expect(list.querySelector('#partner-north')?.textContent).toBe('North Studio')
  expect(clone.querySelector('[id]')).toBeNull()
  expect(clone.textContent).toBe(list.textContent)
})
