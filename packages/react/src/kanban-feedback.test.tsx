// @vitest-environment jsdom
// cspell:words Movimiento solicitado Movido
import type { LumenKanbanMoveDetail } from '@santi020k/lumen-core'
import { act, useLayoutEffect } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { type KanbanController, type KanbanOptions, useKanban } from './hooks.js'

let container: HTMLDivElement
let root: Root
let controller: KanbanController | undefined
const move: LumenKanbanMoveDetail = { itemId: 'card', fromColumn: 'inbox', toColumn: 'done', input: 'keyboard' }

const api = (): KanbanController => {
  if (!controller) throw new Error('Expected mounted Kanban controller')

  return controller
}

const Fixture = (options: KanbanOptions) => {
  const kanban = useKanban(options)

  useLayoutEffect(() => {
    controller = kanban
  })

  return (
    <section {...kanban.rootProps}>
      <section {...kanban.getColumnProps('inbox')}>
        <article {...kanban.getItemProps('card', { 'aria-label': 'Card' })}>
          <button {...kanban.getHandleProps('card')}>Move</button>
        </article>
      </section>
      <section {...kanban.getColumnProps('done', { 'aria-label': 'Ready' })} />
      <span {...kanban.liveRegionProps} />
    </section>
  )
}

const run = async (action: () => void): Promise<void> => {
  await act(async () => {
    action()
  })
}

const settle = (): Promise<void> =>
  run(() => {
    vi.runAllTimers()
  })

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(async () => {
  await run(() => {
    root.unmount()
  })
  controller = undefined
  container.remove()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('publishes requested and explicit result state through liveRegionProps without moving items', async () => {
  const onMoveRequest = vi.fn()

  await run(() => {
    root.render(<Fixture locale="es-CO" onMoveRequest={onMoveRequest} />)
  })
  await run(() => {
    api().requestMove(move)
  })
  await settle()
  expect(onMoveRequest).toHaveBeenCalledWith(move)
  expect(api().announcement).toBe('Movimiento solicitado a Ready.')
  expect(container.querySelector('[role="status"]')?.textContent).toBe(api().announcement)
  expect(container.querySelector('[data-ui-kanban-item]')?.parentElement?.getAttribute('data-ui-kanban-column')).toBe(
    'inbox'
  )
  await run(() => {
    api().reportMoveResult({ ...move, status: 'completed' })
  })
  await settle()
  expect(api().announcement).toBe('Movido a Ready.')
})

test('honors cancellation, repeats identical outcomes, and uses updated labels in retained reporting callbacks', async () => {
  const onMoveRequest = vi.fn()

  await run(() => {
    root.render(<Fixture onMoveRequest={onMoveRequest} />)
  })
  const board = api().rootRef.current
  const report = api().reportMoveResult

  board?.addEventListener('ui:kanban-move-request', event => {
    event.preventDefault()
  })
  await run(() => {
    api().requestMove(move)
  })
  await settle()
  expect(onMoveRequest).not.toHaveBeenCalled()
  expect(api().announcement).toBe('')
  await run(() => {
    report({ ...move, status: 'failed' })
  })
  await settle()
  expect(api().announcement).toBe('Could not move to Ready.')
  await run(() => {
    report({ ...move, status: 'failed' })
  })
  expect(api().announcement).toBe('')
  await settle()
  expect(api().announcement).toBe('Could not move to Ready.')
  await run(() => {
    root.render(<Fixture locale="es" labels={{ failed: '<b>{item}</b>: {column}' }} />)
  })
  await run(() => {
    report({ ...move, status: 'failed', columnLabel: '<img src=x>' })
  })
  await settle()
  expect(api().announcement).toBe('<b>Card</b>: <img src=x>')
  expect(container.querySelector('[role="status"] b, [role="status"] img')).toBeNull()
})

test('preserves synchronous explicit completion and cancels pending feedback on unmount', async () => {
  await run(() => {
    root.render(
      <Fixture
        onMoveRequest={detail => {
          api().reportMoveResult({ ...detail, status: 'completed' })
        }}
      />
    )
  })
  await run(() => {
    api().requestMove(move)
  })
  await settle()
  expect(api().announcement).toBe('Moved to Ready.')
  const report = api().reportMoveResult

  await run(() => {
    api().requestMove(move)
  })
  await run(() => {
    root.render(null)
  })
  await settle()
  expect(report({ ...move, status: 'failed' })).toBe(false)
})
