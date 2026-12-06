import { describe, expect, test as it } from 'vitest'

import { getActiveSiteNavigationIndex, siteNavigationItems } from './site-navigation'

const getActiveLabel = (pathname: string): string | undefined => {
  const activeIndex = getActiveSiteNavigationIndex(pathname)

  return siteNavigationItems[activeIndex]?.label
}

describe('site navigation', () => {
  it.each([
    ['/docs', 'Docs'],
    ['/docs/components/button', 'Docs'],
    ['/changelog', 'Docs'],
    ['/guides', 'Guides'],
    ['/guides/ship-a-settings-screen', 'Guides'],
    ['/benchmark', 'Guides'],
    ['/templates/analytics-dashboard', 'Templates'],
    ['/blog', 'Blog'],
    ['/blog/what-makes-a-ui-primitive', 'Blog'],
    ['/community', 'Community'],
    ['/teams', 'Community']
  ])('maps %s to %s', (pathname, label) => {
    expect(getActiveLabel(pathname)).toBe(label)
  })

  it('does not claim an unrelated route', () => {
    expect(getActiveSiteNavigationIndex('/')).toBe(-1)
    expect(getActiveSiteNavigationIndex('/documentation')).toBe(-1)
    expect(getActiveSiteNavigationIndex('/blogs')).toBe(-1)
  })
})
