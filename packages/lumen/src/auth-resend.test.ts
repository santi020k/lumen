// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { bindAuthResend } from '../templates/shared/auth-onboarding/src/lumen/auth-resend.js'

afterEach(() => {
  vi.useRealTimers()
})

test('resend uses a deadline, blocks duplicate requests and cancels work on teardown', async () => {
  vi.useFakeTimers()
  const root = document.createElement('div')
  root.innerHTML =
    '<button disabled data-resend><span data-resend-label>Retry</span></button><span role="status" data-resend-status></span>'
  const button = root.querySelector('button')
  if (!button) throw new Error('Missing button')
  const request = vi.fn((_signal: AbortSignal) => Promise.resolve(Date.now() + 3000))
  const dispose = bindAuthResend(root, request, Date.now() + 1500)
  expect(button.textContent).toBe('Resend in 2s')
  button.click()
  expect(request).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1500)
  button.click()
  button.click()
  await Promise.resolve()
  expect(request).toHaveBeenCalledTimes(1)
  expect(button.textContent).toBe('Resend in 3s')
  dispose()
  expect(request.mock.calls[0]?.[0].aborted).toBe(true)
  expect(button.disabled).toBe(true)
  expect(vi.getTimerCount()).toBe(0)
})
