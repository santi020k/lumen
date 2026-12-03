// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'

import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Toast, ToastProvider, useToast } from './index.js'

let container: HTMLDivElement
let root: Root

const ToastActions = () => {
  const toast = useToast()

  return createElement(
    'div',
    null,
    createElement(
      'button',
      {
        type: 'button',
        onClick: () => toast.create({ duration: 0, id: 'save', title: 'Saved', announce: 'off' })
      },
      'Save silently'
    ),
    createElement(
      'button',
      {
        type: 'button',
        onClick: () => toast.create({ duration: 0, id: 'save', title: 'Saving' })
      },
      'Save'
    ),
    createElement(
      'button',
      {
        type: 'button',
        onClick: () => {
          toast.update('save', { title: 'Saved', variant: 'success' })
        }
      },
      'Complete'
    ),
    createElement(
      'button',
      {
        type: 'button',
        onClick: () => toast.create({ duration: 1000, id: 'timed', title: 'Temporary', action: { label: 'Retry' } })
      },
      'Timed'
    ),
    createElement(
      'button',
      {
        type: 'button',
        onClick: () => {
          toast.dismiss()
        }
      },
      'Dismiss latest'
    ),
    createElement(
      'button',
      {
        type: 'button',
        onClick: () => {
          toast.dismiss('save')
        }
      },
      'Dismiss save'
    ),
    createElement(
      'button',
      {
        type: 'button',
        onClick: () => {
          toast.update('timed', { title: 'Reopened' })
        }
      },
      'Reopen timed'
    ),
    createElement(
      'button',
      {
        type: 'button',
        onClick: () => toast.create({ id: 'top', duration: 0, placement: 'top-left', title: 'Top' })
      },
      'Top'
    ),
    createElement(
      'button',
      {
        type: 'button',
        onClick: () => {
          toast.update('save', { placement: 'top-left', title: 'Moved' })
        }
      },
      'Move save'
    )
  )
}

const clickButton = async (label: string) => {
  const button = [...container.querySelectorAll('button')].find(
    element => element.textContent === label || element.getAttribute('aria-label') === label
  )

  if (!button) throw new Error(`Missing button: ${label}`)

  await act(async () => {
    button.click()
    await Promise.resolve()
  })
}

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers()
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)

  await act(async () => {
    root.render(createElement(ToastProvider, { maxCount: 1 }, createElement(ToastActions)))
    await Promise.resolve()
  })
})

afterEach(async () => {
  await act(async () => {
    root.unmount()
    await Promise.resolve()
  })
  container.remove()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('provides the toast API to mounted children and updates and dismisses feedback', async () => {
  await clickButton('Save')
  expect(container.querySelector('[role="status"]')?.textContent).toContain('Saving')

  await clickButton('Complete')
  expect(container.querySelector('#save')?.getAttribute('data-variant')).toBe('success')
  expect(container.querySelectorAll('[data-ui-toast]')).toHaveLength(1)
  expect(container.querySelector('#save')?.textContent).toContain('Saved')

  await clickButton('Dismiss notification')
  expect(container.querySelector('#save')?.getAttribute('data-state')).toBe('closed')

  await act(() => vi.advanceTimersByTimeAsync(240))
  expect(container.querySelector('#save')).toBeNull()
})

test('silent notifications preserve visible controls and stay silent through updates', async () => {
  await clickButton('Save silently')
  expect(container.querySelector('#save')?.getAttribute('aria-live')).toBe('off')
  expect(container.querySelector('#save')?.getAttribute('role')).toBe('group')
  expect(container.querySelector('[data-ui-toast-viewport]')?.getAttribute('aria-live')).toBe('off')
  expect(container.querySelector('#save button')?.getAttribute('aria-label')).toBe('Dismiss notification')

  await clickButton('Complete')
  expect(container.querySelector('#save')?.textContent).toContain('Saved')
  expect(container.querySelector('#save')?.getAttribute('aria-live')).toBe('off')
})

test('standalone Toast supports silent announcements and preserves explicit ARIA overrides', async () => {
  await act(async () => {
    root.render(createElement(Toast, { announce: 'off', variant: 'destructive' }, 'Failed'))
  })
  expect(container.querySelector('aside')?.getAttribute('aria-live')).toBe('off')
  expect(container.querySelector('aside')?.getAttribute('role')).toBe('group')

  await act(async () => {
    root.render(createElement(Toast, { announce: 'off', 'aria-live': 'polite', role: 'status' }, 'Ready'))
  })
  expect(container.querySelector('aside')?.getAttribute('aria-live')).toBe('polite')
  expect(container.querySelector('aside')?.getAttribute('role')).toBe('status')
})

test('enforces the viewport limit and expires timed notifications', async () => {
  await clickButton('Save')
  await clickButton('Timed')

  expect(container.querySelector('#save')?.getAttribute('data-state')).toBe('closed')
  expect(container.querySelector('#timed')?.getAttribute('data-state')).toBe('open')

  await act(() => vi.advanceTimersByTimeAsync(240))
  expect(container.querySelector('#save')).toBeNull()

  await act(() => vi.advanceTimersByTimeAsync(760))
  expect(container.querySelector('#timed')?.getAttribute('data-state')).toBe('closed')

  await act(() => vi.advanceTimersByTimeAsync(240))
  expect(container.querySelectorAll('[data-ui-toast]')).toHaveLength(0)
})

test('recreating a closing toast makes it the newest record without a stale removal', async () => {
  await clickButton('Save')
  await clickButton('Timed')
  expect(container.querySelector('#save')?.getAttribute('data-state')).toBe('closed')
  await clickButton('Save')
  expect(container.querySelector('#save')?.getAttribute('data-state')).toBe('open')
  expect(container.querySelector('#timed')?.getAttribute('data-state')).toBe('closed')
  expect(container.querySelector('[data-ui-toast]:last-child')?.id).toBe('save')
  await act(() => vi.advanceTimersByTimeAsync(240))
  expect(container.querySelector('#save')?.getAttribute('data-state')).toBe('open')
  expect(container.querySelector('#timed')).toBeNull()
})

test('updating a closing toast reopens it as newest while preserving the viewport limit', async () => {
  await clickButton('Save')
  await clickButton('Timed')
  await clickButton('Complete')
  expect(container.querySelector('#save')?.getAttribute('data-state')).toBe('open')
  expect(container.querySelector('#timed')?.getAttribute('data-state')).toBe('closed')
  expect(container.querySelectorAll('[data-ui-toast][data-state="open"]')).toHaveLength(1)
  await act(() => vi.advanceTimersByTimeAsync(240))
  expect(container.querySelector('#save')?.getAttribute('data-state')).toBe('open')
  expect(container.querySelector('#timed')).toBeNull()
})

test('moving a toast applies the destination limit without closing a different placement', async () => {
  await clickButton('Save')
  await clickButton('Timed')
  await clickButton('Top')
  await clickButton('Move save')
  expect(container.querySelector('#top')?.getAttribute('data-state')).toBe('closed')
  expect(container.querySelector('#save')?.getAttribute('data-state')).toBe('open')
  expect(container.querySelector('#timed')?.getAttribute('data-state')).toBe('open')
  const placement = container.querySelector('#save')?.closest('[data-placement]')
  expect(placement?.getAttribute('data-placement')).toBe('top-left')
})

test('resumes after keyboard focus leaves without subtracting time for internal focus changes', async () => {
  await clickButton('Timed')
  const toast = container.querySelector<HTMLElement>('#timed')
  const action = toast?.querySelector<HTMLButtonElement>('.ui-toast__action')
  const dismiss = toast?.querySelector<HTMLButtonElement>('.ui-toast__dismiss')
  if (!toast || !action || !dismiss) throw new Error('Expected timed toast controls')
  await act(() => vi.advanceTimersByTimeAsync(100))
  act(() => {
    action.focus()
  })
  await act(() => vi.advanceTimersByTimeAsync(2000))
  act(() => {
    dismiss.focus()
  })
  await act(() => vi.advanceTimersByTimeAsync(2000))
  expect(toast.dataset.state).toBe('open')
  act(() => {
    dismiss.blur()
  })
  await act(() => vi.advanceTimersByTimeAsync(899))
  expect(toast.dataset.state).toBe('open')
  await act(() => vi.advanceTimersByTimeAsync(1))
  expect(toast.dataset.state).toBe('closed')
})

test('keeps overlapping pointer and keyboard pauses until both end', async () => {
  await clickButton('Timed')
  const toast = container.querySelector<HTMLElement>('#timed')
  const action = toast?.querySelector<HTMLButtonElement>('.ui-toast__action')
  if (!toast || !action) throw new Error('Expected toast action')
  await act(() => vi.advanceTimersByTimeAsync(100))
  act(() => {
    toast.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
  })
  await act(() => vi.advanceTimersByTimeAsync(200))
  act(() => {
    action.focus()
  })
  act(() => {
    toast.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }))
  })
  await act(() => vi.advanceTimersByTimeAsync(2000))
  expect(toast.dataset.state).toBe('open')
  act(() => {
    action.blur()
  })
  await act(() => vi.advanceTimersByTimeAsync(900))
  expect(toast.dataset.state).toBe('closed')
})

test('dismisses only the newest open toast when no ID is supplied', async () => {
  await act(async () => {
    await Promise.resolve()
    root.render(createElement(ToastProvider, { maxCount: 3 }, createElement(ToastActions)))
  })
  await clickButton('Save')
  await clickButton('Timed')
  await clickButton('Dismiss latest')
  expect(container.querySelector('#save')?.getAttribute('data-state')).toBe('open')
  expect(container.querySelector('#timed')?.getAttribute('data-state')).toBe('closed')
  await clickButton('Dismiss latest')
  expect(container.querySelector('#save')?.getAttribute('data-state')).toBe('closed')
  await clickButton('Dismiss latest')
  await act(() => vi.advanceTimersByTimeAsync(240))
  expect(container.querySelectorAll('[data-ui-toast]')).toHaveLength(0)
})

test('explicit dismissal preserves the newer open toast', async () => {
  await act(async () => {
    await Promise.resolve()
    root.render(createElement(ToastProvider, { maxCount: 3 }, createElement(ToastActions)))
  })
  await clickButton('Save')
  await clickButton('Timed')
  await clickButton('Dismiss save')
  expect(container.querySelector('#save')?.getAttribute('data-state')).toBe('closed')
  expect(container.querySelector('#timed')?.getAttribute('data-state')).toBe('open')
})

test('restarts the timeout when an update reopens a closing toast', async () => {
  await clickButton('Timed')
  await act(() => vi.advanceTimersByTimeAsync(1000))
  expect(container.querySelector('#timed')?.getAttribute('data-state')).toBe('closed')
  await act(() => vi.advanceTimersByTimeAsync(100))
  await clickButton('Reopen timed')
  expect(container.querySelector('#timed')?.getAttribute('data-state')).toBe('open')
  await act(() => vi.advanceTimersByTimeAsync(999))
  expect(container.querySelector('#timed')?.getAttribute('data-state')).toBe('open')
  await act(() => vi.advanceTimersByTimeAsync(1))
  expect(container.querySelector('#timed')?.getAttribute('data-state')).toBe('closed')
  await act(() => vi.advanceTimersByTimeAsync(240))
  expect(container.querySelector('#timed')).toBeNull()
})

test('closing toast finishes closeDelay removal even when other toasts re-render ToastProvider', async () => {
  await clickButton('Save')
  await clickButton('Dismiss save')
  expect(container.querySelector('#save')?.getAttribute('data-state')).toBe('closed')

  await act(() => vi.advanceTimersByTimeAsync(120))
  await clickButton('Timed')
  await act(() => vi.advanceTimersByTimeAsync(120))

  expect(container.querySelector('#save')).toBeNull()
  expect(container.querySelector('#timed')?.getAttribute('data-state')).toBe('open')
})
