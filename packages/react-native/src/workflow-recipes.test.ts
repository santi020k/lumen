import { createElement } from 'react'
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import {
  createLumenUniqueKey,
  formatLumenFilterBarFilter,
  formatLumenFilterBarRemoveLabel,
  resolveLumenErrorSummaryEntries,
  resolveLumenFloatingBadgeText,
  resolveLumenInputGroupHint,
  resolveLumenKeyedChildren,
  resolveLumenRepeatedAnnouncement,
  resolveLumenSpeedDialActions,
  resolveLumenSpeedDialDirection,
  resolveLumenSpeedDialMenuPosition,
  resolveLumenSpeedDialNavigationIndex,
  resolveLumenStatGroupLayout,
  resolveLumenTouchSlop,
  resolveLumenUniqueItems
} from './workflow-recipes.js'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('error summary entries', () => {
  it('puts trimmed form messages before field errors and drops blank entries', () => {
    const entries = resolveLumenErrorSummaryEntries({
      fields: [
        { message: '  Enter your email.  ', name: 'email' },
        { message: '   ', name: 'password' },
        { controlId: 'card-number', message: 'Check the card number.', name: 'card' }
      ],
      form: ['  Payment failed. ', '']
    })

    expect(entries.map(entry => entry.message)).toEqual([
      'Payment failed.',
      'Enter your email.',
      'Check the card number.'
    ])

    expect(entries[0]?.field).toBeUndefined()
    expect(entries[1]?.field).toEqual({ message: 'Enter your email.', name: 'email' })
    expect(entries[2]?.field?.controlId).toBe('card-number')
  })

  it('names the field in the summary and keeps the original message for selection', () => {
    const field = { name: 'zip', label: 'Postcode', message: 'Required' }
    const [entry] = resolveLumenErrorSummaryEntries([field])
    expect(entry?.message).toBe('Postcode: Required')
    expect(entry?.field).toEqual(field)
  })

  it('reads name-to-message records, treats form and root as form messages, and keeps keys unique', () => {
    const entries = resolveLumenErrorSummaryEntries({
      email: ['Required.', 'Required.'],
      root: 'Try again.'
    })

    expect(entries.map(entry => entry.message)).toEqual(['Try again.', 'Required.', 'Required.'])
    expect(new Set(entries.map(entry => entry.key)).size).toBe(entries.length)
  })

  it('is empty for missing errors', () => {
    expect(resolveLumenErrorSummaryEntries(null)).toEqual([])
    expect(resolveLumenErrorSummaryEntries(undefined)).toEqual([])
    expect(resolveLumenErrorSummaryEntries([])).toEqual([])
  })
})

describe('filter bar copy', () => {
  it('formats the pill text and the default remove label', () => {
    const filter = { id: 'status', label: 'Status', value: 'Active' }

    expect(formatLumenFilterBarFilter(filter)).toBe('Status: Active')
    expect(formatLumenFilterBarRemoveLabel(filter)).toBe('Remove Status: Active')
  })
})

describe('floating badge text', () => {
  it('hides at zero unless asked, caps at max, and floors fractions', () => {
    expect(resolveLumenFloatingBadgeText(0)).toBeUndefined()
    expect(resolveLumenFloatingBadgeText(0, 99, true)).toBe('0')
    expect(resolveLumenFloatingBadgeText(3.9)).toBe('3')
    expect(resolveLumenFloatingBadgeText(99)).toBe('99')
    expect(resolveLumenFloatingBadgeText(100)).toBe('99+')
    expect(resolveLumenFloatingBadgeText(12, 9)).toBe('9+')
  })

  it('treats invalid counts as zero and invalid limits as 99', () => {
    expect(resolveLumenFloatingBadgeText(-4)).toBeUndefined()
    expect(resolveLumenFloatingBadgeText(Number.NaN, 99, true)).toBe('0')
    expect(resolveLumenFloatingBadgeText(Number.POSITIVE_INFINITY)).toBeUndefined()
    expect(resolveLumenFloatingBadgeText(150, 0)).toBe('99+')
    expect(resolveLumenFloatingBadgeText(150, 2.5)).toBe('99+')
  })
})

describe('stat group layout', () => {
  it('fits as many minimum-width columns as the width allows', () => {
    const layout = resolveLumenStatGroupLayout(358, 4, 160, 16)

    expect(layout.columns).toBe(2)
    expect(layout.cells.map(cell => [cell.column, cell.row])).toEqual([
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1]
    ])
    expect(layout.cells[0]?.width).toBe(171)
  })

  it('spreads fewer stats across the width and never drops below one column', () => {
    expect(resolveLumenStatGroupLayout(900, 2, 160, 16).columns).toBe(2)
    expect(resolveLumenStatGroupLayout(900, 2, 160, 16).cells[0]?.width).toBe(442)
    expect(resolveLumenStatGroupLayout(120, 3, 160, 16).columns).toBe(1)
  })

  it('waits for a measurement and falls back for invalid minimum widths', () => {
    const unmeasured = resolveLumenStatGroupLayout(0, 3)

    expect(unmeasured.columns).toBe(1)
    expect(unmeasured.cells.every(cell => cell.width === 0)).toBe(true)
    expect(resolveLumenStatGroupLayout(400, 4, -10, 0).columns).toBe(2)
    expect(resolveLumenStatGroupLayout(400, 0).cells).toEqual([])
  })
})

describe('speed dial', () => {
  const anchor = { height: 56, width: 56, x: 300, y: 700 }
  const frame = { height: 844, width: 390 }
  const content = { height: 150, width: 160 }

  it('stacks the first action nearest the trigger in every direction', () => {
    expect(resolveLumenSpeedDialMenuPosition({ anchor, content, direction: 'up', frame })).toEqual({
      alignItems: 'flex-end',
      flexDirection: 'column-reverse',
      left: 196,
      top: 540
    })

    expect(
      resolveLumenSpeedDialMenuPosition({ anchor: { ...anchor, x: 167, y: 100 }, content, direction: 'down', frame })
    ).toEqual({ alignItems: 'flex-end', flexDirection: 'column', left: 115, top: 166 })

    expect(
      resolveLumenSpeedDialMenuPosition({ anchor, content: { height: 40, width: 200 }, direction: 'left', frame })
    ).toEqual({ alignItems: 'center', flexDirection: 'row-reverse', left: 90, top: 708 })

    expect(
      resolveLumenSpeedDialMenuPosition({
        anchor: { ...anchor, x: 16 },
        content: { height: 40, width: 200 },
        direction: 'right',
        frame
      })
    ).toEqual({ alignItems: 'center', flexDirection: 'row', left: 82, top: 708 })
  })

  it('lines the stack up with a trigger near an edge and keeps it inside the frame', () => {
    const nearEnd = resolveLumenSpeedDialMenuPosition({
      anchor: { ...anchor, y: 40 },
      content: { height: 150, width: 260 },
      direction: 'up',
      frame
    })

    expect(nearEnd.top).toBe(8)
    expect(nearEnd.left).toBe(96)

    const nearStart = resolveLumenSpeedDialMenuPosition({
      anchor: { ...anchor, x: 16 },
      content: { height: 150, width: 260 },
      direction: 'down',
      frame
    })

    expect(nearStart.left).toBe(16)

    const tooWide = resolveLumenSpeedDialMenuPosition({
      anchor,
      content: { height: 150, width: 380 },
      direction: 'up',
      frame
    })

    expect(tooWide.left).toBe(8)
  })

  it('mirrors left and right in a right-to-left layout', () => {
    expect(resolveLumenSpeedDialDirection('left', true)).toBe('right')
    expect(resolveLumenSpeedDialDirection('right', true)).toBe('left')
    expect(resolveLumenSpeedDialDirection('up', true)).toBe('up')
    expect(resolveLumenSpeedDialDirection('left', false)).toBe('left')
    expect(
      resolveLumenSpeedDialMenuPosition({ anchor, content, direction: 'left', frame, rtl: true }).flexDirection
    ).toBe('row')
  })

  it('returns physical coordinates in a right-to-left layout', () => {
    const start = { ...anchor, x: 16 }

    // A trigger at the physical left of a right-to-left screen: "left" mirrors to the trigger's right side.
    expect(
      resolveLumenSpeedDialMenuPosition({
        anchor: start,
        content: { height: 40, width: 200 },
        direction: 'left',
        frame,
        rtl: true
      })
    ).toEqual({ alignItems: 'center', flexDirection: 'row', left: 82, top: 708 })

    // "right" mirrors to the physical left, with the first action still nearest the trigger.
    expect(
      resolveLumenSpeedDialMenuPosition({
        anchor,
        content: { height: 40, width: 200 },
        direction: 'right',
        frame,
        rtl: true
      })
    ).toEqual({ alignItems: 'center', flexDirection: 'row-reverse', left: 90, top: 708 })

    // Vertical stacks keep their physical edge alignment and align the pills to the left, the end edge.
    expect(resolveLumenSpeedDialMenuPosition({ anchor: start, content, direction: 'up', frame, rtl: true })).toEqual({
      alignItems: 'flex-start',
      flexDirection: 'column-reverse',
      left: 16,
      top: 540
    })
  })

  it('defaults values to labels and keeps the first action for a repeated value', () => {
    const actions = [
      { icon: 'share', label: 'Share' },
      { label: 'Copy', value: 'copy' },
      { label: 'Send', value: 'Share' }
    ] as const

    expect(resolveLumenSpeedDialActions(actions)).toEqual([
      { action: actions[0], value: 'Share' },
      { action: actions[1], value: 'copy' }
    ])
  })

  it('wraps arrow navigation and jumps with Home and End', () => {
    expect(resolveLumenSpeedDialNavigationIndex('ArrowDown', 2, 3)).toBe(0)
    expect(resolveLumenSpeedDialNavigationIndex('ArrowRight', 0, 3)).toBe(1)
    expect(resolveLumenSpeedDialNavigationIndex('ArrowUp', 0, 3)).toBe(2)
    expect(resolveLumenSpeedDialNavigationIndex('ArrowLeft', 1, 3)).toBe(0)
    expect(resolveLumenSpeedDialNavigationIndex('Home', 2, 3)).toBe(0)
    expect(resolveLumenSpeedDialNavigationIndex('End', 0, 3)).toBe(2)
    expect(resolveLumenSpeedDialNavigationIndex('Enter', 0, 3)).toBeUndefined()
    expect(resolveLumenSpeedDialNavigationIndex('ArrowDown', 0, 0)).toBeUndefined()
  })
})

describe('shared helpers', () => {
  it('keeps the first item for each repeated key', () => {
    const filters = [
      { id: 'status', label: 'Status', value: 'Active' },
      { id: 'status', label: 'Status', value: 'Archived' },
      { id: 'owner', label: 'Owner', value: 'Me' },
      { id: 'status', label: 'Status', value: 'Draft' }
    ]

    expect(resolveLumenUniqueItems(['a', 'b', 'a'], item => item)).toEqual(['a', 'b'])
    expect(resolveLumenUniqueItems(filters, filter => filter.id).map(filter => filter.value)).toEqual(['Active', 'Me'])
    expect(resolveLumenUniqueItems([], (item: string) => item)).toEqual([])
  })

  it('suffixes repeated keys without dropping anything', () => {
    const keyOf = createLumenUniqueKey()

    expect(['a', 'b', 'a', 'a'].map(keyOf)).toEqual(['a', 'b', 'a#1', 'a#2'])
  })

  it('alternates a no-break space so a repeated announcement still changes', () => {
    expect(resolveLumenRepeatedAnnouncement('', '3 selected')).toBe('3 selected')
    expect(resolveLumenRepeatedAnnouncement('3 selected', '3 selected')).toBe('3 selected ')
    expect(resolveLumenRepeatedAnnouncement('3 selected ', '3 selected')).toBe('3 selected')
  })

  it('grows small controls to the platform touch target', () => {
    expect(resolveLumenTouchSlop('ios', 28)).toEqual({ bottom: 8, top: 8 })
    expect(resolveLumenTouchSlop('web', 21)).toEqual({ bottom: 12, top: 12 })
    expect(resolveLumenTouchSlop('android', 28)).toEqual({ bottom: 10, top: 10 })
    expect(resolveLumenTouchSlop('android', 56)).toEqual({ bottom: 0, top: 0 })
  })

  it('joins trimmed addon text into one hint', () => {
    expect(resolveLumenInputGroupHint(undefined, ' https:// ', '.com')).toBe('https://, .com')
    expect(resolveLumenInputGroupHint('Your address', '', undefined)).toBe('Your address')
    expect(resolveLumenInputGroupHint(undefined, ' ')).toBeUndefined()
  })

  it('keys flattened children by their React keys and drops empty nodes', () => {
    const children = resolveLumenKeyedChildren([
      createElement('First', { key: 'first' }),
      null,
      false,
      createElement('Second', { key: 'second' })
    ])

    expect(children.map(child => child.position)).toEqual([0, 1])
    expect(children.map(child => child.key)).toEqual(['.$first', '.$second'])
    expect(resolveLumenKeyedChildren('Text')[0]?.key).toBe('text:0')
  })
})
