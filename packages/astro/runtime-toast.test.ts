// @vitest-environment jsdom
import { describe, expect, test as it, test, vi } from 'vitest'

import { initToasts, readToastDetail } from './runtime/features/toast.js'

describe('toast runtime boundary', () => {
  it('accepts explicit announcement modes and ignores malformed values', () => {
    for (const announce of ['off', 'polite', 'assertive']) expect(readToastDetail({ announce })).toEqual({ announce })
    for (const announce of [false, 0, 'silent', {}, null]) expect(readToastDetail({ announce })).toEqual({})
  })

  it('ignores malformed event fields and nonfinite numeric options', () => {
    for (const value of [null, false, 'notice', [], 4]) expect(readToastDetail(value)).toEqual({})
    expect(
      readToastDetail({
        title: { unsafe: true },
        description: 3,
        duration: Number.POSITIVE_INFINITY,
        max: Number.NaN,
        id: [],
        placement: 'somewhere',
        action: { label: false, onClick: 'callback' }
      })
    ).toEqual({ action: {} })
  })

  it('preserves caller labels, placement, action values, and callbacks', () => {
    const onClick = vi.fn()
    const detail = {
      id: 'saved',
      title: 'Saved',
      description: 'Ready',
      duration: 0,
      max: 3,
      placement: 'top-center',
      variant: 'success',
      action: { label: 'Undo', event: 'app:undo', onClick, value: { id: 2 } }
    }

    expect(readToastDetail(detail)).toEqual(detail)
  })

  it('creates and dismisses a toast from events without accepting HTML', () => {
    initToasts(document)
    document.dispatchEvent(
      new CustomEvent('ui:toast', {
        detail: {
          id: 'notice',
          title: '<img src=x onerror=alert(1)>',
          duration: 0
        }
      })
    )
    const toast = document.getElementById('notice')

    expect(toast?.dataset.uiMotionKey).toBe('notice')
    expect(toast?.textContent).toContain('<img src=x onerror=alert(1)>')
    expect(toast?.querySelector('img')).toBeNull()
    document.dispatchEvent(new CustomEvent('ui:toast-dismiss', { detail: { id: 'notice' } }))
    expect(toast?.dataset.state).toBe('closed')
  })
})

test('silent runtime toasts retain actions and remain silent across content updates', () => {
  initToasts(document)
  document.dispatchEvent(
    new CustomEvent('ui:toast', {
      detail: { id: 'silent-toast', title: 'Saved', announce: 'off', duration: 0, action: { label: 'Undo' } }
    })
  )

  const toast = document.getElementById('silent-toast')

  expect(toast?.getAttribute('aria-live')).toBe('off')
  expect(toast?.getAttribute('role')).toBe('group')
  expect(toast?.querySelector('.ui-toast__action')?.textContent).toBe('Undo')
  expect(toast?.closest('[data-ui-toast-viewport]')?.getAttribute('aria-live')).toBe('off')

  document.dispatchEvent(
    new CustomEvent('ui:toast-update', { detail: { id: 'silent-toast', title: 'Save failed', variant: 'destructive' } })
  )

  expect(toast?.getAttribute('aria-live')).toBe('off')
  expect(toast?.getAttribute('role')).toBe('group')
  document.dispatchEvent(new CustomEvent('ui:toast-update', { detail: { id: 'silent-toast', announce: 'assertive' } }))
  expect(toast?.getAttribute('aria-live')).toBe('assertive')
  expect(toast?.getAttribute('role')).toBe('alert')
  document.body.replaceChildren()
})

test('reopening a toast by ID cancels its pending removal', () => {
  vi.useFakeTimers()
  try {
    initToasts(document)
    const create = () =>
      document.dispatchEvent(
        new CustomEvent('ui:toast', { detail: { id: 'retry-toast', title: 'Saving', duration: 0 } })
      )
    const dismiss = () => document.dispatchEvent(new CustomEvent('ui:toast-dismiss', { detail: { id: 'retry-toast' } }))

    create()
    dismiss()
    vi.advanceTimersByTime(100)
    create()
    vi.advanceTimersByTime(200)
    expect(document.getElementById('retry-toast')?.dataset.state).toBe('open')
    dismiss()
    vi.advanceTimersByTime(240)
    expect(document.getElementById('retry-toast')).toBeNull()
  } finally {
    vi.useRealTimers()
    document.body.replaceChildren()
  }
})
