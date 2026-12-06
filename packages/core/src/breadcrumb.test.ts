import { describe, expect, test as it } from 'vitest'

import { resolveLumenBreadcrumbItems } from './breadcrumb.js'

describe('resolveLumenBreadcrumbItems', () => {
  it('marks the last item current and removes its link', () => {
    expect(
      resolveLumenBreadcrumbItems([
        { label: 'Home', href: '/' },
        { label: 'Docs', href: '/docs' },
        { label: 'Breadcrumb', href: '/docs/breadcrumb' }
      ])
    ).toEqual([
      { label: 'Home', href: '/', current: false },
      { label: 'Docs', href: '/docs', current: false },
      { label: 'Breadcrumb', href: undefined, current: true }
    ])
  })

  it('honors the first explicit current item only', () => {
    const resolved = resolveLumenBreadcrumbItems([
      { label: 'Home', href: '/' },
      { label: 'Section', href: '/section', current: true },
      { label: 'Filtered view', href: '/section?q=1', current: true }
    ])

    expect(resolved.map(item => item.current)).toEqual([false, true, false])
    expect(resolved[1]?.href).toBeUndefined()
    expect(resolved[2]?.href).toBe('/section?q=1')
  })

  it('renders ancestors without href as text and accepts an empty list', () => {
    expect(
      resolveLumenBreadcrumbItems([{ label: 'Workspace' }, { label: 'Settings', href: '' }, { label: 'Billing' }])
    ).toEqual([
      { label: 'Workspace', href: undefined, current: false },
      { label: 'Settings', href: undefined, current: false },
      { label: 'Billing', href: undefined, current: true }
    ])
    expect(resolveLumenBreadcrumbItems([])).toEqual([])
  })
})
