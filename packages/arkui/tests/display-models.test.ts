import { describe, expect, test as it } from 'vitest'
import {
  lumenChangeSummaryDefaultLabels,
  lumenChangeSummaryRowLabel,
  lumenChangeSummaryRows,
  lumenFloatingBadgeAccessibilityLevel,
  lumenFloatingBadgeText,
  lumenStepsHasBody,
  lumenStepsRows,
  lumenStepsStart,
  lumenStepsTitleLabel
} from '../src/main/ets/components/DisplayModels'

describe('ArkUI steps model', () => {
  it('resolves the first number like the shared content-lists contract', () => {
    expect(lumenStepsStart(1)).toBe(1)
    expect(lumenStepsStart(4.9)).toBe(4)
    expect(lumenStepsStart(-3.2)).toBe(-4)
    expect(lumenStepsStart(0)).toBe(0)
    expect(lumenStepsStart(1_000_000)).toBe(1_000_000)
    expect(lumenStepsStart(1_000_001)).toBe(1)
    expect(lumenStepsStart(-1_000_001)).toBe(1)
    expect(lumenStepsStart(Number.NaN)).toBe(1)
    expect(lumenStepsStart(Number.POSITIVE_INFINITY)).toBe(1)
  })

  it('numbers rows from start and announces the displayed number', () => {
    const rows = lumenStepsRows([{ title: 'Install' }, { title: 'Run', body: 'pnpm dev' }], 4)
    expect(rows.map(row => [row.number, row.index, row.last])).toEqual([
      [4, 0, false],
      [5, 1, true]
    ])
    expect(lumenStepsTitleLabel(rows[0]?.number ?? 0, 'Install')).toBe('4. Install')
    expect(lumenStepsRows([], 3)).toEqual([])
  })

  it('keeps repeated ids and titles rendered with unique keys', () => {
    const rows = lumenStepsRows(
      [{ id: 'a', title: 'One' }, { id: 'a', title: 'Two' }, { title: 'Same' }, { title: 'Same' }],
      1
    )
    expect(rows).toHaveLength(4)
    expect(new Set(rows.map(row => row.key)).size).toBe(4)
  })

  it('refreshes text, numbering and the final rail when a host reuses an ID', () => {
    const step = { id: 'a', title: 'Install' }
    const key = lumenStepsRows([step], 1)[0]?.key
    expect(lumenStepsRows([{ ...step, title: 'Update' }], 1)[0]?.key).not.toBe(key)
    expect(lumenStepsRows([{ ...step, body: 'Run setup' }], 1)[0]?.key).not.toBe(key)
    expect(lumenStepsRows([step], 2)[0]?.key).not.toBe(key)
    expect(lumenStepsRows([step, step], 1)[0]?.key).not.toBe(key)
  })

  it('draws only nonblank text bodies', () => {
    expect(lumenStepsHasBody({ title: 'A' })).toBe(false)
    expect(lumenStepsHasBody({ title: 'A', body: '  ' })).toBe(false)
    expect(lumenStepsHasBody({ title: 'A', body: 'Body' })).toBe(true)
  })
})

describe('ArkUI change summary model', () => {
  const changed = { id: 'name', label: 'Name', before: 'Ada', after: 'Grace', changed: true }
  const same = { id: 'role', label: 'Role', before: 'Admin', after: 'Admin', changed: false }

  it('reads each row as one sentence in field, state, before, after order', () => {
    expect(lumenChangeSummaryRowLabel(changed, lumenChangeSummaryDefaultLabels)).toBe(
      'Name, Changed, Before Ada, After Grace'
    )
    expect(
      lumenChangeSummaryRowLabel(same, {
        beforeLabel: 'Antes',
        afterLabel: 'Después',
        changedLabel: 'Con cambios',
        unchangedLabel: 'Sin cambios'
      })
    ).toBe('Role, Sin cambios, Antes Admin, Después Admin')
  })

  it('keeps repeated items with unique keys and marks only the first row', () => {
    const rows = lumenChangeSummaryRows([changed, changed, same])
    expect(rows).toHaveLength(3)
    expect(new Set(rows.map(row => row.key)).size).toBe(3)
    expect(rows.map(row => row.first)).toEqual([true, false, false])
  })

  it('changes a row key when its displayed content changes', () => {
    const [before] = lumenChangeSummaryRows([changed])
    const [after] = lumenChangeSummaryRows([{ ...changed, after: 'Hopper' }])
    expect(before?.key).not.toBe(after?.key)
    const [a] = lumenChangeSummaryRows([{ ...changed, before: 'A|B', after: 'C' }])
    const [b] = lumenChangeSummaryRows([{ ...changed, before: 'A', after: 'B|C' }])
    expect(a?.key).not.toBe(b?.key)
  })
})

describe('ArkUI floating badge model', () => {
  it('caps, floors, and hides counts', () => {
    expect(lumenFloatingBadgeText(3)).toBe('3')
    expect(lumenFloatingBadgeText(3.9)).toBe('3')
    expect(lumenFloatingBadgeText(99)).toBe('99')
    expect(lumenFloatingBadgeText(100)).toBe('99+')
    expect(lumenFloatingBadgeText(12, 9)).toBe('9+')
    expect(lumenFloatingBadgeText(0)).toBeUndefined()
    expect(lumenFloatingBadgeText(0.5)).toBeUndefined()
    expect(lumenFloatingBadgeText(-4)).toBeUndefined()
    expect(lumenFloatingBadgeText(Number.NaN)).toBeUndefined()
    expect(lumenFloatingBadgeText(0, 99, true)).toBe('0')
    expect(lumenFloatingBadgeText(-4, 99, true)).toBe('0')
  })

  it('falls back to 99 for an invalid max and localizes digits', () => {
    expect(lumenFloatingBadgeText(150, 0)).toBe('99+')
    expect(lumenFloatingBadgeText(150, 2.5)).toBe('99+')
    expect(lumenFloatingBadgeText(150, Number.NaN)).toBe('99+')
    const arabic = (value: number): string => new Intl.NumberFormat('ar-EG').format(value)
    expect(lumenFloatingBadgeText(5, 99, false, arabic)).toBe('٥')
    expect(lumenFloatingBadgeText(500, 99, false, arabic)).toBe('٩٩+')
  })

  it('is decorative unless a nonblank label names it', () => {
    expect(lumenFloatingBadgeAccessibilityLevel('')).toBe('no-hide-descendants')
    expect(lumenFloatingBadgeAccessibilityLevel('  ')).toBe('no-hide-descendants')
    expect(lumenFloatingBadgeAccessibilityLevel('3 unread messages')).toBe('yes')
  })
})
