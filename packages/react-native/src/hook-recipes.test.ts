import { describe, expect, test as it } from 'vitest'

import {
  createLumenHookToast,
  getNextLumenThemeScheme,
  type LumenHookToastRecord,
  nextLumenHookToastId,
  normalizeLumenHookSelectionOptions,
  queueLumenHookToast,
  resolveLumenHookToastRemaining,
  updateLumenHookToast
} from './hook-recipes.js'

describe('React Native hook recipes', () => {
  it('normalizes primitive and structured native selection options', () => {
    expect(
      normalizeLumenHookSelectionOptions(['overview', { disabled: true, label: 'Activity', value: 'activity' }])
    ).toEqual([
      { label: 'overview', value: 'overview' },
      { disabled: true, label: 'Activity', value: 'activity' }
    ])
  })

  it('toggles between the supported explicit native schemes', () => {
    expect(getNextLumenThemeScheme('light')).toBe('dark')
    expect(getNextLumenThemeScheme('dark')).toBe('light')
  })

  it('creates and updates stable toast records', () => {
    const toast = createLumenHookToast('toast-1', { title: 'Saved' })

    expect(toast).toEqual({ id: 'toast-1', title: 'Saved', variant: 'default' })
    // A record passed back in as the detail starts a new record without its repeat count.
    const repeated: LumenHookToastRecord = { ...toast, shown: 3 }

    expect(createLumenHookToast('toast-1', repeated)).toEqual(toast)
    expect(
      updateLumenHookToast(toast, {
        description: 'Available offline',
        variant: 'success'
      })
    ).toEqual({
      description: 'Available offline',
      id: 'toast-1',
      title: 'Saved',
      variant: 'success'
    })
  })

  it('queues toasts, keeps the newest and moves a repeated id to the newest place', () => {
    const first = createLumenHookToast('a', { title: 'First' })
    const second = createLumenHookToast('b', { title: 'Second' })
    const third = createLumenHookToast('c', { title: 'Third' })
    const queue = queueLumenHookToast(queueLumenHookToast([first], second, 5), third, 2)

    expect(queue.map(toast => toast.id)).toEqual(['b', 'c'])

    const updated = queueLumenHookToast(queue, createLumenHookToast('b', { title: 'Second again' }), 2)

    expect(updated.map(toast => [toast.id, toast.title, toast.shown])).toEqual([
      ['c', 'Third', undefined],
      ['b', 'Second again', 2]
    ])

    const again = queueLumenHookToast(updated, createLumenHookToast('b', { title: 'Second again' }), 2)

    expect(again.map(toast => [toast.id, toast.shown])).toEqual([
      ['c', undefined],
      ['b', 3]
    ])
    expect(queueLumenHookToast([first], second, 0).map(toast => toast.id)).toEqual(['b'])
  })

  it('generates toast ids that skip ids already queued', () => {
    expect(nextLumenHookToastId('toast', 0, [])).toEqual({ counter: 1, id: 'toast-1' })
    expect(nextLumenHookToastId('toast', 1, [{ id: 'toast-2' }, { id: 'toast-3' }, { id: 'other' }])).toEqual({
      counter: 4,
      id: 'toast-4'
    })
  })

  it('reports the time left on a timer, never below zero', () => {
    expect(resolveLumenHookToastRemaining(5000, 3200)).toBe(1800)
    expect(resolveLumenHookToastRemaining(5000, 9000)).toBe(0)
  })
})
