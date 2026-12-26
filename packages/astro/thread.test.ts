// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'

import { runtimeController } from './runtime/controllers/thread.js'

afterEach(() => {
  runtimeController.cleanup()
  document.body.replaceChildren()
})

test('binds one decorative SVG per Astro thread and releases it on cleanup', () => {
  document.body.innerHTML = '<div data-ui-thread data-from="save" data-to="saved"></div><div class="ui-thread"></div>'
  runtimeController.init(document)
  runtimeController.init(document)
  expect(document.querySelectorAll('[data-ui-thread] > svg')).toHaveLength(1)
  expect(document.querySelector('.ui-thread > svg')).toBeNull()
  runtimeController.cleanup()
  expect(document.querySelector('svg')).toBeNull()
})
