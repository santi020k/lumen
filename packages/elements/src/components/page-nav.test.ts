// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test as it } from 'vitest'

import { defineLumenPageNav } from './page-nav.js'

const mount = (attributes: Readonly<Record<string, string>> = {}): HTMLElement => {
  const element = document.createElement('lumen-page-nav')

  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)

  document.body.append(element)

  return element
}

const both = {
  'next-href': '/docs/theming/',
  'next-title': 'Theming',
  'previous-href': '/docs/install/',
  'previous-title': 'Install'
}

beforeAll(() => {
  defineLumenPageNav()
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('lumen-page-nav', () => {
  it('is a named navigation landmark with prev and next links in reading order', () => {
    const element = mount(both)
    const links = element.querySelectorAll('a')

    expect(element.className).toBe('ui-page-nav')
    expect(element.getAttribute('role')).toBe('navigation')
    expect(element.getAttribute('aria-label')).toBe('Previous and next pages')
    expect(links).toHaveLength(2)
    expect(links[0]?.getAttribute('rel')).toBe('prev')
    expect(links[0]?.dataset.direction).toBe('previous')
    expect(links[0]?.getAttribute('href')).toBe('/docs/install/')
    expect(links[0]?.textContent).toBe('PreviousInstall')
    expect(links[1]?.getAttribute('rel')).toBe('next')
    expect(links[1]?.textContent).toBe('NextTheming')
  })

  it('renders either side alone and omits unsafe or untitled sides', () => {
    const element = mount({
      'next-href': '/b',
      'next-title': 'B',
      'previous-href': 'javascript:alert(1)',
      'previous-title': 'A'
    })

    expect(element.querySelector('[rel="prev"]')).toBeNull()
    expect(element.querySelector('[rel="next"]')).not.toBeNull()

    element.setAttribute('next-title', '  ')

    expect(element.querySelector('a')).toBeNull()
  })

  it('localizes labels, renders position text, and updates on attribute change', () => {
    const element = mount({
      ...both,
      label: 'Chapters',
      'next-label': 'Siguiente',
      position: 'Parte 2 de 5',
      'previous-label': 'Anterior'
    })

    expect(element.getAttribute('aria-label')).toBe('Chapters')
    expect(element.querySelector('.ui-page-nav__position')?.textContent).toBe('Parte 2 de 5')
    expect(element.querySelector('[rel="prev"] .ui-page-nav__direction')?.textContent).toBe('Anterior')

    element.setAttribute('label', 'Serie')

    expect(element.getAttribute('aria-label')).toBe('Serie')

    element.removeAttribute('position')

    expect(element.querySelector('.ui-page-nav__position')).toBeNull()
  })

  it('keeps an author aria-label', () => {
    const element = document.createElement('lumen-page-nav')

    element.setAttribute('aria-label', 'Guide chapters')

    document.body.append(element)

    element.setAttribute('label', 'Other')

    expect(element.getAttribute('aria-label')).toBe('Guide chapters')
  })

  it('hides decorative arrows from assistive technology', () => {
    const element = mount(both)

    const icons = [...element.querySelectorAll('svg')]

    expect(icons.map(icon => icon.getAttribute('class'))).toEqual([
      'ui-icon__svg lucide-arrow-left ui-page-nav__icon',
      'ui-icon__svg lucide-arrow-right ui-page-nav__icon'
    ])

    for (const icon of icons) {
      expect(icon.getAttribute('aria-hidden')).toBe('true')
      expect(icon.getAttribute('focusable')).toBe('false')
    }
  })
})
