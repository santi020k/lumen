// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'

import { bindChangelogRequests } from '../templates/shared/changelog/src/lumen/changelog-events.js'
import { bindNotificationBellRequests } from '../templates/shared/notification-bell/src/lumen/notification-bell-events.js'

afterEach(() => {
  document.body.replaceChildren()
})

const action = (root: HTMLElement, selector: string): HTMLElement => {
  const element = root.querySelector<HTMLElement>(selector)

  if (!element) throw new Error(`Missing recipe action: ${selector}`)

  return element
}

test('notification requests are explicit, isolated, deduplicated, and do not mutate read state', () => {
  const root = document.createElement('div')

  root.dataset.lumenNotificationRecipe = ''
  root.innerHTML =
    '<button data-open>Notifications</button><span>Unread</span><button data-notification-read-id="one"><span>Mark as read</span></button><button data-notification-read-id="two" disabled>Pending</button><button data-notification-retry>Try again</button>'
  document.body.append(root)
  const reads: unknown[] = []
  let retries = 0

  root.addEventListener('lumen:notification-read-request', event => {
    if (event instanceof CustomEvent) {
      const detail: unknown = event.detail

      reads.push(detail)
    }
  })
  root.addEventListener('lumen:notification-retry-request', () => {
    retries += 1
  })
  const cleanup = bindNotificationBellRequests(root)

  bindNotificationBellRequests(root)
  action(root, '[data-open]').click()
  expect(reads).toEqual([])
  action(root, '[data-notification-read-id="one"] span').click()
  action(root, '[data-notification-read-id="two"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))
  expect(reads).toEqual([{ id: 'one' }])
  expect(root.textContent).toContain('Unread')
  action(root, '[data-notification-retry]').click()
  expect(retries).toBe(1)
  cleanup()
  action(root, '[data-notification-read-id="one"]').click()
  expect(reads).toHaveLength(1)
})

test('a nested notification instance does not trigger its parent request binding', () => {
  const parent = document.createElement('div')
  const child = document.createElement('div')

  parent.dataset.lumenNotificationRecipe = ''
  child.dataset.lumenNotificationRecipe = ''
  child.innerHTML = '<button data-notification-read-id="child">Read</button>'
  parent.append(child)
  document.body.append(parent)
  const requests: Event[] = []

  parent.addEventListener('lumen:notification-read-request', event => requests.push(event))
  const parentCleanup = bindNotificationBellRequests(parent)
  const childCleanup = bindNotificationBellRequests(child)

  action(child, 'button').click()
  expect(requests).toHaveLength(1)
  expect(requests[0]?.target).toBe(child)
  parentCleanup()
  childCleanup()
})

test('changelog retries bubble once and disabled retry controls do not submit', () => {
  const root = document.createElement('section')

  root.dataset.lumenChangelogRecipe = ''
  root.innerHTML = '<lumen-button data-changelog-retry disabled>Try again</lumen-button>'
  document.body.append(root)
  let requests = 0

  root.addEventListener('lumen:changelog-retry-request', () => {
    requests += 1
  })
  const cleanup = bindChangelogRequests(root)

  bindChangelogRequests(root)
  const retry = action(root, '[data-changelog-retry]')

  retry.click()
  expect(requests).toBe(0)
  retry.removeAttribute('disabled')
  retry.click()
  expect(requests).toBe(1)
  cleanup()
  retry.click()
  expect(requests).toBe(1)
})
