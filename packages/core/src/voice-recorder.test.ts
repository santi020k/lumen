// @vitest-environment jsdom
// cspell:words Grabar
import { afterEach, beforeEach, describe, expect, test as it, vi } from 'vitest'

import {
  bindLumenVoiceRecorder,
  type LumenVoiceRecorderChangeDetail,
  lumenVoiceRecorderChangeEvent,
  lumenVoiceRecorderLabels,
  parseLumenVoiceRecorderLabels
} from './voice-recorder.js'

/** No test touches a real microphone: every media API below is a fake. */
class FakeTrack {
  enabled = true
  readonly ended = new Set<() => void>()
  readonly stop = vi.fn()

  addEventListener(type: string, listener: () => void): void {
    if (type === 'ended') this.ended.add(listener)
  }

  end(): void {
    for (const listener of this.ended) listener()
  }
}

class FakeStream {
  readonly track = new FakeTrack()

  getAudioTracks(): FakeTrack[] {
    return [this.track]
  }

  getTracks(): FakeTrack[] {
    return [this.track]
  }
}

const recorders: FakeRecorder[] = []

class FakeRecorder extends EventTarget {
  static isTypeSupported = (type: string): boolean => type === 'audio/webm;codecs=opus'

  readonly mimeType: string
  state: 'inactive' | 'paused' | 'recording' = 'inactive'
  readonly start = vi.fn(() => {
    this.state = 'recording'
  })
  readonly pause = vi.fn(() => {
    this.state = 'paused'
  })
  readonly resume = vi.fn(() => {
    this.state = 'recording'
  })
  readonly stop = vi.fn(() => {
    if (this.state === 'inactive') return

    this.state = 'inactive'

    queueMicrotask(() => {
      this.dispatchEvent(
        Object.assign(new Event('dataavailable'), { data: new Blob(['sound'], { type: this.mimeType }) })
      )
      this.dispatchEvent(new Event('stop'))
    })
  })

  constructor(
    readonly stream: FakeStream,
    options: { mimeType?: string } = {}
  ) {
    super()

    this.mimeType = options.mimeType ?? ''

    recorders.push(this)
  }
}

const contexts: FakeAudioContext[] = []
const rate = 16_000
/** Two seconds: one of silence, then one at half volume. */
let decoded = Float32Array.from({ length: rate * 2 }, (_, index) => (index < rate ? 0 : 0.5))

const audioBuffer = (sampleRate: number) => ({
  getChannelData: () => decoded,
  numberOfChannels: 1,
  sampleRate
})

class FakeAudioContext {
  readonly close = vi.fn(() => Promise.resolve())

  constructor() {
    contexts.push(this)
  }

  createAnalyser() {
    return {
      fftSize: 2048,
      getByteTimeDomainData: (frame: Uint8Array) => frame.fill(200)
    }
  }

  createMediaStreamSource() {
    return { connect: vi.fn() }
  }

  decodeAudioData() {
    return Promise.resolve(audioBuffer(48_000))
  }
}

class FakeOfflineAudioContext {
  constructor(
    _channels: number,
    _length: number,
    readonly sampleRate: number
  ) {}

  decodeAudioData() {
    return Promise.resolve(audioBuffer(this.sampleRate))
  }
}

class FakeDataTransfer {
  readonly files: File[] = []
  readonly items = { add: (file: File) => this.files.push(file) }
}

interface Deferred {
  reject: (error: unknown) => void
  resolve: (stream: FakeStream) => void
}

let pending: Deferred[] = []
let getUserMedia: ReturnType<typeof vi.fn>
let urls = 0
const createObjectURL = vi.fn(() => {
  urls += 1
  return `blob:voice-${urls}`
})
const revokeObjectURL = vi.fn()

const flush = async (): Promise<void> => {
  for (let round = 0; round < 6; round += 1) await new Promise(resolve => setTimeout(resolve, 0))
}

const readFile = (blob: Blob): Promise<ArrayBuffer> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.addEventListener('load', () => {
      if (reader.result instanceof ArrayBuffer) resolve(reader.result)
      else reject(new Error('Expected bytes'))
    })
    reader.readAsArrayBuffer(blob)
  })

const markup = (attributes = ''): string => `
  <form><fieldset>
    <fieldset class="ui-voice-recorder" data-slot="voice-recorder" data-name="voice"
      aria-label="Voice note" ${attributes}>
      <p data-voice-fallback>Recording unavailable. Type a message instead.</p>
      <input type="file" data-voice-input>
    </fieldset>
  </fieldset></form>`

interface Mounted {
  attached: () => File[]
  changes: LumenVoiceRecorderChangeDetail[]
  cleanup: () => void
  input: HTMLInputElement
  part: <T extends HTMLElement>(slot: string, type: new () => T) => T
  root: HTMLElement
}

const cleanups = new Set<() => void>()

const mount = (attributes = ''): Mounted => {
  document.body.innerHTML = markup(attributes)

  const root = document.querySelector<HTMLElement>('.ui-voice-recorder')
  const input = root?.querySelector<HTMLInputElement>('input[data-voice-input]')

  if (!root || !input) throw new Error('Missing recorder fixture')
  let files: File[] = []

  // jsdom can't build a FileList, so the fake transfer's array stands in for one.
  Object.defineProperty(input, 'files', {
    configurable: true,
    get: () => files,
    set: (value: File[]) => {
      files = Array.from(value)
    }
  })

  const changes: LumenVoiceRecorderChangeDetail[] = []

  root.addEventListener(lumenVoiceRecorderChangeEvent, event => {
    changes.push((event as CustomEvent<LumenVoiceRecorderChangeDetail>).detail)
  })

  const cleanup = bindLumenVoiceRecorder(root)
  cleanups.add(cleanup)
  const part = <T extends HTMLElement>(slot: string, type: new () => T): T => {
    const element = root.querySelector(`[data-slot="${slot}"]`)

    if (!(element instanceof type)) throw new Error(`Missing ${slot}`)
    return element
  }

  return { attached: () => files, changes, cleanup, input, part, root }
}

const record = async (mounted: Mounted): Promise<FakeStream> => {
  mounted.part('voice-recorder-record', HTMLButtonElement).click()

  const stream = new FakeStream()

  pending.at(-1)?.resolve(stream)

  await flush()

  return stream
}

const recordClip = async (mounted: Mounted): Promise<FakeStream> => {
  const stream = await record(mounted)

  vi.advanceTimersByTime(2000)

  mounted.part('voice-recorder-finish', HTMLButtonElement).click()

  await flush()

  return stream
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance', 'Date'] })

  pending = []
  recorders.length = 0
  contexts.length = 0
  urls = 0
  decoded = Float32Array.from({ length: rate * 2 }, (_, index) => (index < rate ? 0 : 0.5))

  getUserMedia = vi.fn(
    () =>
      new Promise<FakeStream>((resolve, reject) => {
        pending.push({ reject, resolve })
      })
  )

  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })

  vi.stubGlobal('MediaRecorder', FakeRecorder)
  vi.stubGlobal('AudioContext', FakeAudioContext)
  vi.stubGlobal('OfflineAudioContext', FakeOfflineAudioContext)
  vi.stubGlobal('DataTransfer', FakeDataTransfer)

  Object.assign(URL, { createObjectURL, revokeObjectURL })

  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined)

  createObjectURL.mockClear()
  revokeObjectURL.mockClear()
})

afterEach(() => {
  for (const release of cleanups) release()
  cleanups.clear()
  document.body.innerHTML = ''

  Reflect.deleteProperty(navigator, 'mediaDevices')

  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('parseLumenVoiceRecorderLabels', () => {
  it('keeps known text labels and ignores everything else', () => {
    expect(parseLumenVoiceRecorderLabels('{"record":"Grabar","pause":3,"other":"x","finish":"  "}')).toEqual({
      ...lumenVoiceRecorderLabels,
      record: 'Grabar'
    })
    expect(parseLumenVoiceRecorderLabels('{broken')).toEqual(lumenVoiceRecorderLabels)
    expect(parseLumenVoiceRecorderLabels('["record"]')).toEqual(lumenVoiceRecorderLabels)
    expect(parseLumenVoiceRecorderLabels(undefined)).toEqual(lumenVoiceRecorderLabels)
  })
})

describe('bindLumenVoiceRecorder', () => {
  it('leaves the fallback in place without recording support', () => {
    Reflect.deleteProperty(navigator, 'mediaDevices')

    const { cleanup, root } = mount()

    expect(root.dataset.state).toBe('unsupported')
    expect(root.querySelector<HTMLElement>('[data-voice-fallback]')?.hidden).toBe(false)
    expect(root.querySelector('.ui-voice-recorder__record')).toBeNull()

    cleanup()

    expect(root.dataset.state).toBeUndefined()
  })

  it('builds localized controls and never asks for the microphone on its own', () => {
    const { part, root } = mount(`data-labels='{"record":"Grabar","trimStart":"Inicio"}'`)
    const button = part('voice-recorder-record', HTMLButtonElement)

    expect(getUserMedia).not.toHaveBeenCalled()
    expect(root.dataset.state).toBe('idle')
    expect(root.querySelector<HTMLElement>('[data-voice-fallback]')?.hidden).toBe(true)
    expect(button.type).toBe('button')
    expect(button.classList.contains('ui-button')).toBe(true)
    expect(button.textContent).toBe('Grabar')
    expect(button.hidden).toBe(false)
    expect(part('voice-recorder-finish', HTMLButtonElement).hidden).toBe(true)
    expect(part('voice-recorder-trim-start', HTMLInputElement).getAttribute('aria-label')).toBe('Inicio')
    expect(part('voice-recorder-status', HTMLElement).getAttribute('role')).toBe('status')
    expect(part('voice-recorder-time', HTMLElement).textContent).toBe('0:00 / 2:00')
  })

  it('records, pauses and resumes with a live meter and timer', async () => {
    const mounted = mount()
    const { part, root } = mounted

    part('voice-recorder-record', HTMLButtonElement).click()

    expect(root.dataset.state).toBe('requesting')
    expect(getUserMedia).toHaveBeenCalledWith({
      audio: { autoGainControl: true, echoCancellation: true, noiseSuppression: true }
    })

    pending[0]?.resolve(new FakeStream())

    await flush()

    const recorder = recorders[0]

    expect(root.dataset.state).toBe('recording')
    expect(recorder?.mimeType).toBe('audio/webm;codecs=opus')
    expect(recorder?.start).toHaveBeenCalled()

    vi.advanceTimersByTime(1000)

    expect(part('voice-recorder-time', HTMLElement).textContent).toBe('0:01 / 2:00')
    expect(
      root.querySelector<HTMLElement>('.ui-voice-recorder__bar:last-child')?.style.getPropertyValue('--ui-voice-level')
    ).not.toBe('0.00')

    part('voice-recorder-pause', HTMLButtonElement).click()

    expect(root.dataset.state).toBe('paused')
    expect(recorder?.pause).toHaveBeenCalled()
    expect(recorder?.stream.track.enabled).toBe(false)
    expect(part('voice-recorder-pause', HTMLButtonElement).textContent).toBe('Resume')

    vi.advanceTimersByTime(5000)

    expect(part('voice-recorder-time', HTMLElement).textContent).toBe('0:01 / 2:00')

    part('voice-recorder-pause', HTMLButtonElement).click()

    vi.advanceTimersByTime(1000)

    expect(recorder?.resume).toHaveBeenCalled()
    expect(recorder?.stream.track.enabled).toBe(true)
    expect(part('voice-recorder-time', HTMLElement).textContent).toBe('0:02 / 2:00')
  })

  it('finishes into a WAV file attached to the form, the player and the change event', async () => {
    const mounted = mount()
    const stream = await recordClip(mounted)
    const { attached, changes, part, root } = mounted
    const detail = changes.at(-1)
    const wave = part('dot-wave', HTMLElement)

    expect(root.dataset.state).toBe('review')
    expect(stream.track.stop).toHaveBeenCalled()
    expect(contexts[0]?.close).toHaveBeenCalled()
    expect(detail?.file?.name).toBe('voice.wav')
    expect(detail?.file?.type).toBe('audio/wav')
    expect(detail?.file?.size).toBe(44 + rate * 2 * 2)
    expect(detail?.duration).toBe(2)
    expect(detail?.peaks).toHaveLength(64)
    expect(detail?.peaks[0]).toBe(0)
    expect(detail?.peaks.at(-1)).toBe(1)
    expect(attached()).toEqual([detail?.file])
    expect(wave.querySelector('audio')?.getAttribute('src')).toBe('blob:voice-1')
    expect(wave.dataset.duration).toBe('2')
    expect(wave.dataset.peaks?.split(' ')).toHaveLength(64)
    expect(part('voice-recorder-review', HTMLElement).hidden).toBe(false)
    expect(part('voice-recorder-status', HTMLElement).textContent).toBe('Recording ready, 0:02.0.')
  })

  it('slices the PCM when the trim changes and revokes the old address', async () => {
    const mounted = mount()

    await recordClip(mounted)

    const { changes, part } = mounted
    const start = part('voice-recorder-trim-start', HTMLInputElement)

    start.value = '1'

    start.dispatchEvent(new Event('input'))

    expect(start.getAttribute('aria-valuetext')).toBe('0:01.0')
    expect(changes).toHaveLength(1)

    start.dispatchEvent(new Event('change'))

    const trimmed = changes.at(-1)
    const bytes = new DataView(await readFile(trimmed?.file ?? new Blob()))

    expect(mounted.attached()).toEqual([trimmed?.file])
    expect(part('voice-recorder-status', HTMLElement).textContent).toBe('Recording ready, 0:01.0.')
    expect(trimmed?.duration).toBe(1)
    expect(trimmed?.file?.size).toBe(44 + rate * 2)
    expect(bytes.getInt16(44, true)).toBe(Math.round(0.5 * 0x7fff))
    expect(trimmed?.peaks.every(peak => peak === 1)).toBe(true)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:voice-1')

    // Moving the end before the start pushes the start back to keep half a second.
    const end = part('voice-recorder-trim-end', HTMLInputElement)

    end.value = '0.2'

    end.dispatchEvent(new Event('input'))
    end.dispatchEvent(new Event('change'))

    expect(changes.at(-1)?.duration).toBe(0.5)
  })

  it('deletes the recording and clears the form field', async () => {
    const mounted = mount()

    await recordClip(mounted)

    const { attached, changes, part, root } = mounted

    part('voice-recorder-discard', HTMLButtonElement).click()

    expect(root.dataset.state).toBe('idle')
    expect(changes.at(-1)).toEqual({ duration: 0, file: null, peaks: [] })
    expect(attached()).toEqual([])
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:voice-1')
    expect(root.querySelector('audio')?.hasAttribute('src')).toBe(false)
    expect(document.activeElement).toBe(part('voice-recorder-record', HTMLButtonElement))
    expect(part('voice-recorder-status', HTMLElement).textContent).toBe('Recording deleted.')
  })

  it('records again from review after dropping the previous file', async () => {
    const mounted = mount()

    await recordClip(mounted)

    mounted.part('voice-recorder-retry', HTMLButtonElement).click()

    expect(mounted.changes.at(-1)?.file).toBeNull()
    expect(getUserMedia).toHaveBeenCalledTimes(2)
    expect(mounted.root.dataset.state).toBe('requesting')
  })

  it('stops at the page limit, and never allows more than five minutes', async () => {
    const mounted = mount()

    mounted.root.dataset.maxSeconds = '2'

    await record(mounted)

    vi.advanceTimersByTime(2100)

    expect(recorders[0]?.stop).toHaveBeenCalled()

    await flush()

    expect(mounted.root.dataset.state).toBe('review')

    mounted.cleanup()

    const capped = mount('data-max-seconds="9999"')

    expect(capped.part('voice-recorder-time', HTMLElement).textContent).toBe('0:00 / 5:00')
  })

  it('keeps the recorded part when the microphone goes away', async () => {
    const mounted = mount()
    const stream = await record(mounted)

    stream.track.end()

    await flush()

    expect(mounted.root.dataset.state).toBe('review')
    expect(mounted.changes.at(-1)?.file).not.toBeNull()
  })

  it.each([
    ['NotAllowedError', 'Microphone access is blocked.'],
    ['NotFoundError', 'No microphone found.'],
    ['NotReadableError', 'Microphone is in use.'],
    ['TypeError', 'Recording failed.']
  ])('reports %s and offers another try', async (name, message) => {
    const { part, root } = mount()

    part('voice-recorder-record', HTMLButtonElement).click()

    pending[0]?.reject(Object.assign(new Error('denied'), { name }))

    await flush()

    expect(root.dataset.state).toBe('error')
    expect(part('voice-recorder-status', HTMLElement).textContent).toBe(message)
    expect(part('voice-recorder-status', HTMLElement).dataset.tone).toBe('danger')
    expect(part('voice-recorder-record', HTMLButtonElement).hidden).toBe(false)
  })

  it('reports an empty recording', async () => {
    decoded = new Float32Array(0)

    const mounted = mount()

    await recordClip(mounted)

    expect(mounted.root.dataset.state).toBe('error')
    expect(mounted.part('voice-recorder-status', HTMLElement).textContent).toBe('Nothing was recorded.')
    expect(mounted.changes).toHaveLength(0)
  })

  it('releases a permission that arrives after cancel or destroy', async () => {
    const mounted = mount()

    mounted.part('voice-recorder-record', HTMLButtonElement).click()
    mounted.part('voice-recorder-cancel', HTMLButtonElement).click()

    const late = new FakeStream()

    pending[0]?.resolve(late)

    await flush()

    expect(late.track.stop).toHaveBeenCalled()
    expect(recorders).toHaveLength(0)
    expect(mounted.root.dataset.state).toBe('idle')

    mounted.part('voice-recorder-record', HTMLButtonElement).click()
    mounted.cleanup()

    const afterDestroy = new FakeStream()

    pending[1]?.resolve(afterDestroy)

    await flush()

    expect(afterDestroy.track.stop).toHaveBeenCalled()
    expect(recorders).toHaveLength(0)
  })

  it('cancels a recording without producing a file', async () => {
    const mounted = mount()
    const stream = await record(mounted)

    mounted.part('voice-recorder-cancel', HTMLButtonElement).click()

    await flush()

    expect(stream.track.stop).toHaveBeenCalled()
    expect(mounted.root.dataset.state).toBe('idle')
    expect(mounted.changes).toHaveLength(0)
  })

  it.each(['disabled', 'data-disabled'])('honors %s and closes the microphone when it changes', async attribute => {
    const disabled = mount(attribute)

    disabled.part('voice-recorder-record', HTMLButtonElement).click()

    expect(disabled.part('voice-recorder-record', HTMLButtonElement).disabled).toBe(true)
    expect(getUserMedia).not.toHaveBeenCalled()

    disabled.cleanup()

    const mounted = mount()
    const stream = await record(mounted)

    mounted.root.setAttribute(attribute, '')

    await flush()

    expect(stream.track.stop).toHaveBeenCalled()
    expect(mounted.root.dataset.state).toBe('idle')
    expect(mounted.part('voice-recorder-record', HTMLButtonElement).disabled).toBe(true)
    expect(mounted.input.disabled).toBe(true)
  })

  it('keeps an empty file out of submissions and blocks submission while recording', async () => {
    const mounted = mount()
    const form = mounted.input.form

    expect(mounted.input.disabled).toBe(true)
    await record(mounted)
    expect(form?.dispatchEvent(new Event('submit', { cancelable: true }))).toBe(false)
    mounted.part('voice-recorder-finish', HTMLButtonElement).click()
    expect(form?.dispatchEvent(new Event('submit', { cancelable: true }))).toBe(false)
    await flush()
    expect(mounted.input.disabled).toBe(false)
    expect(form?.dispatchEvent(new Event('submit', { cancelable: true }))).toBe(true)
  })

  it('submits through formdata when the browser cannot construct a DataTransfer', async () => {
    vi.stubGlobal('DataTransfer', undefined)
    const mounted = mount()
    await recordClip(mounted)

    const formData = new FormData()
    mounted.input.form?.dispatchEvent(Object.assign(new Event('formdata'), { formData }))
    expect(mounted.input.disabled).toBe(true)
    expect(formData.get('voice')).toEqual(mounted.changes.at(-1)?.file)
  })

  it('falls back to the latest trim when a browser silently ignores input.files', async () => {
    const mounted = mount()

    await recordClip(mounted)

    const start = mounted.part('voice-recorder-trim-start', HTMLInputElement)

    Object.defineProperty(mounted.input, 'files', {
      configurable: true,
      get: mounted.attached,
      set: () => undefined
    })
    start.value = '1'
    start.dispatchEvent(new Event('input'))
    start.dispatchEvent(new Event('change'))

    const formData = new FormData()

    mounted.input.form?.dispatchEvent(Object.assign(new Event('formdata'), { formData }))
    expect(mounted.input.disabled).toBe(true)
    expect(formData.getAll('voice')).toHaveLength(1)
    expect(formData.get('voice')).toBe(mounted.changes.at(-1)?.file)
    expect(mounted.changes.at(-1)?.file?.size).toBe(44 + rate * 2)
  })

  it('closes a paused microphone as soon as an enclosing fieldset is disabled', async () => {
    const mounted = mount()
    const stream = await record(mounted)

    mounted.part('voice-recorder-pause', HTMLButtonElement).click()
    mounted.root.parentElement?.closest('fieldset')?.setAttribute('disabled', '')

    await flush()

    expect(stream.track.stop).toHaveBeenCalled()
    expect(mounted.root.dataset.state).toBe('idle')
    expect(mounted.part('voice-recorder-record', HTMLButtonElement).disabled).toBe(true)
  })

  it('drops permission arriving after the recorder leaves the page', async () => {
    const mounted = mount()
    const stream = new FakeStream()

    mounted.part('voice-recorder-record', HTMLButtonElement).click()
    mounted.root.remove()
    pending.at(-1)?.resolve(stream)

    await flush()

    expect(stream.track.stop).toHaveBeenCalled()
    expect(recorders).toHaveLength(0)
  })

  it('stops a detached recorder even without a framework cleanup', async () => {
    const mounted = mount()
    const stream = await record(mounted)

    mounted.root.remove()
    vi.advanceTimersByTime(100)

    expect(stream.track.stop).toHaveBeenCalled()
    expect(mounted.changes).toHaveLength(0)
  })

  it('ends an active session on page exit without saving it', async () => {
    const mounted = mount()
    const stream = await record(mounted)

    window.dispatchEvent(new Event('pagehide'))
    expect(stream.track.stop).toHaveBeenCalled()
    expect(mounted.root.dataset.state).toBe('idle')
    expect(mounted.changes).toHaveLength(0)
  })

  it.each(['recording', 'review'])('preserves %s on a cancelled reset', async state => {
    const mounted = mount()
    if (state === 'review') await recordClip(mounted)
    else await record(mounted)
    const form = mounted.root.closest('form')
    form?.addEventListener('reset', event => {
      event.preventDefault()
    })
    form?.reset()
    await flush()
    expect(mounted.root.dataset.state).toBe(state)
    expect(mounted.attached()).toHaveLength(state === 'review' ? 1 : 0)
  })

  it('discards on form reset', async () => {
    const mounted = mount()

    await recordClip(mounted)

    mounted.root.closest('form')?.reset()
    await flush()

    expect(mounted.root.dataset.state).toBe('idle')
    expect(mounted.changes.at(-1)?.file).toBeNull()
  })

  it('keeps the recording through the reset microtask checkpoint', async () => {
    const mounted = mount()
    await recordClip(mounted)

    mounted.root.closest('form')?.reset()
    await Promise.resolve()
    expect(mounted.root.dataset.state).toBe('review')

    mounted.cleanup()
    const changes = mounted.changes.length
    await flush()
    expect(mounted.changes).toHaveLength(changes)
  })

  it('restores the host on destroy and binds once', async () => {
    const mounted = mount()

    expect(bindLumenVoiceRecorder(mounted.root)).toBeTypeOf('function')
    expect(mounted.root.querySelectorAll('[data-slot="voice-recorder-capture"]')).toHaveLength(1)

    const stream = await recordClip(mounted)

    mounted.cleanup()

    expect(stream.track.stop).toHaveBeenCalled()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:voice-1')
    expect(mounted.root.querySelector('[data-slot^="voice-recorder-"]')).toBeNull()
    expect(mounted.root.querySelector('.ui-dot-wave')).toBeNull()
    expect(mounted.root.querySelector<HTMLElement>('[data-voice-fallback]')?.hidden).toBe(false)
    expect(mounted.root.dataset.state).toBeUndefined()
    expect(mounted.root.querySelector('input[data-voice-input]')).toBe(mounted.input)
  })

  it('creates its own hidden file input when the host has none', () => {
    document.body.innerHTML = '<div class="ui-voice-recorder" data-name="note"><p data-voice-fallback>No</p></div>'

    const root = document.querySelector<HTMLElement>('.ui-voice-recorder')

    if (!root) throw new Error('Missing recorder fixture')
    const cleanup = bindLumenVoiceRecorder(root)
    const input = root.querySelector<HTMLInputElement>('input[type="file"]')

    expect(input?.name).toBe('note')
    expect(input?.hidden).toBe(true)
    expect(input?.tabIndex).toBe(-1)

    cleanup()

    expect(root.querySelector('input')).toBeNull()
  })

  it('names its own file input after the recorder', async () => {
    document.body.innerHTML = `
      <span id="voice-title">Voice note</span>
      <div class="ui-voice-recorder" aria-labelledby="voice-title"><p data-voice-fallback>No</p></div>`

    const root = document.querySelector<HTMLElement>('.ui-voice-recorder')

    if (!root) throw new Error('Missing recorder fixture')
    const cleanup = bindLumenVoiceRecorder(root)
    cleanups.add(cleanup)
    const input = root.querySelector<HTMLInputElement>('input[type="file"]')

    expect(input?.getAttribute('aria-labelledby')).toBe('voice-title')
    expect(input?.hasAttribute('aria-label')).toBe(false)

    root.removeAttribute('aria-labelledby')
    root.setAttribute('aria-label', 'Reply')
    await flush()

    expect(input?.hasAttribute('aria-labelledby')).toBe(false)
    expect(input?.getAttribute('aria-label')).toBe('Reply')

    root.removeAttribute('aria-label')
    root.dataset.labels = JSON.stringify({ playback: 'Audio' })
    await flush()

    expect(input?.getAttribute('aria-label')).toBe('Audio')
    expect(input?.hidden).toBe(true)
    expect(input?.tabIndex).toBe(-1)
  })

  it('leaves the name of a host input alone', () => {
    const mounted = mount()

    expect(mounted.input.hasAttribute('aria-label')).toBe(false)
    expect(mounted.input.hasAttribute('aria-labelledby')).toBe(false)
  })
})
