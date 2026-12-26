// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'

import { defineLumenElements } from './index.js'

const { bind, cleanup } = vi.hoisted(() => {
  const stop = vi.fn()

  return { bind: vi.fn(() => stop), cleanup: stop }
})

vi.mock('@santi020k/lumen-core/voice-recorder', () => ({ bindLumenVoiceRecorder: bind }))

test('registers a localizable voice field, follows attribute changes and cleans up on disconnect', async () => {
  defineLumenElements(['VoiceRecorder'])

  const note = document.createElement('lumen-voice-recorder')

  note.setAttribute('label', 'Reply')
  note.setAttribute('name', 'audio')
  note.setAttribute('max-seconds', '30')
  note.setAttribute('labels', '{"record":"Start recording"}')

  document.body.append(note)
  await vi.dynamicImportSettled()

  expect(note.classList.contains('ui-voice-recorder')).toBe(true)
  expect(note.getAttribute('aria-label')).toBe('Reply')
  expect(note.dataset.name).toBe('audio')
  expect(note.dataset.maxSeconds).toBe('30')
  expect(note.dataset.labels).toBe('{"record":"Start recording"}')
  note.toggleAttribute('disabled', true)
  expect(note.dataset.disabled).toBe('')
  note.setAttribute('name', 'reply')
  expect(note.dataset.name).toBe('reply')
  expect(bind).toHaveBeenCalledExactlyOnceWith(note)
  note.remove()
  expect(cleanup).toHaveBeenCalledOnce()
})
