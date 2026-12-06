// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test as it } from 'vitest'

import { defineLumenFeatureGrid, defineLumenSteps } from './content-lists.js'

const mount = (html: string): HTMLElement => {
  const template = document.createElement('template')

  template.innerHTML = html.trim()

  const element = template.content.firstElementChild

  if (!(element instanceof HTMLElement)) throw new Error('Expected an element')

  document.body.append(element)

  return element
}

beforeAll(() => {
  defineLumenFeatureGrid()
  defineLumenSteps()
})

afterEach(() => {
  document.body.replaceChildren()
})

describe('lumen-steps', () => {
  it('exposes a list and maps layout to classes', () => {
    const steps = mount('<lumen-steps><li><h3 data-slot="steps-title">Install</h3></li></lumen-steps>')

    expect(steps.getAttribute('role')).toBe('list')
    expect(steps.dataset.slot).toBe('steps')
    expect(steps.classList.contains('ui-steps')).toBe(true)
    expect(steps.classList.contains('ui-steps--list')).toBe(true)

    steps.setAttribute('layout', 'rail')

    expect(steps.classList.contains('ui-steps--rail')).toBe(true)
    expect(steps.classList.contains('ui-steps--list')).toBe(false)
  })

  it('adds a hidden marker and a content wrapper to plain list items', () => {
    const steps = mount(
      '<lumen-steps><li><h3 data-slot="steps-title">Install</h3><div data-slot="steps-body">Run it</div></li></lumen-steps>'
    )
    const item = steps.querySelector('li')

    if (!item) throw new Error('Expected a list item')

    const marker = item.firstElementChild

    if (!marker) throw new Error('Expected a marker')

    expect(item.dataset.slot).toBe('steps-item')
    expect(item.classList.contains('ui-steps__item')).toBe(true)
    expect(marker.getAttribute('data-slot')).toBe('steps-marker')
    expect(marker.getAttribute('aria-hidden')).toBe('true')
    expect(marker.textContent).toBe('')
    expect(item.querySelector(':scope > [data-slot="steps-content"] > [data-slot="steps-title"]')?.textContent).toBe(
      'Install'
    )
    expect(item.querySelector(':scope > [data-slot="steps-content"] > [data-slot="steps-body"]')?.textContent).toBe(
      'Run it'
    )
    expect(item.children).toHaveLength(2)
  })

  it('keeps an authored marker, including an announced one', () => {
    const steps = mount(`<lumen-steps>
      <li><span data-slot="steps-marker">Optional</span><div data-slot="steps-content"><h3 data-slot="steps-title">Theme</h3></div></li>
    </lumen-steps>`)
    const markers = steps.querySelectorAll('[data-slot="steps-marker"]')

    expect(markers).toHaveLength(1)
    expect(markers[0]?.hasAttribute('aria-hidden')).toBe(false)
    expect(steps.querySelectorAll('[data-slot="steps-content"]')).toHaveLength(1)
  })

  it('decorates items added after connection', async () => {
    const steps = mount('<lumen-steps></lumen-steps>')
    const item = document.createElement('li')

    item.textContent = 'Later'

    steps.append(item)

    await Promise.resolve()

    expect(item.querySelector('[data-slot="steps-marker"]')).not.toBeNull()
    expect(item.querySelector('[data-slot="steps-content"]')?.textContent).toBe('Later')
  })

  it('maps start to the counter offset and clears it for the default', () => {
    const steps = mount('<lumen-steps start="3"></lumen-steps>')

    expect(steps.style.getPropertyValue('--ui-steps-offset')).toBe('2')

    steps.setAttribute('start', 'nope')

    expect(steps.style.getPropertyValue('--ui-steps-offset')).toBe('')

    steps.setAttribute('start', '0')

    expect(steps.style.getPropertyValue('--ui-steps-offset')).toBe('-1')

    steps.removeAttribute('start')

    expect(steps.style.getPropertyValue('--ui-steps-offset')).toBe('')
  })
})

describe('lumen-feature-grid', () => {
  it('exposes a list with default columns and variant classes', () => {
    const grid = mount(
      '<lumen-feature-grid><li data-slot="feature-grid-item"><h3 data-slot="feature-grid-title">Tokens</h3></li></lumen-feature-grid>'
    )

    expect(grid.getAttribute('role')).toBe('list')
    expect(grid.dataset.slot).toBe('feature-grid')
    expect([...grid.classList]).toEqual(['ui-feature-grid', 'ui-feature-grid--columns-3', 'ui-feature-grid--plain'])
  })

  it('maps columns and variant attributes to classes', () => {
    const grid = mount('<lumen-feature-grid columns="4" variant="card"></lumen-feature-grid>')

    expect(grid.classList.contains('ui-feature-grid--columns-4')).toBe(true)
    expect(grid.classList.contains('ui-feature-grid--card')).toBe(true)

    grid.setAttribute('columns', '2')

    expect(grid.classList.contains('ui-feature-grid--columns-4')).toBe(false)
    expect(grid.classList.contains('ui-feature-grid--columns-2')).toBe(true)

    grid.setAttribute('columns', '7')

    expect(grid.classList.contains('ui-feature-grid--columns-2')).toBe(false)
    expect(grid.classList.contains('ui-feature-grid')).toBe(true)
  })
})
