// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test as it, vi } from 'vitest'

import { defineLumenMarquee, LumenMarqueeElement } from './marquee.js'

const required = <T extends Element>(element: T | null): T => {
  if (!element) throw new Error('Expected a rendered marquee part')

  return element
}

const mount = (attributes: Readonly<Record<string, string>>): LumenMarqueeElement => {
  const root = document.createElement('lumen-marquee')

  for (const [name, value] of Object.entries(attributes)) root.setAttribute(name, value)

  document.body.append(root)

  if (!(root instanceof LumenMarqueeElement)) throw new Error('Expected a Lumen marquee element')

  return root
}

beforeAll(() => {
  defineLumenMarquee()
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('lumen-marquee', () => {
  it('renders a decorative band with a hidden duplicate set from a JSON items attribute', () => {
    const root = mount({ items: '["Build","Lead","Ship"]' })

    expect(root.classList.contains('ui-marquee')).toBe(true)
    expect(root.hasAttribute('aria-hidden')).toBe(false)
    expect(required(root.querySelector('.ui-marquee__track')).getAttribute('aria-hidden')).toBe('true')
    expect(root.dataset.speed).toBe('normal')
    expect(root.dataset.direction).toBe('start')
    expect(root.hasAttribute('data-pause-on-hover')).toBe(true)

    const sets = root.querySelectorAll('.ui-marquee__set')

    expect(sets).toHaveLength(2)
    expect(sets[1]?.getAttribute('aria-hidden')).toBe('true')
    expect(root.querySelectorAll('.ui-marquee__item')).toHaveLength(6)
    expect(root.querySelectorAll('.ui-marquee__separator[aria-hidden="true"]')).toHaveLength(6)
  })

  it('exposes one plain list when not decorative and updates on attribute changes', () => {
    const root = mount({ decorative: 'false', items: '["Build","Lead"]', label: 'Disciplines' })

    expect(root.hasAttribute('aria-hidden')).toBe(false)
    expect(root.getAttribute('role')).toBe('group')
    expect(root.getAttribute('aria-label')).toBe('Disciplines')
    expect([...root.querySelectorAll('.ui-sr-only li')].map(item => item.textContent)).toEqual(['Build', 'Lead'])
    expect(required(root.querySelector('.ui-marquee__track')).getAttribute('aria-hidden')).toBe('true')

    root.setAttribute('decorative', '')

    expect(root.hasAttribute('aria-hidden')).toBe(false)
    expect(root.hasAttribute('role')).toBe(false)
    expect(root.hasAttribute('aria-label')).toBe(false)
    expect(root.querySelector('.ui-sr-only')).toBeNull()
  })

  it('maps speed, direction, pause, separator, and alternate outline attributes', () => {
    const root = mount({
      direction: 'end',
      items: '["A","B","C"]',
      outline: 'alternate',
      'pause-on-hover': 'false',
      separator: '',
      speed: 'slow'
    })

    expect(root.dataset.speed).toBe('slow')
    expect(root.dataset.direction).toBe('end')
    expect(root.dataset.outline).toBe('alternate')
    expect(root.hasAttribute('data-pause-on-hover')).toBe(false)
    expect(root.querySelector('.ui-marquee__separator')).toBeNull()

    const firstSet = required(root.querySelector('.ui-marquee__set'))

    expect([...firstSet.querySelectorAll('.ui-marquee__item')].map(item => item.hasAttribute('data-outline'))).toEqual([
      false,
      true,
      false
    ])

    root.setAttribute('speed', 'warp')

    expect(root.dataset.speed).toBe('normal')
  })

  it('renders a native pause checkbox that keeps its state across re-renders', () => {
    const root = mount({ items: '["Build"]', 'pause-label': 'Stop scrolling' })
    const control = required(root.querySelector('label.ui-marquee__control'))
    const toggle = required(control.querySelector<HTMLInputElement>('input.ui-marquee__toggle'))

    expect(toggle.type).toBe('checkbox')
    expect(control.textContent).toBe('Stop scrolling')
    expect(required(root.querySelector('.ui-marquee__track')).contains(control)).toBe(false)

    toggle.checked = true

    root.setAttribute('speed', 'fast')

    expect(required(root.querySelector<HTMLInputElement>('.ui-marquee__toggle')).checked).toBe(true)

    root.setAttribute('pause-control', 'false')

    expect(root.querySelector('.ui-marquee__control')).toBeNull()
  })

  it('uses the default pause label', () => {
    const root = mount({ items: '["Build"]' })

    expect(root.querySelector('.ui-marquee__control')?.textContent).toBe('Pause animation')
  })

  it('accepts items through the property and treats text as text', () => {
    const root = mount({})

    expect(root.hidden).toBe(true)

    root.items = ['<img src=x onerror=alert(1)>', '  ', 'Ship']

    expect(root.hidden).toBe(false)
    expect(root.querySelector('img')).toBeNull()
    expect(root.items).toEqual(['<img src=x onerror=alert(1)>', 'Ship'])

    root.setAttribute('items', '["Lead"]')

    expect(root.items).toEqual(['Lead'])
  })

  it('ignores malformed or non-string items', () => {
    const root = mount({ items: '{not json' })

    expect(root.hidden).toBe(true)
    expect(root.children).toHaveLength(0)

    root.setAttribute('items', '[1, null, "Valid", {"a": 1}]')

    expect(root.items).toEqual(['Valid'])
    expect(root.querySelectorAll('.ui-marquee__item')).toHaveLength(2)
  })

  it('keeps focus and pause state on the toggle across attribute rebuilds', () => {
    const root = mount({ items: '["Build","Lead"]' })
    const toggle = required(root.querySelector<HTMLInputElement>('.ui-marquee__toggle'))

    toggle.checked = true

    toggle.focus()

    root.setAttribute('speed', 'fast')

    const rebuilt = required(root.querySelector<HTMLInputElement>('.ui-marquee__toggle'))

    expect(rebuilt).not.toBe(toggle)
    expect(rebuilt.checked).toBe(true)
    expect(document.activeElement).toBe(rebuilt)
  })

  it('renders direct children once in an exposed list and again in an inert clone without ids', () => {
    const root = document.createElement('lumen-marquee')

    root.setAttribute('label', 'Partners')

    root.innerHTML =
      '<li id="north"><a href="/north" id="north-link">North</a></li><a href="/harbor">Harbor</a> Summit <!-- note -->'

    document.body.append(root)

    const track = required(root.querySelector('.ui-marquee__track'))
    const [list, clone] = [...track.querySelectorAll('ul.ui-marquee__list')]
    const visible = required(list ?? null)
    const copy = required(clone ?? null)

    expect(track.hasAttribute('aria-hidden')).toBe(false)
    expect(root.getAttribute('role')).toBe('group')
    expect(root.getAttribute('aria-label')).toBe('Partners')
    expect(root.querySelector('.ui-sr-only')).toBeNull()
    expect(visible.getAttribute('role')).toBe('list')
    expect([...visible.children].map(item => item.tagName)).toEqual(['LI', 'LI', 'LI'])
    expect([...visible.children].map(item => item.textContent.trim())).toEqual(['North', 'Harbor', 'Summit'])
    expect(visible.querySelector('#north-link')).not.toBeNull()
    expect(copy.getAttribute('aria-hidden')).toBe('true')
    expect(copy.hasAttribute('inert')).toBe(true)
    expect(copy.hasAttribute('data-copy')).toBe(true)
    expect(copy.querySelectorAll('[id]')).toHaveLength(0)
    expect(copy.children).toHaveLength(3)
    expect(document.querySelectorAll('#north')).toHaveLength(1)
  })

  it('keeps authored children across rebuilds and reconnection and hides them when decorative', () => {
    const root = document.createElement('lumen-marquee')
    const link = document.createElement('a')

    link.href = '/north'

    link.textContent = 'North'

    root.append(link)

    document.body.append(root)

    root.setAttribute('decorative', '')

    const track = required(root.querySelector('.ui-marquee__track'))

    expect(track.getAttribute('aria-hidden')).toBe('true')
    expect(track.hasAttribute('inert')).toBe(true)
    expect(root.hasAttribute('role')).toBe(false)
    expect(required(root.querySelector('.ui-marquee__list:not([data-copy])')).contains(link)).toBe(true)

    root.remove()

    document.body.append(root)

    expect(root.querySelectorAll('.ui-marquee__list')).toHaveLength(2)
    expect(required(root.querySelector('.ui-marquee__list:not([data-copy])')).contains(link)).toBe(true)
  })

  it('maps vertical directions, gap, fade and a clamped duration', () => {
    const root = mount({ direction: 'down', duration: '1', fade: '', gap: 'xl', items: '["A"]' })

    expect(root.dataset.direction).toBe('down')
    expect(root.dataset.gap).toBe('xl')
    expect(root.hasAttribute('data-fade')).toBe(true)
    expect(root.style.getPropertyValue('--ui-marquee-duration')).toBe('2s')

    root.setAttribute('duration', '45')

    expect(root.style.getPropertyValue('--ui-marquee-duration')).toBe('45s')

    root.setAttribute('direction', 'up')

    expect(root.dataset.direction).toBe('up')

    root.setAttribute('fade', 'false')
    root.setAttribute('gap', 'huge')
    root.setAttribute('duration', 'soon')

    expect(root.hasAttribute('data-fade')).toBe(false)
    expect(root.hasAttribute('data-gap')).toBe(false)
    expect(root.style.getPropertyValue('--ui-marquee-duration')).toBe('')
  })

  it('picks up children appended after connection, as when defined before parsing', async () => {
    const root = document.createElement('lumen-marquee')

    root.setAttribute('label', 'Late')

    document.body.append(root)

    expect(root.hidden).toBe(true)

    const item = document.createElement('li')

    item.textContent = 'North'

    root.append(item)

    await Promise.resolve()

    expect(root.hidden).toBe(false)
    expect(required(root.querySelector('.ui-marquee__list:not([data-copy])')).contains(item)).toBe(true)
    expect(root.querySelector('.ui-marquee__list[data-copy]')?.textContent).toBe('North')
  })

  it('keeps late children when an attribute changes before the observer runs', async () => {
    const root = document.createElement('lumen-marquee')

    document.body.append(root)

    const first = document.createElement('li')
    const second = document.createTextNode(' Harbor ')

    first.textContent = 'North'

    root.append(first)

    root.setAttribute('speed', 'fast')

    root.append(second)

    await Promise.resolve()

    root.setAttribute('gap', 'sm')

    const visible = required(root.querySelector('.ui-marquee__list:not([data-copy])'))

    expect(visible.contains(first)).toBe(true)
    expect([...visible.children].map(entry => entry.textContent.trim())).toEqual(['North'])
    expect(root.dataset.speed).toBe('fast')
    expect(root.dataset.gap).toBe('sm')
  })

  it('stops observing while disconnected and does not read rendered parts back as children', async () => {
    const root = mount({ items: '["Build"]' })

    root.remove()

    root.append(document.createElement('li'))

    await Promise.resolve()

    document.body.append(root)

    root.removeAttribute('items')

    await Promise.resolve()

    expect(root.querySelector('.ui-marquee__item')).toBeNull()
    expect(root.querySelectorAll('.ui-marquee__list')).toHaveLength(2)
    expect(required(root.querySelector('.ui-marquee__list:not([data-copy])')).children).toHaveLength(1)
  })

  it('marks the items loop copy inert as well as aria-hidden', () => {
    const sets = mount({ items: '["A"]' }).querySelectorAll('.ui-marquee__set')

    expect(sets[0]?.hasAttribute('inert')).toBe(false)
    expect(sets[1]?.hasAttribute('inert')).toBe(true)
  })
})

describe('lumen-marquee velocity', () => {
  it('reflects a known velocity mode and drops it when turned off', () => {
    const root = mount({ items: '["Build","Ship"]', velocity: 'boost' })

    expect(root.dataset.velocity).toBe('boost')

    root.setAttribute('velocity', 'sideways')

    expect(root.hasAttribute('data-velocity')).toBe(false)

    root.setAttribute('velocity', 'follow')

    expect(root.dataset.velocity).toBe('follow')

    root.remove()

    expect(root.dataset.velocity).toBe('follow')
  })
})

describe('lumen-marquee velocity binding', () => {
  it('speeds up the loop on scroll and restores it when the element disconnects', () => {
    let clock = 0
    const queued: FrameRequestCallback[] = []
    const animation = {
      animationName: 'ui-marquee-scroll',
      currentTime: 0,
      effect: { getComputedTiming: () => ({ duration: 40_000 }) },
      playbackRate: 1
    }

    vi.spyOn(window.performance, 'now').mockImplementation(() => clock)
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => queued.push(callback))
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
      queued.length = 0
    })

    const root = mount({ items: '["Build","Ship"]', velocity: 'boost' })
    const track = required(root.querySelector('.ui-marquee__track'))

    Object.defineProperty(track, 'getAnimations', { configurable: true, value: () => [animation] })

    clock = 100

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 440 })

    window.dispatchEvent(new Event('scroll'))

    queued.shift()?.(116)

    expect(animation.playbackRate).toBeGreaterThan(1)

    root.remove()

    expect(animation.playbackRate).toBe(1)

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })

    vi.restoreAllMocks()
  })
})
