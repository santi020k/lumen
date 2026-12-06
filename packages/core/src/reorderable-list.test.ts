// @vitest-environment jsdom
// cspell:words Reordenar Tomado
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import {
  createLumenReorderableListController,
  createLumenReorderDetail,
  formatLumenReorderMessage,
  type LumenReorderableListController,
  type LumenReorderDetail,
  lumenReorderableListLabels,
  moveLumenReorderableItem,
  resolveLumenReorderableListLabels,
  resolveLumenReorderKey,
  resolveLumenReorderKeyTarget,
  resolveLumenReorderPointerIndex
} from './reorderable-list.js'

const isReorderDetail = (value: unknown): value is LumenReorderDetail =>
  typeof value === 'object' && value !== null && 'id' in value && 'order' in value && Array.isArray(value.order)

describe('reorder helpers', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c', disabled: true }, { id: 'd' }]

  it('moves by index without mutating, reusing the media move rules', () => {
    expect(moveLumenReorderableItem(items, 0, 3).map(item => item.id)).toEqual(['b', 'c', 'd', 'a'])
    expect(items.map(item => item.id)).toEqual(['a', 'b', 'c', 'd'])
    expect(moveLumenReorderableItem(items, 2, 0).map(item => item.id)).toEqual(['a', 'b', 'c', 'd'])
  })

  it.each([
    [-1, 0],
    [9, 0],
    [0, -1],
    [0, 4],
    [0.5, 1],
    [0, Number.NaN]
  ])('ignores the out-of-range move %s -> %s', (from, to) => {
    expect(moveLumenReorderableItem(items, from, to).map(item => item.id)).toEqual(['a', 'b', 'c', 'd'])
  })

  it('creates a detail only when the order changed', () => {
    expect(createLumenReorderDetail(['b', 'a'], 'a', 0)).toEqual({ from: 0, id: 'a', order: ['b', 'a'], to: 1 })
    expect(createLumenReorderDetail(['a', 'b'], 'a', 0)).toBeNull()
    expect(createLumenReorderDetail(['a', 'b'], 'missing', 0)).toBeNull()
  })

  it('maps keys and clamps keyboard targets at both ends', () => {
    expect(['ArrowUp', 'ArrowDown', 'Home', 'End', 'Escape', 'Enter', ' '].map(resolveLumenReorderKey)).toEqual([
      'previous',
      'next',
      'first',
      'last',
      'cancel',
      undefined,
      undefined
    ])
    expect(resolveLumenReorderKeyTarget('previous', 0, 5)).toBe(0)
    expect(resolveLumenReorderKeyTarget('next', 4, 5)).toBe(4)
    expect(resolveLumenReorderKeyTarget('next', 1, 5)).toBe(2)
    expect(resolveLumenReorderKeyTarget('first', 3, 5)).toBe(0)
    expect(resolveLumenReorderKeyTarget('last', 0, 5)).toBe(4)
    expect(resolveLumenReorderKeyTarget('last', 0, 0)).toBe(0)
  })

  it('resolves a pointer position against the midpoints of the other items', () => {
    expect(resolveLumenReorderPointerIndex([20, 60, 100], 0, 1)).toBe(0)
    expect(resolveLumenReorderPointerIndex([20, 60, 100], 70, 0)).toBe(2)
    expect(resolveLumenReorderPointerIndex([20, 60, 100], 500, 0)).toBe(3)
    expect(resolveLumenReorderPointerIndex([20, Number.NaN, 100], 70, 0)).toBe(1)
    expect(resolveLumenReorderPointerIndex([20, 60], Number.NaN, 1)).toBe(1)
  })

  it('formats localized announcements with one-based positions', () => {
    const labels = resolveLumenReorderableListLabels({ moved: '{item} → {position}/{count}', dropped: '' })

    expect(formatLumenReorderMessage(labels, 'moved', 'Photo 3', 1, 5)).toBe('Photo 3 → 2/5')
    expect(formatLumenReorderMessage(labels, 'dropped', 'Photo 3', 1, 5)).toBe('Dropped Photo 3 at position 2 of 5.')
    expect(formatLumenReorderMessage(lumenReorderableListLabels, 'moved', 'Photo 3', 1, 5)).toBe(
      'Moved Photo 3 to position 2 of 5.'
    )
  })
})

const render = (attributes = ''): HTMLElement => {
  document.body.innerHTML = `
    <div data-ui-reorderable-list ${attributes}>
      <ol data-slot="reorderable-list-items" aria-label="Photos">
        <li data-slot="reorderable-list-item" data-value="p1" data-label="Photo 1">Photo 1</li>
        <li data-slot="reorderable-list-item" data-value="p2" data-label="Photo 2">Photo 2</li>
        <li data-slot="reorderable-list-item" data-value="p3" data-label="Photo 3">Photo 3</li>
        <li data-slot="reorderable-list-item" data-value="p4" data-label="Photo 4">Photo 4</li>
        <li data-slot="reorderable-list-item" data-value="p5" data-label="Photo 5">Photo 5</li>
      </ol>
    </div>`

  const root = document.querySelector('[data-ui-reorderable-list]')

  if (!(root instanceof HTMLElement)) throw new Error('Expected a list root')

  return root
}

const order = (root: HTMLElement): string[] =>
  Array.from(root.querySelectorAll<HTMLElement>('[data-slot="reorderable-list-item"]')).map(
    item => item.dataset.value ?? ''
  )

const control = (root: HTMLElement, value: string, slot: string): HTMLButtonElement => {
  const element = root.querySelector(`[data-value="${value}"] [data-slot="${slot}"]`)

  if (!(element instanceof HTMLButtonElement)) throw new Error(`Expected ${slot} for ${value}`)

  return element
}

const key = (target: Element, name: string): void => {
  target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: name }))
}

const status = (root: HTMLElement): string =>
  root.querySelector('[data-slot="reorderable-list-status"]')?.textContent ?? ''

const pointer = (target: Element, type: string, clientY: number, pointerId = 1): void => {
  target.dispatchEvent(
    Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
      button: 0,
      clientX: 0,
      clientY,
      pointerId,
      pointerType: 'mouse'
    })
  )
}

// jsdom has no layout: give each item a 40px row from its current DOM position.
const layoutRows = (root: HTMLElement): void => {
  for (const item of root.querySelectorAll<HTMLElement>('[data-slot="reorderable-list-item"]')) {
    item.getBoundingClientRect = () => {
      const index = Array.from(item.parentElement?.children ?? []).indexOf(item)

      return DOMRect.fromRect({ height: 40, width: 200, x: 0, y: index * 40 })
    }
  }
}

let controller: LumenReorderableListController | undefined

afterEach(() => {
  controller?.destroy()

  controller = undefined

  document.body.replaceChildren()
})

describe('createLumenReorderableListController', () => {
  it('adds labelled handles, hidden move buttons, instructions, and a polite status region', () => {
    const root = render()

    controller = createLumenReorderableListController(root)

    const handle = control(root, 'p2', 'reorderable-list-handle')
    const instructions = root.querySelector('[data-slot="reorderable-list-instructions"]')

    expect(handle.hidden).toBe(false)
    expect(handle.getAttribute('aria-label')).toBe('Reorder Photo 2')
    expect(handle.getAttribute('aria-pressed')).toBe('false')
    expect(handle.getAttribute('aria-describedby')).toBe(instructions?.id)
    expect(instructions?.textContent).toContain('Escape to cancel')
    expect(root.querySelector('[data-slot="reorderable-list-moves"]')?.hasAttribute('hidden')).toBe(true)
    expect(root.querySelector('[data-slot="reorderable-list-status"]')?.getAttribute('aria-live')).toBe('polite')
    expect(root.dataset.enhanced).toBe('true')
  })

  it('draws generated grips and move buttons with decorative catalog icons', () => {
    const root = render()

    controller = createLumenReorderableListController(root)

    const iconClass = (slot: string): string | null | undefined =>
      control(root, 'p2', slot).querySelector('svg')?.getAttribute('class')

    expect(iconClass('reorderable-list-handle')).toBe('ui-icon__svg lucide-grip-vertical')
    expect(iconClass('reorderable-list-move-up')).toBe('ui-icon__svg lucide-chevron-up')
    expect(iconClass('reorderable-list-move-down')).toBe('ui-icon__svg lucide-chevron-down')
    expect(control(root, 'p2', 'reorderable-list-handle').querySelector('svg')?.getAttribute('aria-hidden')).toBe(
      'true'
    )
    expect(control(root, 'p2', 'reorderable-list-handle').querySelectorAll('circle')).toHaveLength(6)
  })

  it('grabs, moves, and drops by keyboard, announcing each step and emitting one event', () => {
    const root = render()
    const events: LumenReorderDetail[] = []

    root.addEventListener('ui:reorder', event => {
      const detail: unknown = event instanceof CustomEvent ? event.detail : undefined

      if (isReorderDetail(detail)) events.push(detail)
    })

    controller = createLumenReorderableListController(root)

    const handle = control(root, 'p3', 'reorderable-list-handle')

    handle.focus()
    handle.click()

    expect(handle.getAttribute('aria-pressed')).toBe('true')
    expect(root.querySelector('[data-value="p3"]')?.getAttribute('data-state')).toBe('grabbed')
    expect(status(root)).toBe('Grabbed Photo 3. Position 3 of 5.')

    key(handle, 'ArrowUp')

    expect(order(root)).toEqual(['p1', 'p3', 'p2', 'p4', 'p5'])
    expect(status(root)).toBe('Moved Photo 3 to position 2 of 5.')
    expect(document.activeElement).toBe(handle)
    expect(events).toEqual([])

    handle.click()

    expect(events).toEqual([{ from: 2, id: 'p3', order: ['p1', 'p3', 'p2', 'p4', 'p5'], to: 1 }])
    expect(status(root)).toBe('Dropped Photo 3 at position 2 of 5.')
    expect(handle.getAttribute('aria-pressed')).toBe('false')
    expect(root.dataset.state).toBeUndefined()
  })

  it('stops at the top and bottom boundaries and supports Home and End', () => {
    const root = render()

    controller = createLumenReorderableListController(root)

    const first = control(root, 'p1', 'reorderable-list-handle')

    first.focus()
    first.click()
    key(first, 'ArrowUp')

    expect(order(root)).toEqual(['p1', 'p2', 'p3', 'p4', 'p5'])

    key(first, 'End')

    expect(order(root)).toEqual(['p2', 'p3', 'p4', 'p5', 'p1'])

    key(first, 'ArrowDown')

    expect(order(root)).toEqual(['p2', 'p3', 'p4', 'p5', 'p1'])
    expect(status(root)).toBe('Moved Photo 1 to position 5 of 5.')

    key(first, 'Home')

    expect(order(root)).toEqual(['p1', 'p2', 'p3', 'p4', 'p5'])
  })

  it('Escape cancels and restores the original order without an event', () => {
    const root = render()
    const listener = vi.fn()

    root.addEventListener('ui:reorder', listener)

    controller = createLumenReorderableListController(root)

    const handle = control(root, 'p2', 'reorderable-list-handle')

    handle.focus()
    handle.click()
    key(handle, 'ArrowDown')
    key(handle, 'ArrowDown')
    key(handle, 'Escape')

    expect(order(root)).toEqual(['p1', 'p2', 'p3', 'p4', 'p5'])
    expect(listener).not.toHaveBeenCalled()
    expect(status(root)).toBe('Reorder canceled. Photo 2 returned to position 2 of 5.')
    expect(handle.getAttribute('aria-pressed')).toBe('false')
  })

  it('a canceled ui:reorder event puts the previous order back', () => {
    const root = render()

    root.addEventListener('ui:reorder', event => {
      event.preventDefault()
    })

    controller = createLumenReorderableListController(root)

    const handle = control(root, 'p1', 'reorderable-list-handle')

    handle.focus()
    handle.click()
    key(handle, 'ArrowDown')
    handle.click()

    expect(order(root)).toEqual(['p1', 'p2', 'p3', 'p4', 'p5'])
  })

  it('drags with a pointer, reordering live and committing on release', () => {
    const root = render()
    const events: LumenReorderDetail[] = []

    root.addEventListener('ui:reorder', event => {
      const detail: unknown = event instanceof CustomEvent ? event.detail : undefined

      if (isReorderDetail(detail)) events.push(detail)
    })

    controller = createLumenReorderableListController(root)

    layoutRows(root)

    const handle = control(root, 'p1', 'reorderable-list-handle')

    pointer(handle, 'pointerdown', 20)
    pointer(handle, 'pointermove', 22)

    expect(root.dataset.state).toBeUndefined()

    pointer(handle, 'pointermove', 105)

    expect(root.dataset.state).toBe('dragging')
    expect(root.querySelector('[data-value="p1"]')?.getAttribute('data-state')).toBe('dragging')
    expect(order(root)).toEqual(['p2', 'p3', 'p1', 'p4', 'p5'])

    pointer(handle, 'pointerup', 105)
    handle.click()

    expect(events).toEqual([{ from: 0, id: 'p1', order: ['p2', 'p3', 'p1', 'p4', 'p5'], to: 2 }])
    expect(handle.getAttribute('aria-pressed')).toBe('false')
    expect(status(root)).toBe('Dropped Photo 1 at position 3 of 5.')
  })

  it('pointer cancel restores the order', () => {
    const root = render()
    const listener = vi.fn()

    root.addEventListener('ui:reorder', listener)

    controller = createLumenReorderableListController(root)

    layoutRows(root)

    const handle = control(root, 'p5', 'reorderable-list-handle')

    pointer(handle, 'pointerdown', 180)
    pointer(handle, 'pointermove', 10)

    expect(order(root)[0]).toBe('p5')

    pointer(handle, 'pointercancel', 10)

    expect(order(root)).toEqual(['p1', 'p2', 'p3', 'p4', 'p5'])
    expect(listener).not.toHaveBeenCalled()
  })

  it('move buttons move one step, commit immediately, and disable at the ends', () => {
    const root = render('data-move-buttons')
    const events: LumenReorderDetail[] = []

    root.addEventListener('ui:reorder', event => {
      const detail: unknown = event instanceof CustomEvent ? event.detail : undefined

      if (isReorderDetail(detail)) events.push(detail)
    })

    controller = createLumenReorderableListController(root)

    expect(root.querySelector('[data-slot="reorderable-list-moves"]')?.hasAttribute('hidden')).toBe(false)
    expect(control(root, 'p1', 'reorderable-list-move-up').getAttribute('aria-disabled')).toBe('true')
    expect(control(root, 'p1', 'reorderable-list-move-down').getAttribute('aria-label')).toBe('Move Photo 1 down')

    const up = control(root, 'p2', 'reorderable-list-move-up')

    up.focus()
    up.click()

    expect(order(root)).toEqual(['p2', 'p1', 'p3', 'p4', 'p5'])
    expect(events).toEqual([{ from: 1, id: 'p2', order: ['p2', 'p1', 'p3', 'p4', 'p5'], to: 0 }])
    expect(status(root)).toBe('Moved Photo 2 to position 1 of 5.')
    expect(up.getAttribute('aria-disabled')).toBe('true')
    expect(document.activeElement).toBe(up)

    up.click()

    expect(events).toHaveLength(1)
  })

  it('disabled items cannot be grabbed or moved', () => {
    const root = render()

    root.querySelector('[data-value="p2"]')?.setAttribute('data-disabled', '')

    controller = createLumenReorderableListController(root)

    const handle = control(root, 'p2', 'reorderable-list-handle')

    expect(handle.disabled).toBe(true)

    handle.dispatchEvent(new MouseEvent('click', { bubbles: true }))

    expect(root.dataset.state).toBeUndefined()
  })

  it('reads localized copy from data-label attributes', () => {
    const root = render(
      'data-label-handle="Reordenar {item}" data-label-grabbed="Tomado {item}, {position} de {count}."'
    )

    controller = createLumenReorderableListController(root)

    const handle = control(root, 'p1', 'reorderable-list-handle')

    expect(handle.getAttribute('aria-label')).toBe('Reordenar Photo 1')

    handle.focus()
    handle.click()

    expect(status(root)).toBe('Tomado Photo 1, 1 de 5.')
  })

  it('wraps plain items, assigns missing values, and enhances items added later', async () => {
    document.body.innerHTML =
      '<div data-ui-reorderable-list><ul data-slot="reorderable-list-items"><li data-slot="reorderable-list-item">Alpha</li></ul></div>'

    const root = document.querySelector<HTMLElement>('[data-ui-reorderable-list]')

    if (!root) throw new Error('Expected a list root')

    controller = createLumenReorderableListController(root)

    const item = root.querySelector<HTMLElement>('[data-slot="reorderable-list-item"]')

    expect(item?.dataset.value).toMatch(/^ui-reorderable-item-/u)
    expect(item?.querySelector('[data-slot="reorderable-list-content"]')?.textContent).toBe('Alpha')
    expect(item?.querySelector('[data-slot="reorderable-list-handle"]')?.getAttribute('aria-label')).toBe(
      'Reorder Alpha'
    )

    const added = document.createElement('li')

    added.dataset.slot = 'reorderable-list-item'

    added.dataset.value = 'beta'

    added.textContent = 'Beta'

    root.querySelector('ul')?.append(added)

    await Promise.resolve()

    expect(added.querySelector('[data-slot="reorderable-list-handle"]')?.getAttribute('aria-label')).toBe(
      'Reorder Beta'
    )
  })

  it('blurring a grabbed handle cancels the move', () => {
    const root = render()
    const outside = document.createElement('button')

    document.body.append(outside)

    controller = createLumenReorderableListController(root)

    const handle = control(root, 'p1', 'reorderable-list-handle')

    handle.focus()
    handle.click()
    key(handle, 'ArrowDown')
    outside.focus()

    expect(order(root)).toEqual(['p1', 'p2', 'p3', 'p4', 'p5'])
    expect(root.dataset.state).toBeUndefined()
  })

  it('destroy removes generated parts and listeners', () => {
    const root = render()
    const listener = vi.fn()

    root.addEventListener('ui:reorder', listener)

    controller = createLumenReorderableListController(root)
    controller.destroy()

    expect(root.querySelector('[data-slot="reorderable-list-handle"]')).toBeNull()
    expect(root.querySelector('[data-slot="reorderable-list-status"]')).toBeNull()
    expect(root.dataset.enhanced).toBeUndefined()

    controller = undefined
  })
})
