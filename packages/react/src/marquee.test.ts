// @vitest-environment jsdom
import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, test as it } from 'vitest'

import { Marquee, type MarqueeProps } from './marquee.js'

const render = (props: MarqueeProps): HTMLElement | null => {
  const container = document.createElement('div')

  container.innerHTML = renderToStaticMarkup(createElement(Marquee, props))

  return container.querySelector<HTMLElement>('.ui-marquee')
}

const required = <T extends Element>(element: T | null): T => {
  if (!element) throw new Error('Expected a rendered marquee part')

  return element
}

describe('Marquee', () => {
  it('renders a decorative band whose animated track is hidden from assistive technology', () => {
    const root = required(render({ items: ['Build', 'Lead', 'Ship'] }))

    expect(root.hasAttribute('aria-hidden')).toBe(false)
    expect(required(root.querySelector('.ui-marquee__track')).getAttribute('aria-hidden')).toBe('true')
    expect(root.hasAttribute('role')).toBe(false)
    expect(root.dataset.speed).toBe('normal')
    expect(root.dataset.direction).toBe('start')
    expect(root.dataset.outline).toBe('none')
    expect(root.hasAttribute('data-pause-on-hover')).toBe(true)

    const sets = root.querySelectorAll('.ui-marquee__set')

    expect(sets).toHaveLength(2)
    expect(sets[0]?.hasAttribute('aria-hidden')).toBe(false)
    expect(sets[1]?.getAttribute('aria-hidden')).toBe('true')
    expect(sets[1]?.hasAttribute('data-copy')).toBe(true)
    expect(root.querySelectorAll('.ui-marquee__item')).toHaveLength(6)
    expect(root.querySelector('.ui-sr-only')).toBeNull()
  })

  it('renders aria-hidden separators and omits them when empty', () => {
    const root = required(render({ items: ['One', 'Two'], separator: '✦' }))
    const separators = root.querySelectorAll('.ui-marquee__separator')

    expect(separators).toHaveLength(4)

    for (const separator of separators) {
      expect(separator.getAttribute('aria-hidden')).toBe('true')
      expect(separator.textContent).toBe('✦')
    }

    expect(required(render({ items: ['One'], separator: '' })).querySelector('.ui-marquee__separator')).toBeNull()
  })

  it('exposes one plain list and a group name when not decorative', () => {
    const root = required(render({ decorative: false, items: ['Build', 'Lead'], label: 'Disciplines' }))

    expect(root.hasAttribute('aria-hidden')).toBe(false)
    expect(root.getAttribute('role')).toBe('group')
    expect(root.getAttribute('aria-label')).toBe('Disciplines')
    expect([...root.querySelectorAll('.ui-sr-only li')].map(item => item.textContent)).toEqual(['Build', 'Lead'])
    expect(required(root.querySelector('.ui-marquee__track')).getAttribute('aria-hidden')).toBe('true')
  })

  it('renders a native pause checkbox named by its label by default', () => {
    const root = required(render({ items: ['Build'] }))
    const control = required(root.querySelector('label.ui-marquee__control'))
    const toggle = required(control.querySelector<HTMLInputElement>('input.ui-marquee__toggle'))

    expect(toggle.type).toBe('checkbox')
    expect(toggle.checked).toBe(false)
    expect(control.textContent.trim()).toBe('Pause animation')
    expect(required(root.querySelector('.ui-marquee__track')).contains(control)).toBe(false)
    expect(
      required(render({ items: ['Build'], pauseLabel: 'Stop scrolling' })).querySelector('.ui-marquee__control')
        ?.textContent
    ).toBe('Stop scrolling')
  })

  it('omits the pause control when pauseControl is false', () => {
    expect(required(render({ items: ['Build'], pauseControl: false })).querySelector('.ui-marquee__control')).toBeNull()
  })

  it('ignores the label while decorative', () => {
    const root = required(render({ items: ['Build'], label: 'Disciplines' }))

    expect(root.hasAttribute('aria-label')).toBe(false)
  })

  it('maps speed, direction, pause, and alternate outline options', () => {
    const root = required(
      render({
        direction: 'end',
        items: ['A', 'B', 'C', 'D'],
        outline: 'alternate',
        pauseOnHover: false,
        speed: 'fast'
      })
    )

    expect(root.dataset.speed).toBe('fast')
    expect(root.dataset.direction).toBe('end')
    expect(root.dataset.outline).toBe('alternate')
    expect(root.hasAttribute('data-pause-on-hover')).toBe(false)

    const firstSet = required(root.querySelector('.ui-marquee__set'))
    const outlined = [...firstSet.querySelectorAll('.ui-marquee__item')].map(item => item.hasAttribute('data-outline'))

    expect(outlined).toEqual([false, true, false, true])
  })

  it('drops blank items and renders nothing for an empty list', () => {
    const root = required(render({ items: ['  Build  ', '', '   '], separator: '' }))
    const firstSet = required(root.querySelector('.ui-marquee__set'))

    expect([...firstSet.querySelectorAll('.ui-marquee__item')].map(item => item.textContent)).toEqual(['Build'])
    expect(render({ items: [] })).toBeNull()
    expect(render({ items: [' '] })).toBeNull()
  })

  it('escapes item text and keeps passthrough attributes', () => {
    const root = required(render({ className: 'custom', id: 'band', items: ['<img src=x onerror=alert(1)>'] }))

    expect(root.id).toBe('band')
    expect(root.classList.contains('custom')).toBe(true)
    expect(root.querySelector('img')).toBeNull()
    expect(root.querySelector('.ui-marquee__item')?.textContent).toContain('<img')
  })

  it('renders <li> children once in an exposed list and again in an inert clone without top-level ids', () => {
    const items = ['North', 'Harbor'].map(name =>
      createElement('li', { id: `partner-${name}`, key: name }, createElement('a', { href: `/${name}` }, name))
    )
    const root = required(render({ children: items, label: 'Partners' }))
    const track = required(root.querySelector('.ui-marquee__track'))
    const [list, clone] = [...track.querySelectorAll('ul.ui-marquee__list')]

    expect(track.hasAttribute('aria-hidden')).toBe(false)
    expect(track.hasAttribute('inert')).toBe(false)
    expect(root.getAttribute('role')).toBe('group')
    expect(root.getAttribute('aria-label')).toBe('Partners')
    expect(root.querySelector('.ui-sr-only')).toBeNull()
    expect(required(list ?? null).getAttribute('role')).toBe('list')
    expect([...required(list ?? null).querySelectorAll('li')].map(item => item.id)).toEqual([
      'partner-North',
      'partner-Harbor'
    ])

    const copy = required(clone ?? null)

    expect(copy.getAttribute('aria-hidden')).toBe('true')
    expect(copy.hasAttribute('inert')).toBe(true)
    expect(copy.hasAttribute('data-copy')).toBe(true)
    expect(copy.querySelectorAll('[id]')).toHaveLength(0)
    expect(copy.querySelectorAll('a')).toHaveLength(2)
    expect(root.querySelectorAll('[id^="partner-"]')).toHaveLength(2)
  })

  it('prefers items over children and hides decorative children with aria-hidden and inert', () => {
    const child = createElement('li', null, 'Child')
    const withItems = required(render({ children: child, items: ['Item'] }))

    expect(withItems.querySelector('.ui-marquee__list')).toBeNull()
    expect(withItems.querySelector('.ui-marquee__item')?.textContent).toContain('Item')

    const decorative = required(render({ children: child, decorative: true, label: 'Ignored' }))
    const track = required(decorative.querySelector('.ui-marquee__track'))

    expect(track.getAttribute('aria-hidden')).toBe('true')
    expect(track.hasAttribute('inert')).toBe(true)
    expect(decorative.hasAttribute('role')).toBe(false)
    expect(render({ children: [null, false, ''] })).toBeNull()
  })

  it('maps vertical directions, gap and fade, and clamps duration into a custom property', () => {
    const root = required(
      render({ direction: 'up', duration: 1, fade: true, gap: 'lg', items: ['A'], style: { color: 'red' } })
    )

    expect(root.dataset.direction).toBe('up')
    expect(root.dataset.gap).toBe('lg')
    expect(root.hasAttribute('data-fade')).toBe(true)
    expect(root.style.getPropertyValue('--ui-marquee-duration')).toBe('2s')
    expect(root.style.color).toBe('red')
    expect(
      required(render({ direction: 'down', duration: 9000, items: ['A'] })).style.getPropertyValue(
        '--ui-marquee-duration'
      )
    ).toBe('600s')
  })

  it('keeps the release defaults when no extra option is set', () => {
    const root = required(render({ duration: Number.NaN, items: ['A'] }))

    expect(root.dataset.direction).toBe('start')
    expect(root.hasAttribute('data-gap')).toBe(false)
    expect(root.hasAttribute('data-fade')).toBe(false)
    expect(root.hasAttribute('style')).toBe(false)
  })

  it('strips ids at every depth of the clone while the visible list keeps them', () => {
    const nested = createElement(
      'li',
      { id: 'outer', key: 'one' },
      createElement('span', { id: 'middle' }, [
        createElement('a', { href: '/a', id: 'inner', key: 'a' }, 'A'),
        createElement('b', { key: 'b' }, 'B')
      ])
    )
    const root = required(render({ children: [nested], label: 'Nested' }))
    const visible = required(root.querySelector('.ui-marquee__list:not([data-copy])'))
    const clone = required(root.querySelector('.ui-marquee__list[data-copy]'))

    expect([...visible.querySelectorAll('[id]')].map(element => element.id)).toEqual(['outer', 'middle', 'inner'])
    expect(clone.querySelectorAll('[id]')).toHaveLength(0)
    expect(clone.querySelector('a')?.getAttribute('href')).toBe('/a')
    expect(clone.textContent).toBe('AB')
  })

  it('copies very deep item trees without unbounded recursion', () => {
    let node: ReactElement = createElement('span', { id: 'leaf' }, 'Deep')

    for (let level = 0; level < 300; level += 1) node = createElement('span', null, node)

    const root = required(render({ children: createElement('li', null, node), label: 'Deep' }))

    expect(root.querySelectorAll('.ui-marquee__list')).toHaveLength(2)
  })

  it('marks the items loop copy inert as well as aria-hidden', () => {
    const sets = required(render({ items: ['A'] })).querySelectorAll('.ui-marquee__set')

    expect(sets[0]?.hasAttribute('inert')).toBe(false)
    expect(sets[1]?.hasAttribute('inert')).toBe(true)
  })
})

describe('Marquee velocity', () => {
  it('marks the band and adds one hidden client binder only when velocity is set', () => {
    const boosted = required(render({ items: ['Build', 'Ship'], velocity: 'follow' }))

    expect(boosted.dataset.velocity).toBe('follow')
    expect(boosted.querySelectorAll(':scope > span[hidden]')).toHaveLength(1)

    const still = required(render({ items: ['Build', 'Ship'], velocity: 'none' }))

    expect(still.hasAttribute('data-velocity')).toBe(false)
    expect(still.querySelectorAll(':scope > span[hidden]')).toHaveLength(0)
  })
})
