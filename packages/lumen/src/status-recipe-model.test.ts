import { expect, test } from 'vitest'

import {
  changelogAnchor,
  changelogDate,
  changelogReleases
} from '../templates/shared/changelog/src/lumen/changelog-model.js'
import {
  notificationButtonLabel,
  notificationCount,
  notificationDate,
  notificationHref
} from '../templates/shared/notification-bell/src/lumen/notification-bell-model.js'

test('notification counts distinguish unknown, empty, and unread without changing application data', () => {
  expect(notificationCount({ state: 'loading' })).toBeUndefined()
  expect(notificationCount({ state: 'error', message: 'Offline' })).toBeUndefined()
  expect(notificationCount({ state: 'ready', items: [] })).toBe(0)
  expect(notificationButtonLabel(undefined)).toBe('Notifications')
  expect(notificationButtonLabel(0)).toBe('Notifications')
  expect(notificationButtonLabel(12)).toBe('Notifications, 12 unread')
})

test('notification links reject executable and protocol-relative destinations', () => {
  for (const href of ['javascript:alert(1)', 'data:text/html,hello', '//example.com', '/\\example.com']) {
    expect(notificationHref(href)).toBeUndefined()
  }
  expect(notificationHref('/inbox')).toBe('/inbox')
  expect(notificationHref('#invitation')).toBe('#invitation')
  expect(notificationHref('https://example.com/inbox')).toBe('https://example.com/inbox')
})

test('release ordering is immutable, repeated versions have one anchor, and bad dates have safe text', () => {
  const releases = [
    { version: '1.0.0', date: '2026-01-01', notes: [] },
    { version: '2.0.0', date: '2026-12-01', notes: [] },
    { version: '1.0.0', date: '2026-02-01', notes: [] }
  ]

  expect(changelogReleases({ state: 'ready', releases }).map(release => release.version)).toEqual(['2.0.0', '1.0.0'])
  expect(releases.map(release => release.version)).toEqual(['1.0.0', '2.0.0', '1.0.0'])
  expect(changelogAnchor('history', 'a.b')).not.toBe(changelogAnchor('history', 'a-b'))
  expect(changelogAnchor('history', '1.0.0')).not.toBe(changelogAnchor('other', '1.0.0'))
  expect(changelogDate('invalid')).toEqual({ label: 'Date unavailable' })
  expect(notificationDate('invalid')).toEqual({ label: 'Date unavailable' })
  expect(changelogDate('2026-12-01').dateTime).toBe('2026-12-01T00:00:00.000Z')
})
