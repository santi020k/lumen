// @vitest-environment jsdom
import type { LumenReorderDetail } from '@santi020k/lumen-core'
import { afterEach, beforeAll, describe, expect, test as it, vi } from 'vitest'

import { defineLumenReorderableList, LumenReorderableListElement } from './reorderable-list.js'
import { defineLumenSelectionBar, LumenSelectionBarElement } from './selection-bar.js'

const isReorderDetail = (value: unknown): value is LumenReorderDetail =>
  typeof value === 'object' && value !== null && 'id' in value && 'order' in value && Array.isArray(value.order)

const mount = <Element extends HTMLElement>(html: string, type: new () => Element): Element => {
  document.body.innerHTML = html

  const element = document.body.lastElementChild

  if (!(element instanceof type)) throw new Error('Expected a mounted element')

  return element
}

const button = (root: ParentNode, selector: string): HTMLButtonElement => {
  const element = root.querySelector(selector)

  if (!(element instanceof HTMLButtonElement)) throw new Error(`Expected ${selector}`)

  return element
}

const key = (target: Element, name: string): void => {
  target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: name }))
}

beforeAll(() => {
  defineLumenReorderableList()

  defineLumenSelectionBar()
})

afterEach(() => {
  document.body.replaceChildren()

  vi.useRealTimers()
})

describe('lumen-reorderable-list', () => {
  const markup = `
<lumen-reorderable-list label="Photos" move-buttons>
  <li data-value="p1" data-label="Photo 1">Photo 1</li>
  <li data-value="p2" data-label="Photo 2">Photo 2</li>
  <li data-value="p3" data-label="Photo 3">Photo 3</li>
</lumen-reorderable-list>`

  it('wraps authored items in a named ordered list with handles and move buttons', () => {
    const element = mount(markup, LumenReorderableListElement)
    const list = element.querySelector('ol')

    expect(element.classList.contains('ui-reorderable-list')).toBe(true)
    expect(element.hasAttribute('data-ui-reorderable-list')).toBe(true)
    expect(list?.dataset.slot).toBe('reorderable-list-items')
    expect(list?.getAttribute('aria-label')).toBe('Photos')
    expect(list?.children).toHaveLength(3)
    expect(list?.firstElementChild?.classList.contains('ui-reorderable-list__item')).toBe(true)
    expect(button(element, '[data-value="p1"] [data-slot="reorderable-list-handle"]').getAttribute('aria-label')).toBe(
      'Reorder Photo 1'
    )
    expect(element.querySelector('[data-slot="reorderable-list-moves"]')?.hasAttribute('hidden')).toBe(false)
    expect(element.querySelector('[data-slot="reorderable-list-status"]')?.getAttribute('aria-live')).toBe('polite')
    expect(element.order).toEqual(['p1', 'p2', 'p3'])
  })

  it('reorders by keyboard and emits ui:reorder with the new order', () => {
    const element = mount(markup, LumenReorderableListElement)
    const events: LumenReorderDetail[] = []

    element.addEventListener('ui:reorder', event => {
      const detail: unknown = event instanceof CustomEvent ? event.detail : undefined

      if (isReorderDetail(detail)) events.push(detail)
    })

    const handle = button(element, '[data-value="p3"] [data-slot="reorderable-list-handle"]')

    handle.focus()
    handle.click()
    key(handle, 'ArrowUp')
    key(handle, 'ArrowUp')
    key(handle, 'ArrowUp')
    handle.click()

    expect(element.order).toEqual(['p3', 'p1', 'p2'])
    expect(events).toEqual([{ from: 2, id: 'p3', order: ['p3', 'p1', 'p2'], to: 0 }])
  })

  it('cancel() restores an active grab and localized attributes apply', () => {
    const element = mount(
      markup.replace('move-buttons', 'handle-label="Mover {item}" moved-label="{item}: {position}/{count}"'),
      LumenReorderableListElement
    )
    const handle = button(element, '[data-value="p1"] [data-slot="reorderable-list-handle"]')

    expect(handle.getAttribute('aria-label')).toBe('Mover Photo 1')
    expect(element.querySelector('[data-slot="reorderable-list-moves"]')?.hasAttribute('hidden')).toBe(true)

    handle.focus()
    handle.click()
    key(handle, 'ArrowDown')

    expect(element.querySelector('[data-slot="reorderable-list-status"]')?.textContent).toBe('Photo 1: 2/3')

    element.cancel()

    expect(element.order).toEqual(['p1', 'p2', 'p3'])
  })

  it('adopts items appended later and cleans up on disconnect', async () => {
    const element = mount(markup, LumenReorderableListElement)
    const added = document.createElement('li')

    added.dataset.value = 'p4'

    added.textContent = 'Photo 4'

    element.append(added)

    await Promise.resolve()
    await Promise.resolve()

    expect(element.order).toEqual(['p1', 'p2', 'p3', 'p4'])
    expect(added.querySelector('[data-slot="reorderable-list-handle"]')?.getAttribute('aria-label')).toBe(
      'Reorder Photo 4'
    )

    element.remove()

    expect(element.querySelector('[data-slot="reorderable-list-handle"]')).toBeNull()
  })
})

describe('lumen-selection-bar', () => {
  it('hides at 0, pluralizes the count, and moves children into actions', async () => {
    const element = mount(
      `
<lumen-selection-bar count="0" label-one="{count} photo selected" label-other="{count} photos selected">
  <button type="button">Delete</button>
</lumen-selection-bar>`,
      LumenSelectionBarElement
    )
    const panel = element.querySelector<HTMLElement>('[data-slot="selection-bar-panel"]')

    expect(element.classList.contains('ui-selection-bar')).toBe(true)
    expect(panel?.hidden).toBe(true)
    expect(panel?.getAttribute('role')).toBe('group')
    expect(element.querySelector('[data-slot="selection-bar-actions"] button')?.textContent).toBe('Delete')
    expect(element.dataset.placement).toBe('container')

    element.count = 1
    await Promise.resolve()

    expect(panel?.hidden).toBe(false)
    expect(element.querySelector('[data-slot="selection-bar-count"]')?.textContent).toBe('1 photo selected')

    element.setAttribute('count', '4')
    await Promise.resolve()

    expect(element.querySelector('[data-slot="selection-bar-count"]')?.textContent).toBe('4 photos selected')
  })

  it('announces politely and dispatches ui:selection-clear from the button and Escape', async () => {
    vi.useFakeTimers()

    const element = mount(
      '<lumen-selection-bar count="2" clear-on-escape clear-label="Deselect all" placement="viewport"></lumen-selection-bar>',
      LumenSelectionBarElement
    )
    const listener = vi.fn()
    const clear = button(element, '[data-slot="selection-bar-clear"]')

    element.addEventListener('ui:selection-clear', listener)

    expect(clear.textContent).toBe('Deselect all')
    expect(element.dataset.placement).toBe('viewport')
    expect(element.querySelector<HTMLElement>('[data-slot="selection-bar-actions"]')?.hidden).toBe(true)

    element.count = 5
    await Promise.resolve()
    vi.advanceTimersByTime(1000)

    expect(element.querySelector('[data-slot="selection-bar-status"]')?.textContent).toBe('5 selected')

    clear.click()
    key(clear, 'Escape')

    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('clearable="false" hides the clear button', () => {
    const element = mount(
      '<lumen-selection-bar count="1" clearable="false"></lumen-selection-bar>',
      LumenSelectionBarElement
    )

    expect(button(element, '[data-slot="selection-bar-clear"]').hidden).toBe(true)
  })
})
