// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'
import { defineLumenElements } from '../define.js'

test('a banner releases its offset when unpinned and disconnected', () => {
  defineLumenElements(['Banner'])
  const scope = document.createElement('div')
  scope.dataset.uiBannerScope = ''
  const banner = document.createElement('lumen-banner')
  vi.spyOn(banner, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 350, 30))
  scope.append(banner)
  document.body.append(scope)
  const height = () => scope.style.getPropertyValue('--ui-banner-height')
  try {
    expect(banner.getAttribute('role')).toBe('complementary')
    expect(height()).toBe('')
    banner.setAttribute('sticky', '')
    expect(height()).toBe('30px')
    banner.removeAttribute('sticky')
    expect(height()).toBe('')
    banner.setAttribute('sticky', '')
    banner.remove()
    expect(height()).toBe('')
  } finally {
    scope.remove()
  }
})
