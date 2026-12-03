// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'

import { restoreChangelogRequestFocus } from '../templates/shared/changelog/src/lumen/changelog-events.js'
import { restoreNotificationRequestFocus } from '../templates/shared/notification-bell/src/lumen/notification-bell-events.js'

afterEach(() => {
  document.body.replaceChildren()
})

const focusResolvers = [restoreNotificationRequestFocus, restoreChangelogRequestFocus]

test.each(focusResolvers)('recovers keyboard focus when retry is replaced by loading or ready content', restore => {
  for (const state of ['loading', 'ready']) {
    const host = document.createElement('section')
    const retry = document.createElement('button')
    const target = document.createElement('div')

    target.tabIndex = -1
    retry.textContent = 'Try again'
    host.append(retry, target)
    document.body.append(host)
    retry.focus()
    expect(document.activeElement).toBe(retry)
    retry.remove()
    target.textContent = state === 'loading' ? 'Loading…' : 'Ready'
    restore(retry, target)
    expect(document.activeElement).toBe(target)
    host.remove()
  }
})

test.each(focusResolvers)('keeps the focus the user moved before an asynchronous response', restore => {
  const retry = document.createElement('button')
  const target = document.createElement('section')
  const elsewhere = document.createElement('input')

  target.tabIndex = -1
  document.body.append(retry, target, elsewhere)
  retry.focus()
  elsewhere.focus()
  retry.remove()
  restore(retry, target)
  expect(document.activeElement).toBe(elsewhere)
})

test.each(focusResolvers)('keeps an available retry focused and avoids hidden destinations', restore => {
  const retry = document.createElement('button')
  const target = document.createElement('div')

  target.tabIndex = -1
  document.body.append(retry, target)
  retry.focus()
  restore(retry, target)
  expect(document.activeElement).toBe(retry)
  retry.disabled = true
  target.hidden = true
  restore(retry, target)
  expect(document.activeElement).not.toBe(target)
  target.hidden = false
  restore(retry, target)
  expect(document.activeElement).toBe(target)
})
