// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'
import { cleanupBanners, initBanners } from './runtime/features/banner.js'

test('offsets sticky headers in DOM order and restores the original offset on cleanup', () => {
  const style = document.documentElement.style
  style.setProperty('--ui-banner-height', '4px')
  const first = document.createElement('aside')
  const last = document.createElement('aside')
  first.dataset.uiBanner = ''
  last.dataset.uiBanner = ''
  const bounds = vi.spyOn(first, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 250, 40))
  vi.spyOn(last, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 250, 25))
  document.body.append(first, last)
  try {
    initBanners(last)
    initBanners(document)
    expect(last.style.getPropertyValue('--ui-banner-offset')).toBe('40px')
    expect(style.getPropertyValue('--ui-banner-height')).toBe('65px')
    bounds.mockReturnValue(new DOMRect(0, 0, 100, 80))
    window.dispatchEvent(new Event('resize'))
    expect(style.getPropertyValue('--ui-banner-height')).toBe('105px')
    first.remove()
    initBanners(document)
    expect(style.getPropertyValue('--ui-banner-height')).toBe('25px')
    expect(last.style.getPropertyValue('--ui-banner-offset')).toBe('0px')
  } finally {
    cleanupBanners()
    first.remove()
    last.remove()
  }
  expect(style.getPropertyValue('--ui-banner-height')).toBe('4px')
  style.removeProperty('--ui-banner-height')
})
