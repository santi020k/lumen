// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'

import { createChangelogLink } from '../templates/shared/changelog/src/lumen/changelog-events.js'
import { changelogAnchor } from '../templates/shared/changelog/src/lumen/changelog-model.js'
import { createNotificationLink } from '../templates/shared/notification-bell/src/lumen/notification-bell-events.js'

afterEach(() => {
  document.body.replaceChildren()
})

const links = [
  {
    name: 'notification title',
    create: createNotificationLink,
    label: 'Your export is ready',
    href: '/exports/report?download=1'
  },
  {
    name: 'notification inbox',
    create: createNotificationLink,
    label: 'See all notifications',
    href: '/notifications'
  },
  {
    name: 'changelog version',
    create: createChangelogLink,
    label: 'Version 6.0.0',
    href: `#${changelogAnchor('releases', '6.0.0')}`
  }
]

test.each(links)('$name exposes a named, keyboard-focusable native navigation link', ({ create, label, href }) => {
  const wrapper = create(document, label, href)

  document.body.append(wrapper)
  const anchor = wrapper.querySelector('a[href]')

  if (!(anchor instanceof HTMLAnchorElement)) throw new Error('Expected a native link inside lumen-link')

  expect(wrapper.localName).toBe('lumen-link')
  expect(wrapper.hasAttribute('href')).toBe(false)
  expect(anchor.textContent).toBe(label)
  expect(anchor.getAttribute('href')).toBe(href)
  expect(anchor.href).toBe(new URL(href, document.baseURI).href)
  expect(anchor.tabIndex).toBe(0)
  anchor.focus()
  expect(document.activeElement).toBe(anchor)
})

test.each([createNotificationLink, createChangelogLink])(
  'keeps link labels as text instead of interpreting markup',
  create => {
    const label = '<img src="invalid" onerror="alert(1)">'
    const wrapper = create(document, label, '/updates')

    expect(wrapper.querySelector('img')).toBeNull()
    expect(wrapper.querySelector('a')?.textContent).toBe(label)
  }
)
