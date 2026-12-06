// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Transfer, type TransferItem, type TransferProps } from './components.js'

let container: HTMLDivElement
let root: Root
const items: TransferItem[] = [
  { key: 'alpha', label: 'Alpha' },
  { key: 'beta', label: 'Beta' }
]
const initialTarget: TransferItem[] = [{ key: 'gamma', label: 'Gamma' }]

const run = async (action: () => void): Promise<void> => {
  await act(async () => {
    action()
    await Promise.resolve()
  })
}
const render = (props: TransferProps = {}) =>
  run(() => {
    root.render(
      <form>
        <Transfer items={items} name="members" targetItems={initialTarget} {...props} />
      </form>
    )
  })
const button = (side: string): HTMLButtonElement => {
  const found = container.querySelector<HTMLButtonElement>(`[data-ui-transfer-move="${side}"]`)

  if (!found) throw new Error(`Missing ${side} move button`)

  return found
}
const checkbox = (key: string): HTMLInputElement => {
  const found = [...container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')].find(
    input => input.value === key
  )

  if (!found) throw new Error(`Missing checkbox ${key}`)

  return found
}
const values = (side: string): string[] =>
  [...container.querySelectorAll<HTMLInputElement>(`[data-side="${side}"] input`)].map(input => input.value)
const listName = (side: string): string | null | undefined => {
  const titleId = container.querySelector(`ul[data-side="${side}"]`)?.getAttribute('aria-labelledby')

  return titleId ? document.getElementById(titleId)?.textContent : undefined
}
const emptyMessage = (side: string): HTMLParagraphElement => {
  const found = container.querySelector<HTMLParagraphElement>(`[data-ui-transfer-empty="${side}"]`)

  if (!found) throw new Error(`Missing ${side} empty message`)

  return found
}
const form = (): HTMLFormElement => {
  const found = container.querySelector('form')

  if (!found) throw new Error('Missing form')

  return found
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(async () => {
  await run(() => {
    root.unmount()
  })
  container.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test('moves checked items both ways, clears checks and serializes target membership', async () => {
  const onValueChange = vi.fn()

  await render({ onValueChange })

  expect(button('target').disabled).toBe(true)
  expect(button('source').disabled).toBe(true)
  expect(new FormData(form()).getAll('members')).toEqual(['gamma'])

  await run(() => {
    checkbox('alpha').click()
  })
  await run(() => {
    button('target').click()
  })

  expect(values('source')).toEqual(['beta'])
  expect(values('target')).toEqual(['gamma', 'alpha'])
  expect(checkbox('alpha').checked).toBe(false)
  expect(button('target').disabled).toBe(true)
  expect(onValueChange).toHaveBeenLastCalledWith(['gamma', 'alpha'])
  expect(new FormData(form()).getAll('members')).toEqual(['gamma', 'alpha'])

  await run(() => {
    checkbox('gamma').click()
  })
  await run(() => {
    button('source').click()
  })

  expect(values('target')).toEqual(['alpha'])
  expect(onValueChange).toHaveBeenLastCalledWith(['alpha'])
})

test('controlled membership requests changes without overriding owner state', async () => {
  const onValueChange = vi.fn()

  await render({ onValueChange, value: ['gamma'] })
  await run(() => {
    checkbox('alpha').click()
  })
  await run(() => {
    button('target').click()
  })

  expect(onValueChange).toHaveBeenCalledWith(['gamma', 'alpha'])
  expect(values('target')).toEqual(['gamma'])

  await render({ onValueChange, value: ['gamma', 'alpha'] })

  expect(values('target')).toEqual(['gamma', 'alpha'])
})

test('updates item labels and honors changes to targetItems without resetting on equivalent arrays', async () => {
  await render()
  await run(() => {
    checkbox('alpha').click()
  })
  await run(() => {
    button('target').click()
  })
  await render({ targetItems: [...initialTarget] })

  expect(values('target')).toEqual(['gamma', 'alpha'])

  await render({ targetItems: [{ key: 'beta', label: 'Updated Beta' }] })

  expect(values('target')).toEqual(['beta'])
  expect(values('source')).toEqual(['alpha'])

  await render({ items: [{ key: 'alpha', label: 'Updated Alpha' }], targetItems: [] })

  expect(container.textContent).toContain('Updated Alpha')
  expect(values('target')).toEqual([])
})

test('deduplicates keys and ignores missing values while retaining valid key strings', async () => {
  await render({
    items: [{ key: '__proto__', label: 'Prototype' }, ...items, { key: 'alpha', label: 'Duplicate' }],
    value: ['missing', 'alpha', 'alpha', '__proto__']
  })

  expect(values('target')).toEqual(['alpha', '__proto__'])
  expect(container.textContent).not.toContain('Duplicate')
  expect(new FormData(form()).getAll('members')).toEqual(['alpha', '__proto__'])
})

test('disabled items and disabled transfers cannot move or submit membership', async () => {
  const onValueChange = vi.fn()

  await render({ items: [{ key: 'locked', label: 'Locked', disabled: true }], onValueChange })
  await run(() => {
    checkbox('locked').click()
  })
  await run(() => {
    button('target').click()
  })

  expect(button('target').disabled).toBe(true)
  expect(onValueChange).not.toHaveBeenCalled()

  await render({ disabled: true, onValueChange })

  expect(checkbox('alpha').disabled).toBe(true)
  expect(button('source').disabled).toBe(true)
  expect(new FormData(form()).getAll('members')).toEqual([])
})

test('form reset restores default membership and respects canceled resets', async () => {
  await render({ defaultValue: ['beta'] })
  await run(() => {
    checkbox('alpha').click()
  })
  await run(() => {
    button('target').click()
  })
  await run(() => {
    form().reset()
  })

  expect(values('target')).toEqual(['beta'])
  expect(checkbox('alpha').checked).toBe(false)

  await run(() => {
    checkbox('alpha').click()
  })
  await run(() => {
    button('target').click()
  })
  form().addEventListener(
    'reset',
    event => {
      event.preventDefault()
    },
    { once: true }
  )
  await run(() => {
    form().reset()
  })

  expect(values('target')).toEqual(['beta', 'alpha'])
})

test('empty lists have labeled groups and inert move controls', async () => {
  await render({ items: [], sourceTitle: 'Available people', targetItems: [], targetTitle: 'Team members' })

  expect(button('target').getAttribute('aria-label')).toBe('Move to Team members')
  expect(button('source').getAttribute('aria-label')).toBe('Move to Available people')
  expect(button('target').disabled).toBe(true)
  expect(button('source').disabled).toBe(true)
  for (const list of container.querySelectorAll('ul')) {
    const titleId = list.getAttribute('aria-labelledby')

    expect(titleId && document.getElementById(titleId)?.textContent).toBeTruthy()
  }
  expect(listName('source')).toBe('Available people')
  expect(listName('target')).toBe('Team members')
  expect(emptyMessage('source').hidden).toBe(false)
  expect(emptyMessage('source').textContent).toBe('No items')
  expect(emptyMessage('target').hidden).toBe(false)
  expect(emptyMessage('target').textContent).toBe('No items')
})

test('empty messages use the translated label and follow moves between lists', async () => {
  await render({ emptyLabel: 'Nothing to show', items: [{ key: 'alpha', label: 'Alpha' }], targetItems: [] })

  expect(emptyMessage('source').hidden).toBe(true)
  expect(emptyMessage('target').hidden).toBe(false)
  expect(emptyMessage('target').textContent).toBe('Nothing to show')
  expect(container.textContent).not.toContain('No items')

  await run(() => {
    checkbox('alpha').click()
  })
  await run(() => {
    button('target').click()
  })

  expect(emptyMessage('source').hidden).toBe(false)
  expect(emptyMessage('source').textContent).toBe('Nothing to show')
  expect(emptyMessage('target').hidden).toBe(true)

  await run(() => {
    checkbox('alpha').click()
  })
  await run(() => {
    button('source').click()
  })

  expect(emptyMessage('source').hidden).toBe(true)
  expect(emptyMessage('target').hidden).toBe(false)
})

test('an accepted keyboard move follows the item to its destination', async () => {
  await render()
  await run(() => {
    checkbox('alpha').click()
  })
  await run(() => {
    button('target').focus()
    button('target').click()
  })

  expect(values('target')).toContain('alpha')
  expect(document.activeElement).toBe(checkbox('alpha'))
  expect(checkbox('alpha').checked).toBe(false)
})

test('a refused controlled move keeps selection and focus until the owner accepts', async () => {
  const onValueChange = vi.fn()

  await render({ onValueChange, value: ['gamma'] })
  await run(() => {
    checkbox('alpha').click()
  })
  await run(() => {
    button('target').focus()
    button('target').click()
  })

  expect(values('source')).toContain('alpha')
  expect(checkbox('alpha').checked).toBe(true)
  expect(button('target').disabled).toBe(false)
  expect(document.activeElement).toBe(button('target'))

  await render({ onValueChange, value: ['gamma', 'alpha'] })

  expect(checkbox('alpha').checked).toBe(false)
  expect(document.activeElement).toBe(checkbox('alpha'))
})

test('accepted moves preserve focus explicitly placed by the consumer', async () => {
  const outside = document.createElement('button')

  document.body.append(outside)
  await render({
    onValueChange: () => {
      outside.focus()
    }
  })
  await run(() => {
    checkbox('alpha').click()
  })
  await run(() => {
    button('target').focus()
    button('target').click()
  })

  expect(values('target')).toContain('alpha')
  expect(document.activeElement).toBe(outside)
  outside.remove()
})

test('returning to an earlier target baseline does not resurrect previous local moves', async () => {
  await render()
  await run(() => {
    checkbox('alpha').click()
  })
  await run(() => {
    button('target').click()
  })
  expect(values('target')).toEqual(['gamma', 'alpha'])

  await render({ targetItems: [{ key: 'beta', label: 'Beta' }] })
  expect(values('target')).toEqual(['beta'])

  await render({ targetItems: initialTarget })
  expect(values('target')).toEqual(['gamma'])
  expect(checkbox('alpha').checked).toBe(false)
})
