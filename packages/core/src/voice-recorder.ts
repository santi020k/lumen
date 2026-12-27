import { bindLumenDotWave } from './dot-wave.js'
import { formatLumenDotWavePeaks, formatLumenDotWaveTime, lumenDotWaveLabels } from './dot-wave-options.js'
import { createLumenIconElement } from './icon-element.js'
import type { LumenIconData } from './icon-packs.js'
import Check from './interface-icons/check.generated.js'
import Mic from './interface-icons/mic.generated.js'
import Pause from './interface-icons/pause.generated.js'
import Play from './interface-icons/play.generated.js'
import RotateCcw from './interface-icons/rotate-ccw.generated.js'
import Trash from './interface-icons/trash.generated.js'
import X from './interface-icons/x.generated.js'
import { formatLumenMessageTemplate } from './message-template.js'
import { isLumenWorkflowMotionReduced } from './motion-workflows.js'
import {
  downsampleLumenVoiceSamples,
  encodeLumenVoiceWav,
  lumenVoiceSampleRate,
  measureLumenVoiceLevel,
  measureLumenVoicePeaks,
  mixLumenVoiceChannels,
  normalizeLumenVoiceTrim,
  resolveLumenVoiceMaxSeconds,
  sliceLumenVoiceSamples
} from './voice-audio.js'

export type LumenVoiceRecorderState =
  'error' | 'idle' | 'paused' | 'processing' | 'recording' | 'requesting' | 'review' | 'unsupported'

/** Detail of `ui:voice-recorder-change`. `file` is a mono 16-bit WAV, or `null` after a delete. */
export interface LumenVoiceRecorderChangeDetail {
  duration: number
  file: File | null
  peaks: number[]
}

export const lumenVoiceRecorderChangeEvent = 'ui:voice-recorder-change'

/** Templates: `time` takes `{elapsed}` and `{limit}`, `trimRange` `{start}` and `{end}`, `ready` `{duration}`. */
export interface LumenVoiceRecorderLabels {
  busy: string
  cancel: string
  cancelled: string
  deleted: string
  denied: string
  discard: string
  empty: string
  failed: string
  finish: string
  limit: string
  missing: string
  pause: string
  paused: string
  play: string
  playback: string
  position: string
  processing: string
  ready: string
  record: string
  recording: string
  requesting: string
  resume: string
  retry: string
  seek: string
  time: string
  trimEnd: string
  trimRange: string
  trimStart: string
}

export const lumenVoiceRecorderLabels: Readonly<LumenVoiceRecorderLabels> = Object.freeze({
  busy: 'Microphone is in use.',
  cancel: 'Cancel',
  cancelled: 'Recording canceled.',
  deleted: 'Recording deleted.',
  denied: 'Microphone access is blocked.',
  discard: 'Delete',
  empty: 'Nothing was recorded.',
  failed: 'Recording failed.',
  finish: 'Done',
  limit: 'Time limit reached.',
  missing: 'No microphone found.',
  pause: lumenDotWaveLabels.pause,
  paused: 'Paused.',
  play: lumenDotWaveLabels.play,
  playback: 'Recording',
  position: lumenDotWaveLabels.position,
  processing: 'Preparing recording…',
  ready: 'Recording ready, {duration}.',
  record: 'Record',
  recording: 'Recording.',
  requesting: 'Waiting for microphone…',
  resume: 'Resume',
  retry: 'Record again',
  seek: lumenDotWaveLabels.seek,
  time: '{elapsed} / {limit}',
  trimEnd: 'Trim end',
  trimRange: '{start} – {end}',
  trimStart: 'Trim start'
})

/** Reads a `data-labels` JSON object. Unknown keys, non-text values and broken JSON fall back to defaults. */
export const parseLumenVoiceRecorderLabels = (value: string | null | undefined): LumenVoiceRecorderLabels => {
  const labels: LumenVoiceRecorderLabels = { ...lumenVoiceRecorderLabels }

  if (!value) return labels

  let parsed: unknown

  try {
    parsed = JSON.parse(value)
  } catch {
    return labels
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return labels

  for (const key of Object.keys(lumenVoiceRecorderLabels) as (keyof LumenVoiceRecorderLabels)[]) {
    const label: unknown = Reflect.get(parsed, key)

    if (typeof label === 'string' && label.trim() !== '') labels[key] = label
  }

  return labels
}

const meterBars = 32
const peakCount = 64
const tickMs = 100
const mimeTypes = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm']
const bound = new WeakSet<HTMLElement>()

const errorLabel = (error: unknown): keyof LumenVoiceRecorderLabels => {
  const name = error && typeof error === 'object' && 'name' in error ? String(error.name) : ''

  if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') return 'denied'

  if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'DevicesNotFoundError') return 'missing'

  if (name === 'NotReadableError' || name === 'AbortError' || name === 'TrackStartError') return 'busy'

  return 'failed'
}

/** A file name from `data-name`: letters, digits, `-` and `_`, at most 64 characters. */
const fileBase = (name: string): string => {
  let result = ''

  for (const character of name.slice(0, 64)) result += /[\w-]/u.test(character) ? character : '-'

  return result || 'voice'
}

const readBytes = (blob: Blob, view: Window & typeof globalThis): Promise<ArrayBuffer> =>
  typeof blob.arrayBuffer === 'function'
    ? blob.arrayBuffer()
    : new Promise((resolve, reject) => {
        const reader = new view.FileReader()

        reader.addEventListener('load', () => {
          if (reader.result instanceof ArrayBuffer) resolve(reader.result)
          else reject(new Error('Unreadable recording'))
        })
        reader.addEventListener('error', () => {
          reject(reader.error ?? new Error('Unreadable recording'))
        })
        reader.readAsArrayBuffer(blob)
      })

interface Clip {
  duration: number
  rate: number
  samples: Float32Array
}

const toClip = (audio: AudioBuffer): Clip => {
  const channels = Array.from({ length: audio.numberOfChannels }, (_, index) => audio.getChannelData(index))
  const mixed = mixLumenVoiceChannels(channels)
  const rate = Math.min(audio.sampleRate, lumenVoiceSampleRate)
  const samples = downsampleLumenVoiceSamples(mixed, audio.sampleRate, rate)

  return { duration: samples.length / rate, rate, samples }
}

interface Capture {
  analyser?: AnalyserNode
  chunks: Blob[]
  context?: AudioContext
  elapsed: number
  frame?: Uint8Array<ArrayBuffer>
  limit: number
  recorder: MediaRecorder
  resumedAt: number
  stream: MediaStream
}

/**
 * Runs a VoiceRecorder inside its host. Nothing touches the microphone until the person presses
 * Record. The recording is decoded, trimmed and encoded as WAV in the page, attached to a native
 * file input for form submission and announced with `ui:voice-recorder-change`. Without
 * `getUserMedia`, `MediaRecorder` or Web Audio, the host's `[data-voice-fallback]` stays visible.
 */
export const bindLumenVoiceRecorder = (
  root: HTMLElement,
  /** A local source for demos and tests. Its signal aborts as soon as capture stops. */
  source?: (signal: AbortSignal) => Promise<MediaStream>
): (() => void) => {
  const document = root.ownerDocument
  const view = document.defaultView
  const media = view?.navigator.mediaDevices
  const request =
    source ??
    (typeof media?.getUserMedia === 'function'
      ? () => media.getUserMedia({ audio: { autoGainControl: true, echoCancellation: true, noiseSuppression: true } })
      : undefined)
  const Recorder = view?.MediaRecorder
  const Live = view?.AudioContext
  const Offline = view?.OfflineAudioContext

  if (bound.has(root)) return () => undefined

  if (
    !view ||
    !request ||
    typeof Recorder !== 'function' ||
    (typeof Live !== 'function' && typeof Offline !== 'function')
  ) {
    root.dataset.state = 'unsupported'

    return () => {
      delete root.dataset.state
    }
  }

  bound.add(root)

  const abort = new AbortController()
  const { signal } = abort
  const fallback = root.querySelector<HTMLElement>('[data-voice-fallback]')
  const fallbackWasHidden = fallback?.hidden ?? false
  let labels = parseLumenVoiceRecorderLabels(root.dataset.labels)
  let state: LumenVoiceRecorderState = 'idle'
  let session = 0
  let destroyed = false
  let capture: Capture | undefined
  let sourceController: AbortController | undefined
  let timer: number | undefined
  let ticks = 0
  let clip: Clip | undefined
  let trim = { end: 0, start: 0 }
  let produced = { end: -1, start: -1 }
  let url: string | undefined
  const levels = Array.from({ length: meterBars }, () => 0)

  const make = <Tag extends keyof HTMLElementTagNameMap>(
    tag: Tag,
    part: string,
    parent?: HTMLElement
  ): HTMLElementTagNameMap[Tag] => {
    const element = document.createElement(tag)

    element.className = `ui-voice-recorder__${part}`

    element.dataset.slot = `voice-recorder-${part}`

    parent?.append(element)

    return element
  }

  const makeButton = (part: string, variant: string, parent: HTMLElement): HTMLButtonElement => {
    const button = make('button', part, parent)

    button.type = 'button'

    button.classList.add('ui-button', `ui-button--${variant}`, 'ui-button--sm')

    return button
  }

  const labelButton = (button: HTMLButtonElement, icon: LumenIconData, text: string): void => {
    if (button.dataset.label === text) return

    button.dataset.label = text

    const caption = document.createElement('span')

    caption.className = 'ui-voice-recorder__label'

    caption.textContent = text

    button.replaceChildren(createLumenIconElement(document, icon), caption)
  }

  // Capture: meter, timer and recording controls.
  const capturePanel = make('div', 'capture')
  const meter = make('div', 'meter', capturePanel)
  const bars = Array.from({ length: meterBars }, () => make('span', 'bar', meter))
  const clock = make('span', 'time', capturePanel)
  const captureActions = make('div', 'actions', capturePanel)
  const recordButton = makeButton('record', 'default', captureActions)
  const pauseButton = makeButton('pause', 'outline', captureActions)
  const finishButton = makeButton('finish', 'default', captureActions)
  const cancelButton = makeButton('cancel', 'ghost', captureActions)

  meter.setAttribute('aria-hidden', 'true')

  clock.setAttribute('role', 'timer')

  // Review: DotWave player, trim and delete.
  const review = make('div', 'review')
  const wave = document.createElement('div')
  const playButton = document.createElement('button')
  const track = document.createElement('div')
  const seek = document.createElement('input')
  const waveClock = document.createElement('span')
  const audio = document.createElement('audio')

  wave.className = 'ui-dot-wave ui-voice-recorder__player'

  wave.dataset.slot = 'dot-wave'

  wave.setAttribute('role', 'group')

  playButton.type = 'button'

  playButton.className = 'ui-dot-wave__play'

  playButton.dataset.slot = 'dot-wave-play'

  for (const [icon, part] of [
    [Play, 'play'],
    [Pause, 'pause']
  ] as const) {
    const holder = document.createElement('span')

    holder.className = `ui-dot-wave__${part}-icon`

    holder.setAttribute('aria-hidden', 'true')

    holder.append(createLumenIconElement(document, icon))

    playButton.append(holder)
  }

  track.className = 'ui-dot-wave__track'

  track.dataset.slot = 'dot-wave-track'

  seek.type = 'range'

  seek.className = 'ui-dot-wave__seek'

  seek.dataset.slot = 'dot-wave-seek'

  seek.min = '0'

  seek.max = '1'

  seek.step = 'any'

  seek.value = '0'

  track.append(seek)

  waveClock.className = 'ui-dot-wave__time'

  waveClock.dataset.slot = 'dot-wave-time'

  waveClock.setAttribute('aria-hidden', 'true')

  audio.className = 'ui-dot-wave__audio'

  audio.dataset.slot = 'dot-wave-audio'

  audio.controls = true

  audio.preload = 'metadata'

  wave.append(playButton, track, waveClock, audio)

  review.append(wave)

  const trimGroup = make('div', 'trim', review)
  const trimStartText = make('span', 'trim-start-label', trimGroup)
  const trimStart = make('input', 'trim-start', trimGroup)
  const trimEndText = make('span', 'trim-end-label', trimGroup)
  const trimEnd = make('input', 'trim-end', trimGroup)

  trimStartText.setAttribute('aria-hidden', 'true')
  trimEndText.setAttribute('aria-hidden', 'true')
  const trimText = make('span', 'trim-range', trimGroup)

  trimText.setAttribute('aria-hidden', 'true')

  for (const range of [trimStart, trimEnd]) {
    range.type = 'range'

    range.min = '0'

    range.step = 'any'
  }

  const reviewActions = make('div', 'actions', review)
  const retryButton = makeButton('retry', 'outline', reviewActions)
  const discardButton = makeButton('discard', 'ghost', reviewActions)
  const status = make('p', 'status')

  status.setAttribute('role', 'status')

  status.setAttribute('aria-live', 'polite')

  // Form field: reuse the host's input when it brings one.
  const existingInput = root.querySelector<HTMLInputElement>('input[type="file"][data-voice-input]')
  const input = existingInput ?? document.createElement('input')

  if (!existingInput) {
    input.type = 'file'

    input.className = 'ui-voice-recorder__input'

    input.dataset.voiceInput = ''

    input.hidden = true

    input.tabIndex = -1

    input.setAttribute('aria-hidden', 'true')
  }

  // Only the generated field inherits the recorder's accessible name.
  const nameGeneratedInput = (): void => {
    const labelledBy = root.getAttribute('aria-labelledby')?.trim()

    if (labelledBy) {
      input.setAttribute('aria-labelledby', labelledBy)
      input.removeAttribute('aria-label')

      return
    }

    input.removeAttribute('aria-labelledby')
    input.setAttribute('aria-label', root.getAttribute('aria-label')?.trim() || labels.playback)
  }

  if (!input.name) input.name = root.dataset.name?.trim() || 'voice'

  input.accept = 'audio/wav'

  if (fallback) fallback.hidden = true

  root.append(capturePanel, review, status)

  if (!existingInput) root.append(input)

  let canAttach = typeof view.DataTransfer === 'function'
  let currentFile: File | null = null

  const isDisabled = (): boolean => root.hasAttribute('data-disabled') || Boolean(root.closest('fieldset:disabled'))
  const attach = (file: File | null): void => {
    currentFile = file
    input.value = ''

    if (canAttach) {
      try {
        const transfer = new view.DataTransfer()

        if (file) transfer.items.add(file)

        input.files = transfer.files
        if (file && input.files?.[0] !== file) canAttach = false
      } catch {
        canAttach = false
      }
    }

    input.disabled = isDisabled() || !canAttach || !file
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }

  const emit = (detail: LumenVoiceRecorderChangeDetail): void => {
    root.dispatchEvent(
      new CustomEvent<LumenVoiceRecorderChangeDetail>(lumenVoiceRecorderChangeEvent, { bubbles: true, detail })
    )
  }

  const announce = (
    key: keyof LumenVoiceRecorderLabels | '',
    values: Record<string, string> = {},
    error = false
  ): void => {
    status.textContent = key ? formatLumenMessageTemplate(labels[key], values) : ''

    if (error) status.dataset.tone = 'danger'
    else delete status.dataset.tone
  }

  /** Moves focus only when it was in the recorder, or lost because the focused button was hidden. */
  const focus = (target: HTMLElement): void => {
    const active = document.activeElement

    if (!active || active === document.body || root.contains(active)) target.focus()
  }

  const now = (): number => view.performance.now()

  const elapsed = (): number => {
    if (!capture) return 0

    return capture.elapsed + (state === 'recording' ? (now() - capture.resumedAt) / 1000 : 0)
  }

  const drawMeter = (): void => {
    for (const [index, bar] of bars.entries())
      bar.style.setProperty('--ui-voice-level', levels[index]?.toFixed(2) ?? '0')
  }

  const decimalTime = (value: number): string => {
    const tenths = Math.round(value * 10)

    return `${formatLumenDotWaveTime(tenths / 10)}.${tenths % 10}`
  }

  const describeTrim = (): void => {
    const start = decimalTime(trim.start)
    const end = decimalTime(trim.end)

    trimStart.value = String(trim.start)

    trimEnd.value = String(trim.end)

    trimStart.setAttribute('aria-valuetext', start)

    trimEnd.setAttribute('aria-valuetext', end)

    trimText.textContent = formatLumenMessageTemplate(labels.trimRange, { end, start })
  }

  const render = (): void => {
    const disabled = isDisabled()
    const capturing = state === 'recording' || state === 'paused'

    root.dataset.state = state

    capturePanel.hidden = state === 'review'

    review.hidden = state !== 'review'

    recordButton.hidden = !(state === 'idle' || state === 'error')

    pauseButton.hidden = !capturing || typeof capture?.recorder.pause !== 'function'

    finishButton.hidden = !capturing

    cancelButton.hidden = !(capturing || state === 'requesting')

    for (const control of [
      recordButton,
      pauseButton,
      finishButton,
      cancelButton,
      retryButton,
      discardButton,
      playButton,
      seek,
      trimStart,
      trimEnd
    ])
      control.disabled = disabled

    if (!existingInput) {
      input.name = root.dataset.name?.trim() || 'voice'
      nameGeneratedInput()
    }

    input.disabled = disabled || !canAttach || !currentFile

    labelButton(recordButton, Mic, labels.record)
    labelButton(pauseButton, state === 'paused' ? Play : Pause, state === 'paused' ? labels.resume : labels.pause)
    labelButton(finishButton, Check, labels.finish)
    labelButton(cancelButton, X, labels.cancel)
    labelButton(retryButton, RotateCcw, labels.retry)
    labelButton(discardButton, Trash, labels.discard)

    const limit = capture?.limit ?? resolveLumenVoiceMaxSeconds(root.dataset.maxSeconds)

    clock.textContent = formatLumenMessageTemplate(labels.time, {
      elapsed: formatLumenDotWaveTime(elapsed()),
      limit: formatLumenDotWaveTime(limit)
    })

    wave.setAttribute('aria-label', labels.playback)

    wave.dataset.playLabel = labels.play

    wave.dataset.pauseLabel = labels.pause

    wave.dataset.positionLabel = labels.position

    seek.setAttribute('aria-label', labels.seek)

    trimStartText.textContent = labels.trimStart
    trimEndText.textContent = labels.trimEnd
    trimStart.setAttribute('aria-label', labels.trimStart)

    trimEnd.setAttribute('aria-label', labels.trimEnd)

    describeTrim()
  }

  const setState = (next: LumenVoiceRecorderState): void => {
    state = next

    render()
  }

  /** Stops the microphone, the meter and the recorder. Handlers of the old session ignore what follows. */
  const release = (): void => {
    if (timer !== undefined) view.clearInterval(timer)

    timer = undefined

    sourceController?.abort()
    sourceController = undefined

    if (!capture) return

    const { context, recorder, stream } = capture

    capture.chunks.length = 0

    capture = undefined

    if (recorder.state !== 'inactive') {
      try {
        recorder.stop()
      } catch {
        // The recorder may already be stopping after its track ended.
      }
    }

    for (const track of stream.getTracks()) track.stop()

    if (context) void context.close().catch(() => undefined)

    levels.fill(0)

    drawMeter()
  }

  /** Drops the clip, its object URL and the attached file. */
  const clearClip = (notify: boolean): void => {
    const hadClip = clip !== undefined || url !== undefined

    clip = undefined

    trim = { end: 0, start: 0 }

    produced = { end: -1, start: -1 }

    audio.pause()

    audio.removeAttribute('src')

    delete wave.dataset.peaks

    delete wave.dataset.duration

    if (url) view.URL.revokeObjectURL(url)

    url = undefined

    if (!notify) currentFile = null
    if (notify && hadClip) {
      attach(null)
      emit({ duration: 0, file: null, peaks: [] })
    }
  }

  const fail = (key: keyof LumenVoiceRecorderLabels): void => {
    session += 1

    release()

    setState('error')

    announce(key, {}, true)

    focus(recordButton)
  }

  /** Encodes the trimmed part as WAV and hands it to the player, the form and listeners. */
  const produce = (): void => {
    if (!clip || (produced.start === trim.start && produced.end === trim.end)) return

    produced = { ...trim }

    const samples = sliceLumenVoiceSamples(clip.samples, clip.rate, trim.start, trim.end)
    const duration = samples.length / clip.rate
    const peaks = measureLumenVoicePeaks(samples, peakCount)
    const file = new view.File([encodeLumenVoiceWav(samples, clip.rate)], `${fileBase(input.name)}.wav`, {
      lastModified: Date.now(),
      type: 'audio/wav'
    })
    const next = view.URL.createObjectURL(file)

    audio.pause()

    wave.dataset.peaks = formatLumenDotWavePeaks(peaks) ?? '0'

    wave.dataset.duration = String(duration)

    audio.src = next

    if (url) view.URL.revokeObjectURL(url)

    url = next

    attach(file)
    emit({ duration, file, peaks })
    if (state === 'review') announce('ready', { duration: decimalTime(duration) })
  }

  const decode = async (blob: Blob): Promise<Clip> => {
    const bytes = await readBytes(blob, view)

    if (typeof Offline === 'function') {
      try {
        // Decoding in a 16 kHz context lets the browser resample with its own filter.
        return toClip(await new Offline(1, 1, lumenVoiceSampleRate).decodeAudioData(bytes.slice(0)))
      } catch {
        // Some engines reject low offline rates; decode at the device rate instead.
      }
    }

    if (typeof Live !== 'function') throw new Error('No audio decoder')

    const context = new Live()

    try {
      return toClip(await context.decodeAudioData(bytes))
    } finally {
      void context.close().catch(() => undefined)
    }
  }

  const complete = async (id: number): Promise<void> => {
    if (id !== session || !capture) return

    const { chunks, limit, recorder } = capture
    const type = recorder.mimeType || chunks[0]?.type || ''
    const blob = new view.Blob(chunks, type ? { type } : {})

    release()

    if (state !== 'processing') setState('processing')

    try {
      const decoded = await decode(blob)

      if (id !== session) return

      if (decoded.samples.length === 0) {
        fail('empty')

        return
      }

      const most = Math.floor(limit * decoded.rate)

      clip =
        decoded.samples.length > most
          ? { duration: most / decoded.rate, rate: decoded.rate, samples: decoded.samples.slice(0, most) }
          : decoded

      trim = { end: clip.duration, start: 0 }

      for (const range of [trimStart, trimEnd]) range.max = String(clip.duration)

      produce()
      setState('review')
      announce('ready', { duration: decimalTime(clip.duration) })
      focus(playButton)
    } catch {
      if (id === session) fail('failed')
    }
  }

  const finish = (): void => {
    if (!capture || (state !== 'recording' && state !== 'paused')) return

    capture.elapsed = elapsed()

    const { recorder } = capture

    setState('processing')
    announce('processing')

    if (timer !== undefined) view.clearInterval(timer)

    timer = undefined

    if (recorder.state === 'inactive') {
      void complete(session)

      return
    }

    try {
      recorder.stop()
    } catch {
      void complete(session)
    }
  }

  const tick = (): void => {
    if (!capture) return
    if (!root.isConnected || isDisabled()) {
      cancel('')
      return
    }

    ticks += 1

    // Reduced motion refreshes the meter twice a second instead of ten times.
    if (
      state === 'recording' &&
      capture.analyser &&
      capture.frame &&
      (ticks % 5 === 0 || !isLumenWorkflowMotionReduced(root))
    ) {
      capture.analyser.getByteTimeDomainData(capture.frame)

      levels.shift()

      levels.push(measureLumenVoiceLevel(capture.frame, true))

      drawMeter()
    }

    const seconds = elapsed()

    clock.textContent = formatLumenMessageTemplate(labels.time, {
      elapsed: formatLumenDotWaveTime(seconds),
      limit: formatLumenDotWaveTime(capture.limit)
    })

    if (seconds >= capture.limit) {
      announce('limit')
      finish()
    }
  }

  const begin = (stream: MediaStream, id: number): void => {
    const mimeType =
      typeof Recorder.isTypeSupported === 'function'
        ? mimeTypes.find(type => Recorder.isTypeSupported(type))
        : undefined
    const recorder = mimeType ? new Recorder(stream, { mimeType }) : new Recorder(stream)
    const chunks: Blob[] = []

    recorder.addEventListener('dataavailable', event => {
      if (id === session && event.data.size > 0) chunks.push(event.data)
    })

    recorder.addEventListener('stop', () => {
      if (id === session) void complete(id)
    })

    recorder.addEventListener('error', () => {
      if (id === session) fail('failed')
    })

    // A revoked permission or an unplugged microphone keeps what was recorded so far.
    for (const track of stream.getAudioTracks())
      track.addEventListener('ended', () => {
        if (id === session) finish()
      })

    capture = {
      chunks,
      elapsed: 0,
      limit: resolveLumenVoiceMaxSeconds(root.dataset.maxSeconds),
      recorder,
      resumedAt: 0,
      stream
    }

    if (typeof Live === 'function') {
      try {
        const context = new Live()

        capture.context = context

        const analyser = context.createAnalyser()

        analyser.fftSize = 1024

        context.createMediaStreamSource(stream).connect(analyser)

        capture.analyser = analyser
        capture.frame = new Uint8Array(analyser.fftSize)
      } catch {
        // The meter stays flat; recording still works.
      }
    }

    recorder.start(1000)

    capture.resumedAt = now()

    ticks = 0

    timer = view.setInterval(tick, tickMs)

    setState('recording')
    announce('recording')
    focus(finishButton)
  }

  const start = async (): Promise<void> => {
    if (destroyed || isDisabled() || !(state === 'idle' || state === 'error' || state === 'review')) return

    clearClip(true)

    session += 1

    const id = session

    setState('requesting')
    announce('requesting')
    focus(cancelButton)

    let stream: MediaStream

    try {
      sourceController = new AbortController()
      stream = await request(sourceController.signal)
    } catch (error) {
      if (id === session) fail(errorLabel(error))

      return
    }

    // Permission can arrive after a cancel, a disable or a destroy; release it at once.
    if (id !== session || destroyed || isDisabled() || !root.isConnected) {
      for (const track of stream.getTracks()) track.stop()

      if (id === session) cancel('')

      return
    }

    try {
      begin(stream, id)
    } catch {
      for (const track of stream.getTracks()) track.stop()

      fail('failed')
    }
  }

  const cancel = (key: keyof LumenVoiceRecorderLabels | '' = 'cancelled'): void => {
    if (!(state === 'requesting' || state === 'recording' || state === 'paused' || state === 'processing')) return

    session += 1

    release()

    setState('idle')

    announce(key)

    focus(recordButton)
  }

  const discard = (key: keyof LumenVoiceRecorderLabels | '' = 'deleted'): void => {
    cancel('')

    if (state !== 'review' && !clip) return

    clearClip(true)

    setState('idle')

    announce(key)

    focus(recordButton)
  }

  for (const button of [recordButton, retryButton])
    button.addEventListener(
      'click',
      () => {
        void start()
      },
      { signal }
    )

  pauseButton.addEventListener(
    'click',
    () => {
      if (!capture) return

      try {
        if (state === 'recording') {
          capture.recorder.pause()

          for (const track of capture.stream.getAudioTracks()) track.enabled = false

          capture.elapsed = elapsed()

          setState('paused')
          announce('paused')
        } else if (state === 'paused') {
          for (const track of capture.stream.getAudioTracks()) track.enabled = true

          capture.recorder.resume()

          capture.resumedAt = now()

          setState('recording')
          announce('recording')
        }
      } catch {
        fail('failed')
      }
    },
    { signal }
  )

  finishButton.addEventListener('click', finish, { signal })

  cancelButton.addEventListener(
    'click',
    () => {
      cancel()
    },
    { signal }
  )

  discardButton.addEventListener(
    'click',
    () => {
      discard()
    },
    { signal }
  )

  for (const [range, moved] of [
    [trimStart, 'start'],
    [trimEnd, 'end']
  ] as const) {
    range.addEventListener(
      'input',
      () => {
        if (!clip) return

        const value = range.valueAsNumber

        trim = normalizeLumenVoiceTrim(
          moved === 'start' ? value : trim.start,
          moved === 'end' ? value : trim.end,
          clip.duration,
          moved
        )

        describeTrim()
      },
      { signal }
    )

    // Encode once per committed change, not on every drag step.
    range.addEventListener('change', produce, { signal })
  }

  const form = input.form ?? root.closest('form')

  form?.addEventListener(
    'submit',
    event => {
      if (
        !isDisabled() &&
        (state === 'recording' || state === 'paused' || state === 'processing' || state === 'requesting')
      ) {
        event.preventDefault()
        event.stopImmediatePropagation()

        if (state === 'processing') announce('processing')
        else if (state === 'requesting') focus(cancelButton)
        else focus(finishButton)
      }
    },
    { capture: true, signal }
  )

  // Some webviews do not let script set input.files. Avoid an empty file part there.
  form?.addEventListener(
    'formdata',
    event => {
      if (!canAttach && currentFile && !isDisabled()) event.formData.append(input.name, currentFile)
    },
    { signal }
  )

  view.addEventListener(
    'pagehide',
    () => {
      cancel('')
      audio.pause()
    },
    { signal }
  )

  form?.addEventListener(
    'reset',
    event => {
      const resetting = session
      // A user click runs microtasks between listeners, so wait for the dispatch to end before reading defaultPrevented.
      globalThis.setTimeout(() => {
        if (!event.defaultPrevented && !destroyed && resetting === session) discard('')
      }, 0)
    },
    { signal }
  )

  const observer = new MutationObserver(() => {
    labels = parseLumenVoiceRecorderLabels(root.dataset.labels)

    // A disabled recorder never keeps the microphone open.
    if (isDisabled()) {
      cancel('')
      audio.pause()
    }

    render()
  })

  observer.observe(root, {
    attributeFilter: [
      'aria-label',
      'aria-labelledby',
      'data-disabled',
      'data-labels',
      'data-max-seconds',
      'data-name',
      'disabled'
    ],
    attributes: true
  })

  for (
    let fieldset = root.parentElement?.closest('fieldset') ?? null;
    fieldset;
    fieldset = fieldset.parentElement?.closest('fieldset') ?? null
  )
    observer.observe(fieldset, { attributeFilter: ['disabled'] })

  render()

  drawMeter()

  const stopWave = bindLumenDotWave(wave)

  return () => {
    if (destroyed) return

    destroyed = true

    session += 1

    release()

    clearClip(false)

    abort.abort()

    observer.disconnect()

    stopWave()

    capturePanel.remove()

    review.remove()

    status.remove()

    if (existingInput) input.value = ''
    else input.remove()

    if (fallback) fallback.hidden = fallbackWasHidden

    delete root.dataset.state

    bound.delete(root)
  }
}
