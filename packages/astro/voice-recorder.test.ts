// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

import { runtimeController } from './runtime/controllers/voice-recorder.js'

const { bind, cleanup } = vi.hoisted(() => {
  const stop = vi.fn()

  return { bind: vi.fn(() => stop), cleanup: stop }
})

vi.mock('@santi020k/lumen-core/voice-recorder', () => ({ bindLumenVoiceRecorder: bind }))

afterEach(() => {
  runtimeController.cleanup()
  document.body.replaceChildren()
  vi.clearAllMocks()
})

test('binds Astro recorders once and releases them on navigation', () => {
  document.body.innerHTML = `
    <div data-ui-voice-recorder id="note"></div>
    <section data-ui-owner="demo"><div data-ui-voice-recorder></div></section>
  `

  runtimeController.init(document)
  runtimeController.init(document)
  expect(bind).toHaveBeenCalledExactlyOnceWith(document.getElementById('note'))

  document.dispatchEvent(new Event('astro:before-swap'))
  runtimeController.cleanup()
  expect(cleanup).toHaveBeenCalledOnce()
})
