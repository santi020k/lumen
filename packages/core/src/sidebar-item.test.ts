import { describe, expect, test } from 'vitest'

import { resolveLumenSidebarItemBadge, resolveLumenSidebarItemLink } from './sidebar-item.js'

describe('resolveLumenSidebarItemLink', () => {
  test('keeps a plain link untouched', () => {
    expect(resolveLumenSidebarItemLink({ href: '/inbox' })).toEqual({
      'aria-current': undefined,
      'aria-disabled': undefined,
      href: '/inbox',
      role: undefined
    })
  })

  test('marks the current page', () => {
    expect(resolveLumenSidebarItemLink({ current: true, href: '/inbox' })['aria-current']).toBe('page')
  })

  test('drops href and keeps link semantics when disabled', () => {
    expect(resolveLumenSidebarItemLink({ current: true, disabled: true, href: '/billing' })).toEqual({
      'aria-current': 'page',
      'aria-disabled': 'true',
      href: undefined,
      role: 'link'
    })
  })

  test('treats an empty href as missing', () => {
    expect(resolveLumenSidebarItemLink({ href: '' }).href).toBeUndefined()
    expect(resolveLumenSidebarItemLink({ href: null }).href).toBeUndefined()
  })

  test('drops unsafe destinations through the shared navigation href policy', () => {
    // Unsafe destinations arrive as data, the way an untrusted CMS value would.
    for (const href of [['javascript', 'alert(1)'].join(':'), 'data:text/html,x', '//evil.example/a', 'https://user:pass@example.com/']) {
      expect(resolveLumenSidebarItemLink({ href }).href).toBeUndefined()
    }

    expect(resolveLumenSidebarItemLink({ href: '?tab=billing' }).href).toBe('?tab=billing')
    expect(resolveLumenSidebarItemLink({ href: 'https://example.com/inbox' }).href).toBe('https://example.com/inbox')
  })
})

describe('resolveLumenSidebarItemBadge', () => {
  test.each([
    [12, '12'],
    [0, '0'],
    [' new ', 'new'],
    ['   ', ''],
    [Number.NaN, ''],
    [Number.POSITIVE_INFINITY, ''],
    [undefined, ''],
    [null, '']
  ])('normalizes %j to %j', (value, expected) => {
    expect(resolveLumenSidebarItemBadge(value)).toBe(expected)
  })
})
