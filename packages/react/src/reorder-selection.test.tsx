// @vitest-environment jsdom
// cspell:words Reordenar

import type { LumenReorderDetail } from '@santi020k/lumen-core'
import { act, type ReactNode, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import { ReorderableList, type ReorderableListItem, SelectionBar } from './index.js'

Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)

const photos: ReorderableListItem[] = [
  { id: 'p1', label: 'Photo 1' },
  { id: 'p2', label: 'Photo 2' },
  { id: 'p3', label: 'Photo 3' },
  { id: 'p4', label: 'Photo 4' },
  { id: 'p5', label: 'Photo 5' }
]

const refreshedPhotos: { name: string; items: ReorderableListItem[] }[] = [
  { name: 'an appended item', items: [...photos, { id: 'p6', label: 'Photo 6' }] },
  { name: 'a removed item', items: photos.filter(item => item.id !== 'p5') },
  { name: 'the grabbed item being removed', items: photos.filter(item => item.id !== 'p1') },
  { name: 'a replaced item', items: [...photos.slice(0, 4), { id: 'p6', label: 'Photo 6' }] },
  { name: 'an external reorder', items: [...photos].reverse() }
]

/** A parent that accepts every reorder into its own state. */
const Controlled = () => {
  const [items, setItems] = useState(photos)

  return (
    <ReorderableList
      items={items}
      label="Photos"
      moveButtons
      onReorder={(_detail, next) => {
        setItems(next)
      }}
    />
  )
}

let root: Root | undefined
let host: HTMLElement

beforeEach(() => {
  host = document.createElement('div')

  document.body.append(host)
})

afterEach(() => {
  act(() => {
    root?.unmount()
  })

  root = undefined

  document.body.replaceChildren()

  vi.useRealTimers()
})

const mount = (node: ReactNode): void => {
  act(() => {
    root = createRoot(host)

    root.render(node)
  })
}

const order = (): string[] =>
  Array.from(host.querySelectorAll<HTMLElement>('[data-slot="reorderable-list-item"]')).map(
    item => item.dataset.value ?? ''
  )

const control = (id: string, slot: string): HTMLButtonElement => {
  const element = host.querySelector(`[data-value="${id}"] [data-slot="${slot}"]`)

  if (!(element instanceof HTMLButtonElement)) throw new Error(`Expected ${slot} for ${id}`)

  return element
}

const status = (): string => host.querySelector('[data-slot="reorderable-list-status"]')?.textContent ?? ''

const press = (target: Element, key: string): void => {
  act(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key }))
  })
}

const click = (target: HTMLElement): void => {
  act(() => {
    target.click()
  })
}

const pointer = (target: Element, type: string, clientY: number): void => {
  act(() => {
    target.dispatchEvent(
      Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
        button: 0,
        clientX: 0,
        clientY,
        pointerId: 1,
        pointerType: 'touch'
      })
    )
  })
}

const mockReorderGeometry = (): void => {
  for (const item of host.querySelectorAll<HTMLElement>('[data-slot="reorderable-list-item"]')) {
    item.getBoundingClientRect = () => {
      const index = Array.from(item.parentElement?.children ?? []).indexOf(item)

      return DOMRect.fromRect({ height: 40, width: 200, x: 0, y: index * 40 })
    }
  }
}

const reorderStages = ['keyboard', 'pending pointer', 'active pointer'] as const

const startReorder = (stage: (typeof reorderStages)[number]): void => {
  const handle = control('p1', 'reorderable-list-handle')

  if (stage === 'keyboard') {
    click(handle)
    press(handle, 'ArrowDown')
  } else {
    pointer(handle, 'pointerdown', 20)

    if (stage === 'active pointer') pointer(handle, 'pointermove', 105)
  }
}

describe('ReorderableList', () => {
  it('server render keeps controls hidden and names the list and handles', () => {
    const markup = renderToStaticMarkup(<ReorderableList defaultItems={photos} label="Photos" />)
    const container = document.createElement('div')

    container.innerHTML = markup

    const handle = container.querySelector<HTMLButtonElement>('[data-slot="reorderable-list-handle"]')

    expect(container.querySelector('ol')?.getAttribute('aria-label')).toBe('Photos')
    expect(handle?.hidden).toBe(true)
    expect(handle?.getAttribute('aria-label')).toBe('Reorder Photo 1')
    expect(container.querySelector('[data-slot="reorderable-list-status"]')?.getAttribute('aria-live')).toBe('polite')
    expect(container.querySelector('.ui-reorderable-list')?.getAttribute('data-ui-owner')).toBe('react')
  })

  it('uncontrolled keyboard grab, move, and drop reports one reorder', () => {
    const onReorder = vi.fn<(detail: LumenReorderDetail, items: ReorderableListItem[]) => void>()

    mount(<ReorderableList defaultItems={photos} label="Photos" onReorder={onReorder} />)

    const handle = control('p3', 'reorderable-list-handle')

    expect(handle.hidden).toBe(false)

    act(() => {
      handle.focus()
    })

    click(handle)

    expect(handle.getAttribute('aria-pressed')).toBe('true')
    expect(status()).toBe('Grabbed Photo 3. Position 3 of 5.')

    press(handle, 'ArrowUp')

    expect(order()).toEqual(['p1', 'p3', 'p2', 'p4', 'p5'])
    expect(status()).toBe('Moved Photo 3 to position 2 of 5.')
    expect(document.activeElement).toBe(control('p3', 'reorderable-list-handle'))
    expect(onReorder).not.toHaveBeenCalled()

    click(control('p3', 'reorderable-list-handle'))

    expect(onReorder).toHaveBeenCalledOnce()
    expect(onReorder.mock.calls[0]?.[0]).toEqual({ from: 2, id: 'p3', order: ['p1', 'p3', 'p2', 'p4', 'p5'], to: 1 })
    expect(onReorder.mock.calls[0]?.[1].map(item => item.id)).toEqual(['p1', 'p3', 'p2', 'p4', 'p5'])
    expect(order()).toEqual(['p1', 'p3', 'p2', 'p4', 'p5'])
    expect(status()).toBe('Dropped Photo 3 at position 2 of 5.')
  })

  it('boundaries clamp and Escape cancels back to the original order', () => {
    const onReorder = vi.fn()

    mount(<ReorderableList defaultItems={photos} label="Photos" onReorder={onReorder} />)

    const handle = control('p1', 'reorderable-list-handle')

    act(() => {
      handle.focus()
    })

    click(handle)
    press(handle, 'ArrowUp')

    expect(order()).toEqual(['p1', 'p2', 'p3', 'p4', 'p5'])

    press(handle, 'End')
    press(handle, 'ArrowDown')

    expect(order()).toEqual(['p2', 'p3', 'p4', 'p5', 'p1'])

    press(control('p1', 'reorderable-list-handle'), 'Escape')

    expect(order()).toEqual(['p1', 'p2', 'p3', 'p4', 'p5'])
    expect(status()).toBe('Reorder canceled. Photo 1 returned to position 1 of 5.')
    expect(onReorder).not.toHaveBeenCalled()
  })

  it('controlled items only change when the parent accepts the reorder', () => {
    const onReorder = vi.fn()

    mount(<ReorderableList items={photos} label="Photos" onReorder={onReorder} />)

    const handle = control('p1', 'reorderable-list-handle')

    act(() => {
      handle.focus()
    })

    click(handle)
    press(handle, 'ArrowDown')
    click(control('p1', 'reorderable-list-handle'))

    expect(onReorder).toHaveBeenCalledOnce()
    expect(order()).toEqual(['p1', 'p2', 'p3', 'p4', 'p5'])

    act(() => {
      root?.render(<Controlled />)
    })

    click(control('p2', 'reorderable-list-move-up'))

    expect(order()).toEqual(['p2', 'p1', 'p3', 'p4', 'p5'])
    expect(control('p2', 'reorderable-list-move-up').getAttribute('aria-disabled')).toBe('true')
    expect(status()).toBe('Moved Photo 2 to position 1 of 5.')
  })

  it('pointer drag reorders live and commits on release; cancel restores', () => {
    const onReorder = vi.fn()

    mount(<ReorderableList defaultItems={photos} label="Photos" onReorder={onReorder} />)

    for (const item of host.querySelectorAll<HTMLElement>('[data-slot="reorderable-list-item"]')) {
      item.getBoundingClientRect = () => {
        const index = Array.from(item.parentElement?.children ?? []).indexOf(item)

        return DOMRect.fromRect({ height: 40, width: 200, x: 0, y: index * 40 })
      }
    }

    const handle = control('p1', 'reorderable-list-handle')

    pointer(handle, 'pointerdown', 20)
    pointer(handle, 'pointermove', 105)

    expect(host.querySelector('.ui-reorderable-list')?.getAttribute('data-state')).toBe('dragging')
    expect(order()).toEqual(['p2', 'p3', 'p1', 'p4', 'p5'])

    pointer(handle, 'pointerup', 105)
    click(handle)

    expect(onReorder).toHaveBeenCalledOnce()
    expect(onReorder.mock.calls[0]?.[0]).toMatchObject({ from: 0, to: 2 })
    expect(handle.getAttribute('aria-pressed')).toBe('false')

    pointer(handle, 'pointerdown', 100)
    pointer(handle, 'pointermove', 0)

    expect(order()[0]).toBe('p1')

    pointer(handle, 'pointercancel', 0)

    expect(order()).toEqual(['p2', 'p3', 'p1', 'p4', 'p5'])
    expect(onReorder).toHaveBeenCalledOnce()
  })

  it.each(refreshedPhotos)('cancels a keyboard reorder after $name', ({ items }) => {
    const onReorder = vi.fn<(detail: LumenReorderDetail, items: ReorderableListItem[]) => void>()

    mount(<ReorderableList items={photos} label="Photos" onReorder={onReorder} />)

    click(control('p1', 'reorderable-list-handle'))
    press(control('p1', 'reorderable-list-handle'), 'ArrowDown')

    act(() => {
      root?.render(<ReorderableList items={items} label="Photos" onReorder={onReorder} />)
    })

    expect(order()).toEqual(items.map(item => item.id))
    expect(host.querySelector('.ui-reorderable-list')?.hasAttribute('data-state')).toBe(false)
    expect(host.querySelector('[aria-pressed="true"]')).toBeNull()
    expect(onReorder).not.toHaveBeenCalled()

    const first = items[0]

    if (!first) throw new Error('Expected a remaining photo')

    // A subsequent grab starts from the refreshed list and can commit all of its current items.
    click(control(first.id, 'reorderable-list-handle'))

    expect(onReorder).not.toHaveBeenCalled()

    press(control(first.id, 'reorderable-list-handle'), 'End')
    click(control(first.id, 'reorderable-list-handle'))

    expect(onReorder).toHaveBeenCalledOnce()
    expect(onReorder.mock.calls[0]?.[1]).toEqual([...items.slice(1), first])
  })

  it.each(refreshedPhotos)('cancels a pointer reorder after $name', ({ items }) => {
    const onReorder = vi.fn<(detail: LumenReorderDetail, items: ReorderableListItem[]) => void>()

    mount(<ReorderableList items={photos} label="Photos" onReorder={onReorder} />)

    for (const item of host.querySelectorAll<HTMLElement>('[data-slot="reorderable-list-item"]')) {
      item.getBoundingClientRect = () => {
        const index = Array.from(item.parentElement?.children ?? []).indexOf(item)

        return DOMRect.fromRect({ height: 40, width: 200, x: 0, y: index * 40 })
      }
    }

    const handle = control('p1', 'reorderable-list-handle')

    pointer(handle, 'pointerdown', 20)
    pointer(handle, 'pointermove', 105)

    expect(host.querySelector('.ui-reorderable-list')?.getAttribute('data-state')).toBe('dragging')

    act(() => {
      root?.render(<ReorderableList items={items} label="Photos" onReorder={onReorder} />)
    })

    const list = host.querySelector('[data-slot="reorderable-list"]')

    if (!list) throw new Error('Expected a reorderable list')

    pointer(list, 'pointerup', 105)
    click(handle)

    expect(order()).toEqual(items.map(item => item.id))
    expect(host.querySelector('.ui-reorderable-list')?.hasAttribute('data-state')).toBe(false)
    expect(host.querySelector('[aria-pressed="true"]')).toBeNull()
    expect(onReorder).not.toHaveBeenCalled()

    const first = items[0]

    if (!first) throw new Error('Expected a remaining photo')

    click(control(first.id, 'reorderable-list-handle'))

    expect(control(first.id, 'reorderable-list-handle').getAttribute('aria-pressed')).toBe('true')
    expect(onReorder).not.toHaveBeenCalled()
  })

  it('keeps a grab across content updates and commits the latest item content', () => {
    const onReorder = vi.fn<(detail: LumenReorderDetail, items: ReorderableListItem[]) => void>()
    const updated = photos.map(item => ({ ...item, label: `${item.label} updated` }))

    mount(<ReorderableList items={photos} label="Photos" onReorder={onReorder} />)

    click(control('p1', 'reorderable-list-handle'))
    press(control('p1', 'reorderable-list-handle'), 'End')

    act(() => {
      root?.render(<ReorderableList items={updated} label="Photos" onReorder={onReorder} />)
    })

    expect(control('p1', 'reorderable-list-handle').getAttribute('aria-pressed')).toBe('true')
    expect(order()).toEqual(['p2', 'p3', 'p4', 'p5', 'p1'])

    click(control('p1', 'reorderable-list-handle'))

    expect(onReorder).toHaveBeenCalledOnce()
    expect(onReorder.mock.calls[0]?.[1]).toEqual([...updated.slice(1), ...updated.slice(0, 1)])
  })

  it.each(reorderStages)('cancels a %s reorder when its item becomes disabled', stage => {
    const onReorder = vi.fn<(detail: LumenReorderDetail, items: ReorderableListItem[]) => void>()
    const disabled = photos.map(item => ({ ...item, disabled: item.id === 'p1' }))

    mount(<ReorderableList items={photos} label="Photos" onReorder={onReorder} />)
    mockReorderGeometry()
    startReorder(stage)

    act(() => {
      root?.render(<ReorderableList items={disabled} label="Photos" onReorder={onReorder} />)
    })

    const list = host.querySelector('[data-slot="reorderable-list"]')

    if (!list) throw new Error('Expected a reorderable list')

    expect(control('p1', 'reorderable-list-handle').disabled).toBe(true)
    expect(order()).toEqual(photos.map(item => item.id))
    expect(list.hasAttribute('data-state')).toBe(false)
    expect(host.querySelector('[aria-pressed="true"]')).toBeNull()

    press(list, 'End')
    pointer(list, 'pointermove', 200)
    pointer(list, 'pointerup', 200)
    click(control('p1', 'reorderable-list-handle'))

    expect(onReorder).not.toHaveBeenCalled()
    expect(list.hasAttribute('data-state')).toBe(false)

    // The disabled handle receives no synthetic click, so another handle must work immediately.
    click(control('p2', 'reorderable-list-handle'))

    expect(control('p2', 'reorderable-list-handle').getAttribute('aria-pressed')).toBe('true')

    press(control('p2', 'reorderable-list-handle'), 'Escape')

    act(() => {
      root?.render(<ReorderableList items={photos} label="Photos" onReorder={onReorder} />)
    })

    // Re-enabling cannot resume the canceled pointer gesture or keyboard session.
    pointer(list, 'pointermove', 200)
    pointer(list, 'pointerup', 200)

    expect(list.hasAttribute('data-state')).toBe(false)
    expect(onReorder).not.toHaveBeenCalled()

    click(control('p1', 'reorderable-list-handle'))

    expect(control('p1', 'reorderable-list-handle').getAttribute('aria-pressed')).toBe('true')

    press(control('p1', 'reorderable-list-handle'), 'End')
    click(control('p1', 'reorderable-list-handle'))

    expect(onReorder).toHaveBeenCalledOnce()
    expect(onReorder.mock.calls[0]?.[1]).toEqual([...photos.slice(1), ...photos.slice(0, 1)])
  })

  it.each(reorderStages)('preserves a %s reorder when another item becomes disabled', stage => {
    const onReorder = vi.fn<(detail: LumenReorderDetail, items: ReorderableListItem[]) => void>()
    const updated = photos.map(item => ({ ...item, disabled: item.id === 'p4', label: `${item.label} updated` }))

    mount(<ReorderableList items={photos} label="Photos" onReorder={onReorder} />)
    mockReorderGeometry()
    startReorder(stage)

    act(() => {
      root?.render(<ReorderableList items={updated} label="Photos" onReorder={onReorder} />)
    })

    expect(control('p4', 'reorderable-list-handle').disabled).toBe(true)

    const handle = control('p1', 'reorderable-list-handle')

    expect(handle.getAttribute('aria-pressed')).toBe(String(stage !== 'pending pointer'))

    if (stage === 'keyboard') {
      press(handle, 'End')
      click(handle)
    } else {
      pointer(handle, 'pointermove', 200)
      pointer(handle, 'pointerup', 200)
      click(handle)
    }

    expect(onReorder).toHaveBeenCalledOnce()
    expect(onReorder.mock.calls[0]?.[1]).toEqual([...updated.slice(1), ...updated.slice(0, 1)])
  })

  it('disabled items cannot be grabbed and localized labels apply', () => {
    mount(
      <ReorderableList
        defaultItems={[
          { disabled: true, id: 'a', label: 'Alpha' },
          { id: 'b', label: 'Beta' }
        ]}
        label="Lista"
        labels={{ handle: 'Reordenar {item}' }}
      />
    )

    const handle = control('a', 'reorderable-list-handle')

    expect(handle.disabled).toBe(true)
    expect(handle.getAttribute('aria-label')).toBe('Reordenar Alpha')
  })
})

describe('SelectionBar', () => {
  it('is hidden at 0 and removed from the accessibility tree', () => {
    const container = document.createElement('div')

    container.innerHTML = renderToStaticMarkup(
      <SelectionBar count={0} onClear={() => undefined}>
        <button type="button">Delete</button>
      </SelectionBar>
    )

    const panel = container.querySelector<HTMLElement>('[data-slot="selection-bar-panel"]')

    expect(panel?.hidden).toBe(true)
    expect(container.querySelector('.ui-selection-bar')?.getAttribute('data-state')).toBe('closed')
    expect(container.querySelector('[data-slot="selection-bar-status"]')?.closest('[hidden]')).toBeNull()
  })

  it('pluralizes the count and renders actions and the clear button', () => {
    const container = document.createElement('div')

    container.innerHTML = renderToStaticMarkup(
      <SelectionBar
        count={1}
        label={{ one: '{count} photo selected', other: '{count} photos selected' }}
        locale="en"
        onClear={() => undefined}
        placement="viewport"
      >
        <button type="button">Delete</button>
      </SelectionBar>
    )

    expect(container.querySelector('[data-slot="selection-bar-count"]')?.textContent).toBe('1 photo selected')
    expect(container.querySelector('[data-slot="selection-bar-panel"]')?.getAttribute('aria-label')).toBe(
      'Selection actions'
    )
    expect(container.querySelector('[data-slot="selection-bar-actions"] button')?.textContent).toBe('Delete')
    expect(container.querySelector('[data-slot="selection-bar-clear"]')?.textContent).toBe('Clear selection')
    expect(container.querySelector('.ui-selection-bar')?.getAttribute('data-placement')).toBe('viewport')
  })

  it('announces throttled count changes and clears by button and Escape', () => {
    vi.useFakeTimers()

    const onClear = vi.fn()

    mount(<SelectionBar announceDelay={200} clearOnEscape count={1} onClear={onClear} />)

    const status = (): string => host.querySelector('[data-slot="selection-bar-status"]')?.textContent ?? ''

    act(() => {
      root?.render(<SelectionBar announceDelay={200} clearOnEscape count={2} onClear={onClear} />)
    })

    act(() => {
      root?.render(<SelectionBar announceDelay={200} clearOnEscape count={3} onClear={onClear} />)
    })

    expect(status()).toBe('')

    act(() => {
      vi.advanceTimersByTime(200)
    })

    expect(status()).toBe('3 selected')

    const clear = host.querySelector<HTMLButtonElement>('[data-slot="selection-bar-clear"]')

    if (!clear) throw new Error('Expected a clear button')

    click(clear)

    expect(onClear).toHaveBeenCalledOnce()

    press(clear, 'Escape')

    expect(onClear).toHaveBeenCalledTimes(2)

    act(() => {
      root?.render(<SelectionBar announceDelay={200} clearOnEscape count={0} onClear={onClear} />)
    })

    act(() => {
      vi.advanceTimersByTime(200)
    })

    expect(status()).toBe('Selection cleared')
    expect(host.querySelector<HTMLElement>('[data-slot="selection-bar-panel"]')?.hidden).toBe(true)
  })

  it('returns focus to the previous control when it hides around the focus', () => {
    const outside = document.createElement('button')

    document.body.prepend(outside)

    mount(<SelectionBar count={2} onClear={() => undefined} />)

    act(() => {
      outside.focus()
    })

    act(() => {
      host.querySelector<HTMLButtonElement>('[data-slot="selection-bar-clear"]')?.focus()
    })

    act(() => {
      root?.render(<SelectionBar count={0} onClear={() => undefined} />)
    })

    expect(document.activeElement).toBe(outside)
  })

  it('a consumer onBlur runs and does not stop focus tracking', () => {
    const before = document.createElement('button')
    const after = document.createElement('button')
    const onBlur = vi.fn()

    document.body.prepend(before)

    document.body.append(after)

    mount(<SelectionBar count={2} onBlur={onBlur} onClear={() => undefined} />)

    act(() => {
      before.focus()
    })

    act(() => {
      host.querySelector<HTMLButtonElement>('[data-slot="selection-bar-clear"]')?.focus()
    })

    act(() => {
      after.focus()
    })

    act(() => {
      root?.render(<SelectionBar count={0} onBlur={onBlur} onClear={() => undefined} />)
    })

    expect(onBlur).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(after)
  })

  it('locale formats the count without declaring the content language', () => {
    expect(renderToStaticMarkup(<SelectionBar count={2} locale="ar" />)).not.toContain('lang=')
  })

  it('cleanup cancels a pending announcement', () => {
    vi.useFakeTimers()

    mount(<SelectionBar announceDelay={200} count={1} />)

    act(() => {
      root?.render(<SelectionBar announceDelay={200} count={2} />)
    })

    const status = host.querySelector('[data-slot="selection-bar-status"]')

    act(() => {
      root?.unmount()
    })

    root = undefined

    act(() => {
      vi.advanceTimersByTime(500)
    })

    expect(status?.textContent ?? '').toBe('')
  })
})
