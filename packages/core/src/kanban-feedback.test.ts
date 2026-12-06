// @vitest-environment jsdom
// cspell:words Movimiento solicitado
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'
import type { LumenKanbanMoveDetail } from './kanban.js'
import {
  createLumenKanbanFeedbackController,
  type LumenKanbanFeedbackController,
  reportLumenKanbanMoveResult
} from './kanban-feedback.js'

const move: LumenKanbanMoveDetail = { itemId: 'card', fromColumn: 'inbox', toColumn: 'done', input: 'keyboard' }
let root: HTMLElement
let feedback: LumenKanbanFeedbackController

const live = (): HTMLElement => {
  const element = root.querySelector<HTMLElement>('[data-ui-kanban-live]')

  if (!element) throw new Error('Expected the Kanban status region')

  return element
}

beforeEach(() => {
  vi.useFakeTimers()
  root = document.createElement('section')
  root.dataset.uiKanban = ''
  root.innerHTML =
    '<section data-ui-kanban-column="inbox"><article data-ui-kanban-item="card" aria-label="Card"></article></section><section data-ui-kanban-column="done"><h2>Ready</h2></section>'
  document.body.append(root)
  feedback = createLumenKanbanFeedbackController(root)
})

afterEach(() => {
  feedback.destroy()
  root.remove()
  document.documentElement.lang = ''
  vi.useRealTimers()
})

describe('Kanban feedback', () => {
  it('announces only the request until the host explicitly reports an outcome, without moving data', () => {
    expect(feedback.requestMove(move)).toBe(true)
    vi.runAllTimers()
    expect(live().textContent).toBe('Move requested to Ready.')
    expect(root.querySelector('[data-ui-kanban-item]')?.parentElement?.getAttribute('data-ui-kanban-column')).toBe(
      'inbox'
    )
    expect(reportLumenKanbanMoveResult(root, { ...move, status: 'completed' })).toBe(true)
    vi.runAllTimers()
    expect(live().textContent).toBe('Moved to Ready.')
    expect(live().getAttribute('aria-atomic')).toBe('true')
  })

  it('respects cancellation and allows an explicit asynchronous failure afterward', () => {
    root.addEventListener('ui:kanban-move-request', event => {
      event.preventDefault()
    })
    expect(feedback.requestMove(move)).toBe(false)
    vi.runAllTimers()
    expect(live().textContent).toBe('')
    reportLumenKanbanMoveResult(root, { ...move, status: 'failed' })
    vi.runAllTimers()
    expect(live().textContent).toBe('Could not move to Ready.')
  })

  it('retains a synchronous explicit result instead of replacing it with requested', () => {
    root.addEventListener('ui:kanban-move-request', () => {
      reportLumenKanbanMoveResult(root, { ...move, status: 'completed' })
    })
    feedback.requestMove(move)
    vi.runAllTimers()
    expect(live().textContent).toBe('Moved to Ready.')
  })

  it('uses each provided result detail even when outcomes arrive out of request order', () => {
    feedback.requestMove(move)
    feedback.requestMove({ ...move, toColumn: 'inbox' })
    reportLumenKanbanMoveResult(root, { ...move, status: 'failed' })
    vi.runAllTimers()
    expect(live().textContent).toBe('Could not move to Ready.')
  })

  it('announces repeated messages identical text and rereads inherited locale and explicit copy safely', () => {
    document.documentElement.lang = 'es-CO'
    feedback.requestMove(move)
    vi.runAllTimers()
    expect(live().textContent).toBe('Movimiento solicitado a Ready.')
    feedback.requestMove(move)
    expect(live().textContent).toBe('')
    vi.runAllTimers()
    expect(live().textContent).toBe('Movimiento solicitado a Ready.')
    document.documentElement.lang = 'en'
    reportLumenKanbanMoveResult(root, { ...move, status: 'failed' })
    vi.runAllTimers()
    expect(live().textContent).toBe('Could not move to Ready.')
    root.setAttribute('completed-message', '<b>{item}</b> {column}; {column}')
    reportLumenKanbanMoveResult(root, { ...move, status: 'completed', columnLabel: '<img src=x>' })
    vi.runAllTimers()
    expect(live().textContent).toBe('<b>Card</b> <img src=x>; <img src=x>')
    expect(live().querySelector('img, b')).toBeNull()
  })

  it('names a column by its explicit label before the heading that also holds a count', () => {
    const column = root.querySelector('[data-ui-kanban-column="done"]')

    if (!column) throw new Error('Expected the done column')

    column.innerHTML = '<h3><span data-ui-kanban-column-label>Ready</span> <span>2</span></h3>'
    feedback.requestMove(move)
    vi.runAllTimers()
    expect(live().textContent).toBe('Move requested to Ready.')
  })

  it('ignores malformed and nested-board results', () => {
    root.dispatchEvent(new CustomEvent('ui:kanban-move-result', { detail: { ...move, status: 'requested' } }))
    const nested = document.createElement('section')

    nested.dataset.uiKanban = ''
    root.append(nested)
    reportLumenKanbanMoveResult(nested, { ...move, status: 'completed' })
    vi.runAllTimers()
    expect(live().textContent).toBe('')
  })

  it('cancels pending updates and listeners on teardown and reconnects with one status region', () => {
    feedback.requestMove(move)
    const previous = live()

    feedback.destroy()
    root.remove()
    expect(reportLumenKanbanMoveResult(root, { ...move, status: 'completed' })).toBe(false)
    vi.runAllTimers()
    expect(previous.textContent).toBe('')
    document.body.append(root)
    feedback = createLumenKanbanFeedbackController(root)
    feedback.requestMove(move)
    vi.runAllTimers()
    expect(root.querySelectorAll('[data-ui-kanban-live]')).toHaveLength(1)
    expect(live().textContent).toBe('Move requested to Ready.')
  })
})
