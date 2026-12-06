// cspell:words Movimiento solicitado
import { describe, expect, test as it } from 'vitest'

import {
  createLumenKanbanMoveDetail,
  createLumenKanbanMoveResultDetail,
  formatLumenKanbanMessage,
  getAdjacentKanbanColumn,
  resolveLumenKanbanLabels
} from './kanban.js'

describe('kanban contracts', () => {
  it('localizes distinct request and outcome messages, including regional locales and safe overrides', () => {
    expect(resolveLumenKanbanLabels('es-CO').requested).toBe('Movimiento solicitado a {column}.')
    expect(resolveLumenKanbanLabels('not_a_locale').completed).toBe('Moved to {column}.')
    expect(resolveLumenKanbanLabels('es', { failed: '' }).failed).toBe('No se pudo mover a {column}.')
    expect(
      formatLumenKanbanMessage(
        resolveLumenKanbanLabels('en', {
          completed: '{item}: {column}; {column}'
        }),
        'completed',
        '<b>{item}</b>',
        'Card'
      )
    ).toBe('Card: <b>{item}</b>; <b>{item}</b>')
  })

  it.each([null, {}, { status: 'requested' }, { status: 'completed', itemId: 'card' }])(
    'rejects malformed outcome details: %j',
    value => {
      expect(createLumenKanbanMoveResultDetail(value)).toBeNull()
    }
  )

  it('validates explicit outcome details without inferring persistence or retaining unknown fields', () => {
    expect(
      createLumenKanbanMoveResultDetail({
        itemId: ' card ',
        fromColumn: ' inbox ',
        toColumn: ' done ',
        input: 'keyboard',
        status: 'failed',
        columnLabel: 'Ready',
        itemLabel: 'Card',
        extra: 'ignored'
      })
    ).toEqual({
      itemId: 'card',
      fromColumn: 'inbox',
      toColumn: 'done',
      input: 'keyboard',
      status: 'failed',
      columnLabel: 'Ready',
      itemLabel: 'Card'
    })
  })

  it('normalizes a controlled move request', () => {
    expect(
      createLumenKanbanMoveDetail({
        beforeId: ' next ',
        fromColumn: ' inbox ',
        input: 'keyboard',
        itemId: ' item-1 ',
        toColumn: ' planned '
      })
    ).toEqual({
      beforeId: 'next',
      fromColumn: 'inbox',
      input: 'keyboard',
      itemId: 'item-1',
      toColumn: 'planned'
    })
  })

  it('rejects incomplete move requests', () => {
    expect(
      createLumenKanbanMoveDetail({
        fromColumn: 'inbox',
        input: 'pointer',
        itemId: '',
        toColumn: 'planned'
      })
    ).toBeNull()
  })

  it('resolves adjacent columns in both writing directions', () => {
    const columns = ['inbox', 'planned', 'released']

    expect(getAdjacentKanbanColumn(columns, 'planned', 1)).toBe('released')
    expect(getAdjacentKanbanColumn(columns, 'planned', 1, true)).toBe('inbox')
    expect(getAdjacentKanbanColumn(columns, 'released', 1)).toBeUndefined()
  })
})
