// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'

import { runtimeFeatures } from './runtime/features.js'

test.each(runtimeFeatures)('loads the $name controller even if its trigger left the page', async feature => {
  const request = feature.load()

  // jsdom creates the link but does not fetch the toast stylesheet.
  if (feature.name === 'toast') {
    await vi.dynamicImportSettled()
    const link = document.head.querySelector('link[rel="stylesheet"]')

    if (!(link instanceof HTMLLinkElement)) throw new Error('Expected a toast stylesheet link')
    link.dispatchEvent(new Event('load'))
  }

  const controller = await request
  const scope = document.createDocumentFragment()

  try {
    // A client navigation can remove the matching markup while the chunk is in flight.
    controller.init(scope)
    expect(scope.childNodes).toHaveLength(0)

    for (const dismissal of [controller.escape, controller.outside]) {
      if (!dismissal) continue
      expect(dismissal.close).toBeTypeOf('function')
      expect(scope.querySelector(dismissal.selector)).toBeNull()
    }
  } finally {
    controller.cleanup?.()
  }
})
