// @vitest-environment jsdom
// cspell:words Movimiento solicitado
import { reportLumenKanbanMoveResult } from '@santi020k/lumen-core'
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'

import { defineLumenElements } from './index.js'

let board: HTMLElement

beforeAll(() => {
  defineLumenElements()
})
beforeEach(() => {
  vi.useFakeTimers()
  board = document.createElement('lumen-kanban-board')
  board.lang = 'es'
  board.setAttribute('completed-message', '{item}: {column}. {column}.')
  board.innerHTML =
    '<lumen-kanban-column value="inbox"><article data-ui-kanban-item="card" aria-label="Card"><button data-ui-kanban-handle>Move</button></article></lumen-kanban-column><lumen-kanban-column value="done"><h2>Ready</h2></lumen-kanban-column>'
  document.body.append(board)
})
afterEach(() => {
  board.remove()
  vi.useRealTimers()
})

test('uses configurable request/outcome feedback and never treats a request as persisted success', () => {
  board
    .querySelector('button')
    ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
  vi.runAllTimers()
  expect(board.querySelector('[data-ui-kanban-live]')?.textContent).toBe('Movimiento solicitado a Ready.')
  reportLumenKanbanMoveResult(board, {
    itemId: 'card',
    fromColumn: 'inbox',
    toColumn: 'done',
    input: 'keyboard',
    status: 'completed'
  })
  vi.runAllTimers()
  expect(board.querySelector('[data-ui-kanban-live]')?.textContent).toBe('Card: Ready. Ready.')
  expect(board.querySelector('[data-ui-kanban-item]')?.parentElement?.getAttribute('value')).toBe('inbox')
})

test('discards pending updates when disconnected and reconnects one feedback controller', () => {
  const moves = vi.fn()

  board.addEventListener('ui:kanban-move-request', moves)
  board.querySelector('button')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
  const oldLive = board.querySelector('[data-ui-kanban-live]')

  board.remove()
  vi.runAllTimers()
  expect(oldLive?.textContent).toBe('')
  document.body.append(board)
  board.querySelector('button')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
  vi.runAllTimers()
  expect(moves).toHaveBeenCalledTimes(2)
  expect(board.querySelectorAll('[data-ui-kanban-live]')).toHaveLength(1)
  expect(board.querySelector('[data-ui-kanban-live]')?.textContent).toBe('Movimiento solicitado a Ready.')
})
