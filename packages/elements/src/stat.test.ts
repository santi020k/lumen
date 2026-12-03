// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, test as it, vi } from 'vitest'

import { defineLumenElements } from './define.js'

const mount = (html: string): HTMLElement => {
  const template = document.createElement('template')

  template.innerHTML = html

  const stat = template.content.firstElementChild

  if (!(stat instanceof HTMLElement)) throw new Error('Expected a Stat fixture')

  document.body.append(stat)

  return stat
}

beforeAll(() => {
  defineLumenElements(['Stat', 'StatLabel', 'StatValue'])
})

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

describe('lumen-stat shorthand parts', () => {
  it('renders safe attribute text before supporting children and updates only owned parts', () => {
    const stat = mount('<lumen-stat label="Revenue" value="0"><button type="button">Details</button></lumen-stat>')
    const button = stat.querySelector('button')
    const label = stat.querySelector('[data-slot="stat-label"]')
    const value = stat.querySelector('[data-slot="stat-value"]')
    const click = vi.fn()

    button?.addEventListener('click', click)
    expect(Array.from(stat.children).map(node => node.textContent)).toEqual(['Revenue', '0', 'Details'])
    stat.setAttribute('label', '<img src=x>')
    stat.setAttribute('value', '1,234')
    expect(stat.querySelector('[data-slot="stat-label"]')).toBe(label)
    expect(label?.textContent).toBe('<img src=x>')
    expect(value?.textContent).toBe('1,234')
    expect(stat.querySelector('img')).toBeNull()
    stat.removeAttribute('label')
    stat.setAttribute('value', '   ')
    expect(stat.querySelector('[data-slot="stat-label"]')).toBeNull()
    expect(stat.querySelector('[data-slot="stat-value"]')).toBeNull()
    expect(stat.querySelector('button')).toBe(button)
    button?.click()
    expect(click).toHaveBeenCalledOnce()
    stat.setAttribute('value', '5')
    expect(stat.querySelectorAll('[data-slot="stat-value"]')).toHaveLength(1)
    expect(stat.lastElementChild).toBe(button)
  })

  it('preserves authored parts across shorthand changes and removals', () => {
    const stat = mount(`<lumen-stat label="Ignored" value="Ignored">
      <lumen-stat-label><strong>Authored label</strong></lumen-stat-label>
      <div data-slot="stat-value"><span>Authored value</span></div>
      <p>Supporting text</p>
    </lumen-stat>`)
    const children = Array.from(stat.children)

    stat.setAttribute('label', 'New')
    stat.setAttribute('value', 'New')
    stat.removeAttribute('label')
    stat.removeAttribute('value')
    expect(Array.from(stat.children)).toEqual(children)
    expect(stat.querySelector('strong')?.textContent).toBe('Authored label')
    expect(stat.querySelector('span')?.textContent).toBe('Authored value')
  })

  it('places a missing value after an authored label and ignores parts in nested stats', () => {
    const stat = mount(`<lumen-stat value="20">
      <lumen-stat-label>Outer label</lumen-stat-label>
      <lumen-stat label="Inner label" value="3"></lumen-stat>
    </lumen-stat>`)

    expect(stat.children[0]?.textContent).toBe('Outer label')
    expect(stat.children[1]?.textContent).toBe('20')
    expect(stat.querySelector('lumen-stat')?.textContent).toBe('Inner label3')
  })

  it('waits for parser-authored parts and cancels an unfinished wait on disconnect', () => {
    const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading')
    const stat = mount('<lumen-stat label="Fallback" value="12"></lumen-stat>')
    const label = document.createElement('span')

    label.dataset.slot = 'stat-label'
    label.textContent = 'Authored after start tag'
    stat.append(label)
    expect(stat.querySelector('[data-slot="stat-value"]')).toBeNull()
    stat.remove()
    document.dispatchEvent(new Event('DOMContentLoaded'))
    expect(stat.querySelector('[data-slot="stat-value"]')).toBeNull()
    state.mockReturnValue('complete')
    document.body.append(stat)
    expect(stat.querySelector('[data-slot="stat-label"]')).toBe(label)
    expect(stat.querySelectorAll('[data-slot="stat-label"]')).toHaveLength(1)
    expect(stat.querySelector('[data-slot="stat-value"]')?.textContent).toBe('12')
    stat.remove()
    stat.setAttribute('value', '24')
    document.body.append(stat)
    expect(stat.querySelector('[data-slot="stat-value"]')?.textContent).toBe('24')
  })
})
