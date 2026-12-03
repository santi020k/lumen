// @vitest-environment jsdom
// cspell:words Movimiento solicitado
import { reportLumenKanbanMoveResult } from '@santi020k/lumen-core'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { cleanupKanbanBoards, initKanbanBoards } from './runtime/features/kanban.js'

let board: HTMLElement

const handle = (): HTMLElement => {
  const element = board.querySelector<HTMLElement>('[data-ui-kanban-handle]')

  if (!element) throw new Error('Missing move handle')

  return element
}

beforeEach(() => {
  vi.useFakeTimers()
  board = document.createElement('section')
  board.dataset.uiKanban = ''
  board.lang = 'es'
  board.innerHTML =
    '<div data-ui-kanban-column="inbox"><article data-ui-kanban-item="card"><button data-ui-kanban-handle>Move</button></article></div><div data-ui-kanban-column="done"><h2>Ready</h2></div>'
  document.body.append(board)
  initKanbanBoards(document)
})

afterEach(() => {
  cleanupKanbanBoards()
  board.remove()
  vi.useRealTimers()
})

test('localizes keyboard requests and announces only explicitly reported outcomes', () => {
  handle().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
  vi.runAllTimers()
  expect(board.querySelector('[data-ui-kanban-live]')?.textContent).toBe('Movimiento solicitado a Ready.')
  expect(board.querySelector('[data-ui-kanban-item]')?.parentElement?.getAttribute('data-ui-kanban-column')).toBe(
    'inbox'
  )
  reportLumenKanbanMoveResult(board, {
    itemId: 'card',
    fromColumn: 'inbox',
    toColumn: 'done',
    input: 'keyboard',
    status: 'failed'
  })
  vi.runAllTimers()
  expect(board.querySelector('[data-ui-kanban-live]')?.textContent).toBe('No se pudo mover a Ready.')
})

test('honors cancellation and resets handlers and pending announcements across cleanup', () => {
  const onMove = vi.fn((event: Event) => {
    event.preventDefault()
  })

  board.addEventListener('ui:kanban-move-request', onMove)
  handle().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
  vi.runAllTimers()
  expect(board.querySelector('[data-ui-kanban-live]')?.textContent).toBe('')
  cleanupKanbanBoards()
  initKanbanBoards(document)
  initKanbanBoards(document)
  handle().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
  expect(onMove).toHaveBeenCalledTimes(2)
  expect(board.querySelectorAll('[data-ui-kanban-live]')).toHaveLength(1)
})
