import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { defineLumenElements, LumenToast } from './index.js'

beforeEach(() => {
  vi.useFakeTimers()
  defineLumenElements()
})
afterEach(() => {
  vi.runOnlyPendingTimers()
  vi.useRealTimers()
  document.body.replaceChildren()
})

test('keeps overlapping hover and focus pauses until both end without losing duration', () => {
  LumenToast.create({ id: 'overlap-toast', title: 'Paused', duration: 1000, action: { label: 'Action' } })
  const toast = document.getElementById('overlap-toast')
  const action = toast?.querySelector('button')
  if (!toast || !action) throw new Error('Expected toast action')
  vi.advanceTimersByTime(100)
  toast.dispatchEvent(new MouseEvent('mouseenter'))
  vi.advanceTimersByTime(200)
  action.focus()
  toast.dispatchEvent(new MouseEvent('mouseleave'))
  vi.advanceTimersByTime(2000)
  expect(toast.dataset.state).not.toBe('closed')
  action.blur()
  vi.advanceTimersByTime(899)
  expect(toast.dataset.state).not.toBe('closed')
  vi.advanceTimersByTime(1)
  expect(toast.dataset.state).toBe('closed')
})

test('reopening a toast by ID cancels its pending removal', () => {
  const create = () => LumenToast.create({ id: 'retry-toast', title: 'Saving', duration: 0 })

  create()
  LumenToast.dismiss('retry-toast')
  vi.advanceTimersByTime(100)
  create()
  vi.advanceTimersByTime(200)
  expect(document.getElementById('retry-toast')?.dataset.state).toBe('open')
  LumenToast.dismiss('retry-toast')
  vi.advanceTimersByTime(240)
  expect(document.getElementById('retry-toast')).toBeNull()
})

test('programmatic toasts opt out of duplicate announcements and preserve the choice during updates', () => {
  LumenToast.create({ id: 'silent-toast', title: 'Saved', announce: 'off', duration: 0 })
  const toast = document.getElementById('silent-toast')
  expect(toast?.getAttribute('role')).toBe('group')
  expect(toast?.closest('[data-ui-toast-viewport]')?.getAttribute('aria-live')).toBe('off')
  expect(toast?.getAttribute('aria-live')).toBe('off')
  LumenToast.update('silent-toast', { title: 'Updated', variant: 'destructive' })
  expect(toast?.getAttribute('role')).toBe('group')
  expect(toast?.getAttribute('aria-live')).toBe('off')
  LumenToast.update('silent-toast', { announce: 'assertive' })
  expect(toast?.getAttribute('role')).toBe('alert')
  expect(toast?.getAttribute('aria-live')).toBe('assertive')
})

test('static toast announcement updates honor explicit ARIA and survive reconnection', () => {
  const toast = document.createElement('lumen-toast')
  toast.setAttribute('announce', 'off')
  document.body.append(toast)
  expect(toast.getAttribute('role')).toBe('group')
  expect(toast.getAttribute('aria-live')).toBe('off')
  toast.remove()
  document.body.append(toast)
  toast.setAttribute('announce', 'assertive')
  expect(toast.getAttribute('aria-live')).toBe('assertive')
  expect(toast.getAttribute('role')).toBe('alert')
  toast.setAttribute('aria-live', 'polite')
  toast.setAttribute('announce', 'off')
  expect(toast.getAttribute('aria-live')).toBe('polite')
  expect(toast.getAttribute('role')).toBe('status')
})
