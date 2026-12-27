// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'

import { VoiceRecorder } from './voice-recorder.js'

const { bind, cleanup } = vi.hoisted(() => {
  const stop = vi.fn()

  return { bind: vi.fn(() => stop), cleanup: stop }
})

vi.mock('@santi020k/lumen-core/voice-recorder', () => ({ bindLumenVoiceRecorder: bind }))

Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)

test('shows a text fallback during server rendering', () => {
  const html = renderToStaticMarkup(<VoiceRecorder label="Voice note" name="clip" fallback="Type instead" />)

  expect(html).toContain('<fieldset')
  expect(html).toContain('data-name="clip"')
  expect(html).toContain('data-voice-fallback="">Type instead')
  expect(html).not.toContain('<audio')
  expect(bind).not.toHaveBeenCalled()
})

test('updates the callback without restarting the recording and releases it on unmount', async () => {
  const host = document.createElement('div')
  const root = createRoot(host)
  const listener = vi.fn()
  const detail = { duration: 0, file: null, peaks: [] }

  await act(async () => {
    root.render(<VoiceRecorder name="clip" label="Reply" />)
  })
  await vi.dynamicImportSettled()
  await act(async () => {
    root.render(<VoiceRecorder name="clip" label="Reply" onRecordingChange={listener} />)
  })
  host.firstElementChild?.dispatchEvent(new CustomEvent('ui:voice-recorder-change', { detail }))

  expect(listener).toHaveBeenCalledExactlyOnceWith(detail)
  expect(bind).toHaveBeenCalledExactlyOnceWith(host.firstElementChild)

  act(() => {
    root.unmount()
  })
  expect(cleanup).toHaveBeenCalledOnce()
})
