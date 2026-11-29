// @vitest-environment jsdom
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { describe, expect, test } from 'vitest'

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
  test('renders a decorative band whose animated track is hidden from assistive technology', () => {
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

  test('renders aria-hidden separators and omits them when empty', () => {
    const root = required(render({ items: ['One', 'Two'], separator: '✦' }))
    const separators = root.querySelectorAll('.ui-marquee__separator')

    expect(separators).toHaveLength(4)

    for (const separator of separators) {
      expect(separator.getAttribute('aria-hidden')).toBe('true')
      expect(separator.textContent).toBe('✦')
    }

    expect(required(render({ items: ['One'], separator: '' })).querySelector('.ui-marquee__separator')).toBeNull()
  })

  test('exposes one plain list and a group name when not decorative', () => {
    const root = required(render({ decorative: false, items: ['Build', 'Lead'], label: 'Disciplines' }))

    expect(root.hasAttribute('aria-hidden')).toBe(false)
    expect(root.getAttribute('role')).toBe('group')
    expect(root.getAttribute('aria-label')).toBe('Disciplines')
    expect([...root.querySelectorAll('.ui-sr-only li')].map(item => item.textContent)).toEqual(['Build', 'Lead'])
    expect(required(root.querySelector('.ui-marquee__track')).getAttribute('aria-hidden')).toBe('true')
  })

  test('renders a native pause checkbox named by its label by default', () => {
    const root = required(render({ items: ['Build'] }))
    const control = required(root.querySelector('label.ui-marquee__control'))
    const toggle = required(control.querySelector<HTMLInputElement>('input.ui-marquee__toggle'))

    expect(toggle.type).toBe('checkbox')
    expect(toggle.checked).toBe(false)
    expect(control.textContent.trim()).toBe('Pause animation')
    expect(required(root.querySelector('.ui-marquee__track')).contains(control)).toBe(false)
    expect(required(render({ items: ['Build'], pauseLabel: 'Stop scrolling' })).querySelector('.ui-marquee__control')?.textContent)
      .toBe('Stop scrolling')
  })

  test('omits the pause control when pauseControl is false', () => {
    expect(required(render({ items: ['Build'], pauseControl: false })).querySelector('.ui-marquee__control')).toBeNull()
  })

  test('ignores the label while decorative', () => {
    const root = required(render({ items: ['Build'], label: 'Disciplines' }))

    expect(root.hasAttribute('aria-label')).toBe(false)
  })

  test('maps speed, direction, pause, and alternate outline options', () => {
    const root = required(render({
      direction: 'end', items: ['A', 'B', 'C', 'D'], outline: 'alternate', pauseOnHover: false, speed: 'fast'
    }))

    expect(root.dataset.speed).toBe('fast')
    expect(root.dataset.direction).toBe('end')
    expect(root.dataset.outline).toBe('alternate')
    expect(root.hasAttribute('data-pause-on-hover')).toBe(false)

    const firstSet = required(root.querySelector('.ui-marquee__set'))
    const outlined = [...firstSet.querySelectorAll('.ui-marquee__item')].map(item => item.hasAttribute('data-outline'))

    expect(outlined).toEqual([false, true, false, true])
  })

  test('drops blank items and renders nothing for an empty list', () => {
    const root = required(render({ items: ['  Build  ', '', '   '], separator: '' }))
    const firstSet = required(root.querySelector('.ui-marquee__set'))

    expect([...firstSet.querySelectorAll('.ui-marquee__item')].map(item => item.textContent)).toEqual(['Build'])
    expect(render({ items: [] })).toBeNull()
    expect(render({ items: [' '] })).toBeNull()
  })

  test('escapes item text and keeps passthrough attributes', () => {
    const root = required(render({ className: 'custom', id: 'band', items: ['<img src=x onerror=alert(1)>'] }))

    expect(root.id).toBe('band')
    expect(root.classList.contains('custom')).toBe(true)
    expect(root.querySelector('img')).toBeNull()
    expect(root.querySelector('.ui-marquee__item')?.textContent).toContain('<img')
  })
})
