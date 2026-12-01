// @vitest-environment jsdom
import { act, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'

import { expect, test, vi } from 'vitest'

import { useCollectionMovement } from './collection-movement.js'
import { Button } from './components.js'

test('keyboard/touch handles and explicit destinations use the same controlled, guarded move', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const items = [{ id: 'a', parentId: null }, { id: 'b', parentId: null }, { id: 'child', parentId: 'a' }]
  const onMove = vi.fn()
  let movement: ReturnType<typeof useCollectionMovement> | undefined
  const View = () => {
    const result = useCollectionMovement({ items, onMove, labels: { handle: item => `Move ${item.id}`, requested: () => 'Move requested', invalid: 'Unavailable' } })
    useLayoutEffect(() => {
      movement = result
    })
    return (
      <>
        {items.map(item => (
          <Button key={item.id} {...result.getHandleProps(item)}>
            Move
            {item.id}
          </Button>
        ))}
      </>
    )
  }
  try {
    await act(async () => {
      await Promise.resolve()
      root.render(<View />)
    })
    await act(async () => {
      await Promise.resolve()
      container.querySelector<HTMLButtonElement>('[aria-label="Move a"]')?.click()
    })
    expect(movement?.selectedId).toBe('a')
    await act(async () => {
      await Promise.resolve()
      expect(movement?.request({ itemId: 'a', targetId: 'child', position: 'inside' })).toBe(false)
    })
    expect(onMove).not.toHaveBeenCalled()
    await act(async () => {
      await Promise.resolve()
      expect(movement?.request({ itemId: 'a', targetId: 'b', position: 'after' })).toBe(true)
    })
    expect(onMove).toHaveBeenCalledWith({ itemId: 'a', targetId: 'b', position: 'after' }, [items[1], items[0], items[2]])
    expect(movement?.announcement).toBe('Move requested')
    expect(items[0]?.id).toBe('a')
  } finally {
    await act(async () => {
      await Promise.resolve()
      root.unmount()
    })
    container.remove()
    vi.unstubAllGlobals()
  }
})
