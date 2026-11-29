import { afterEach, beforeAll, expect, test } from 'vitest'

import { defineLumenMarquee, LumenMarqueeElement } from './components/marquee.js'

beforeAll(() => {
  defineLumenMarquee()
})

afterEach(() => {
  document.body.replaceChildren()
})

const mount = (html: string): LumenMarqueeElement => {
  document.body.innerHTML = html
  const element = document.querySelector('lumen-marquee')
  if (!(element instanceof LumenMarqueeElement)) throw new Error('Missing marquee element')
  return element
}

const tracks = (element: HTMLElement): [HTMLUListElement, HTMLUListElement] => {
  const [list, clone] = element.querySelectorAll<HTMLUListElement>('.ui-marquee__track')
  if (!list || !clone) throw new Error('Missing marquee tracks')
  return [list, clone]
}

test('lists authored items once and hides an id-free, inert clone for the loop', () => {
  const element = mount(`<lumen-marquee label="Partner organizations">
    <a href="/partners/north" id="north">North Studio</a>
    <span>Harbor Labs</span>
    <li class="custom-item">Summit Group</li>
  </lumen-marquee>`)
  const [list, clone] = tracks(element)

  expect(element.dataset.slot).toBe('marquee')
  expect(list.getAttribute('aria-label')).toBe('Partner organizations')
  expect(list.children).toHaveLength(3)
  expect(list.querySelector('#north')?.parentElement?.dataset.slot).toBe('marquee-item')
  expect(list.querySelector('.custom-item')?.parentElement).toBe(list)
  expect(clone.getAttribute('aria-hidden')).toBe('true')
  expect(clone.hasAttribute('inert')).toBe(true)
  expect(clone.hasAttribute('data-marquee-clone')).toBe(true)
  expect(clone.hasAttribute('aria-label')).toBe(false)
  expect(clone.querySelector('[id]')).toBeNull()
  expect(clone.textContent).toBe(list.textContent)
  expect(document.querySelectorAll('#north')).toHaveLength(1)
})

test('maps attributes to the shared classes and loop duration and updates them live', () => {
  const element = mount('<lumen-marquee label="Updates" direction="right" gap="sm" fade speed="slow"><span>One</span></lumen-marquee>')

  expect(element.classList.contains('ui-marquee')).toBe(true)
  expect(element.classList.contains('ui-marquee--right')).toBe(true)
  expect(element.classList.contains('ui-marquee--horizontal')).toBe(true)
  expect(element.classList.contains('ui-marquee--gap-sm')).toBe(true)
  expect(element.classList.contains('ui-marquee--fade')).toBe(true)
  expect(element.classList.contains('ui-marquee--pause-on-hover')).toBe(true)
  expect(element.style.getPropertyValue('--ui-marquee-duration')).toBe('60s')

  element.setAttribute('direction', 'down')
  element.setAttribute('duration', '14')
  element.setAttribute('pause-on-hover', 'false')
  element.setAttribute('label', 'Release notes')

  expect(element.classList.contains('ui-marquee--right')).toBe(false)
  expect(element.classList.contains('ui-marquee--vertical')).toBe(true)
  expect(element.classList.contains('ui-marquee--pause-on-hover')).toBe(false)
  expect(element.style.getPropertyValue('--ui-marquee-duration')).toBe('14s')
  expect(tracks(element)[0].getAttribute('aria-label')).toBe('Release notes')

  element.setAttribute('direction', 'sideways')
  element.setAttribute('duration', 'soon')
  expect(element.classList.contains('ui-marquee--left')).toBe(true)
  expect(element.style.getPropertyValue('--ui-marquee-duration')).toBe('60s')
})

test('provides a labelled native pause toggle that can be disabled or reflected', () => {
  const element = mount('<lumen-marquee label="Partners" paused pause-label="Pause partner logos"><span>One</span></lumen-marquee>')
  const toggle = element.querySelector<HTMLInputElement>('.ui-marquee__toggle')
  if (!toggle) throw new Error('Missing pause toggle')

  expect(toggle.type).toBe('checkbox')
  expect(toggle.checked).toBe(true)
  expect(element.paused).toBe(true)
  expect(toggle.labels?.[0]?.textContent).toBe('Pause partner logos')
  toggle.click()
  expect(element.paused).toBe(false)
  element.paused = true
  expect(toggle.checked).toBe(true)

  element.setAttribute('controls', 'false')
  expect(element.querySelector('.ui-marquee__toggle')).toBeNull()
  element.removeAttribute('controls')
  expect(element.querySelector('.ui-marquee__toggle')).toBe(toggle)
})

test('hides decorative marquees, then restores only the state it owns', () => {
  const element = mount('<lumen-marquee decorative label="Partners"><span>One</span></lumen-marquee>')

  expect(element.getAttribute('aria-hidden')).toBe('true')
  expect(element.hasAttribute('inert')).toBe(true)
  expect(element.querySelector('.ui-marquee__toggle')).toBeNull()
  expect(tracks(element)[0].hasAttribute('aria-label')).toBe(false)

  element.removeAttribute('decorative')
  expect(element.hasAttribute('aria-hidden')).toBe(false)
  expect(element.hasAttribute('inert')).toBe(false)
  expect(element.querySelector('.ui-marquee__toggle')).not.toBeNull()
  expect(tracks(element)[0].getAttribute('aria-label')).toBe('Partners')
})

test('builds once across reconnection without duplicating tracks', () => {
  const element = mount('<lumen-marquee label="Partners"><span>One</span><span>Two</span></lumen-marquee>')
  const host = document.createElement('section')

  document.body.append(host)
  host.append(element)
  expect(element.querySelectorAll('.ui-marquee__track')).toHaveLength(2)
  expect(tracks(element)[0].children).toHaveLength(2)
  expect(element.querySelectorAll('.ui-marquee__control')).toHaveLength(1)
})
