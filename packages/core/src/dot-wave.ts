import { createDotLayer, type DotLayer, type DotScene, markDots } from './dot-engine.js'
import { clampDot, createDotRandom, followDot, peakDot } from './dot-model.js'
import { formatLumenDotWaveTime, lumenDotWaveLabels, parseLumenDotWavePeaks } from './dot-wave-options.js'
import { formatLumenMessageTemplate } from './message-template.js'

/** Reading a sound means downloading all of it, so longer files need `peaks` from the page. */
const largestDownload = 12_000_000
const measureRate = 22_050
/** Enough peaks for a wave across a wide page; narrower ones combine them. */
const measuredPeaks = 600

/** Loudest sample in each of `count` equal parts, scaled so the loudest part is 1. */
export const measureDotWavePeaks = (samples: ArrayLike<number>, count = measuredPeaks): number[] => {
  const size = Math.max(1, Math.floor(samples.length / count))
  const stride = Math.max(1, Math.floor(size / 400))
  const peaks: number[] = []

  for (let part = 0; part < count && part * size < samples.length; part += 1) {
    let peak = 0

    for (let index = part * size; index < Math.min(samples.length, (part + 1) * size); index += stride)
      peak = Math.max(peak, Math.abs(samples[index] ?? 0))

    peaks.push(peak)
  }

  const loudest = Math.max(0, ...peaks)

  return loudest > 0 ? peaks.map(peak => peak / loudest) : peaks
}

/** Combines peaks into columns, or repeats them when there are fewer than the columns. */
export const resampleDotWavePeaks = (peaks: readonly number[], columns: number): number[] =>
  Array.from({ length: columns }, (_, column) => {
    const from = Math.floor((column / columns) * peaks.length)
    const to = Math.max(from + 1, Math.floor(((column + 1) / columns) * peaks.length))

    return Math.max(0, ...peaks.slice(from, to))
  })

const readSound = async (address: string, signal: AbortSignal): Promise<number[]> => {
  const response = await fetch(address, { signal })
  const length = Number(response.headers.get('content-length'))

  if (!response.ok || length > largestDownload) return []

  const bytes = await response.arrayBuffer()

  if (bytes.byteLength > largestDownload) return []

  const sound = await new OfflineAudioContext(1, 1, measureRate).decodeAudioData(bytes)

  return measureDotWavePeaks(sound.getChannelData(0))
}

interface WaveColumn {
  dots: { phase: number; scale: number }[]
  heard: number
  /** Position along the sound, from 0 to 1. */
  position: number
}

/**
 * Runs a DotWave: the button and the position control drive the `<audio>` in the page, and the wave
 * shows how much was heard. The player works without a canvas, and the audio element's own controls
 * take over without a script.
 */
export const bindLumenDotWave = (root: HTMLElement): (() => void) => {
  const audio = root.querySelector('audio')
  const button = root.querySelector<HTMLButtonElement>('.ui-dot-wave__play')
  const track = root.querySelector<HTMLElement>('.ui-dot-wave__track')
  const seek = root.querySelector<HTMLInputElement>('.ui-dot-wave__seek')
  const clock = root.querySelector<HTMLElement>('.ui-dot-wave__time')

  if (!audio || !button || !track || !seek) return () => undefined

  const abort = new AbortController()
  const { signal } = abort
  const random = createDotRandom(131)
  let source = audio.src
  let supplied = root.dataset.peaks
  let peaks = parseLumenDotWavePeaks(supplied)
  let request: AbortController | undefined
  let columns: WaveColumn[] = []
  let gap = 8
  let waveTime = 0
  let layer: DotLayer | undefined

  const duration = (): number =>
    Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : Number(root.dataset.duration) || 0

  const progress = (): number => {
    const length = duration()

    return length > 0 ? clampDot(audio.currentTime / length) : 0
  }

  const describe = (tick = false): void => {
    const length = duration()
    const position = formatLumenMessageTemplate(root.dataset.positionLabel ?? lumenDotWaveLabels.position, {
      current: formatLumenDotWaveTime(audio.currentTime),
      duration: formatLumenDotWaveTime(length)
    })

    if (clock && clock.textContent !== position) clock.textContent = position

    // TalkBack reads every automatic change to a focused slider over the recording.
    // Keep the focused position stable until a seek, pause, end or focus change.
    if (tick && !audio.paused && !audio.ended && seek.matches(':focus')) return

    seek.max = String(length || 1)

    seek.value = String(audio.currentTime)

    if (seek.getAttribute('aria-valuetext') !== position) seek.setAttribute('aria-valuetext', position)
  }

  const showState = (): void => {
    const isPlaying = !audio.paused && !audio.ended

    root.dataset.playing = String(isPlaying)

    button.setAttribute(
      'aria-label',
      isPlaying
        ? (root.dataset.pauseLabel ?? lumenDotWaveLabels.pause)
        : (root.dataset.playLabel ?? lumenDotWaveLabels.play)
    )

    describe()

    layer?.wake()
  }

  /** Loads the wave once, the first time it is on screen. */
  const requestPeaks = async (): Promise<void> => {
    if (peaks.length > 0 || request) return

    // currentSrc may still name the previous recording just after a source change.
    const address = source || audio.currentSrc

    if (!address) return

    request = new AbortController()
    const download = request.signal

    try {
      const measured = await readSound(address, download)

      if (download.aborted || measured.length === 0) return

      peaks = measured

      layer?.refresh()
    } catch {
      // A sound that can't be read, as from another origin, still plays over an even wave.
    }
  }

  const scene: DotScene = {
    draw: (frame, batch) => {
      const { color, height, still, width } = frame

      markDots(root, 'live')

      void requestPeaks()

      const tone = color('ui-dot-tone')
      const loose = color('ink-muted')
      const heard = progress()
      const isPlaying = !audio.paused && !audio.ended
      const middle = height / 2
      const left = (width - columns.length * gap) / 2

      // Freeze the unplayed part on pause, including when seeking or repainting after a theme change.
      if (isPlaying) waveTime += frame.elapsed

      for (const [index, column] of columns.entries()) {
        const target = column.position < heard ? 1 : 0

        column.heard = isPlaying ? followDot(column.heard, target, frame, 10) : target

        const beat = isPlaying && !still ? peakDot((column.position - heard) * 26) : 0
        const offset = left + (index + 0.5) * gap
        const x = frame.rtl ? width - offset : offset
        const away = 1 - column.heard

        for (const [step, { phase, scale }] of column.dots.entries()) {
          const distance = (step + 0.5) * gap * 0.96 * (1 + beat * 0.28)

          for (const side of [-1, 1]) {
            batch.add(
              column.heard > 0.5 ? tone : loose,
              column.heard > 0.5 ? 1 : 0.45 + 0.4 * scale,
              x + Math.cos(waveTime * (1 + scale) + phase * side) * away * gap * 0.32,
              middle + side * (distance + Math.sin(waveTime * (1.2 + scale) + phase) * away * gap * 0.36),
              gap * (0.22 + 0.18 * column.heard + beat * 0.08)
            )
          }
        }
      }

      return isPlaying ? 'move' : 'rest'
    },
    layout: (width, height) => {
      gap = clampDot(width / 90, 6.5, 12)

      const count = Math.max(1, Math.floor(width / gap))
      const heights = peaks.length > 0 ? resampleDotWavePeaks(peaks, count) : Array.from({ length: count }, () => 0.18)
      const heard = progress()

      columns = heights.map((peak, index) => {
        const position = (index + 0.5) / count

        return {
          dots: Array.from({ length: Math.max(1, Math.round((peak * (height / 2 - 6)) / gap)) }, () => ({
            phase: random() * Math.PI * 2,
            scale: random()
          })),
          heard: position < heard ? 1 : 0,
          position
        }
      })
    }
  }

  layer = createDotLayer(track, scene)

  button.addEventListener(
    'click',
    () => {
      if (audio.paused) {
        // The browser can refuse, for example before the sound has loaded; the button then stays on play.
        audio.play().catch(showState)
      } else audio.pause()
    },
    { signal }
  )

  // Keep step="any" for precise pointer input. A browser's default arrow step can be
  // shorter than a tenth of a second on a clip, or several minutes on a long recording.
  seek.addEventListener(
    'keydown',
    event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return

      const { key } = event
      const horizontal = key === 'ArrowRight' || key === 'ArrowLeft'

      if (!horizontal && key !== 'ArrowUp' && key !== 'ArrowDown') return

      const length = duration()

      if (length <= 0) return

      event.preventDefault()

      const reversed = horizontal && getComputedStyle(seek).direction === 'rtl'
      const forward = (key === 'ArrowUp' || key === 'ArrowRight') !== reversed
      const current = audio.paused ? seek.valueAsNumber : audio.currentTime
      const next = clampDot(current + (forward ? 1 : -1), 0, length)

      if (next === current) return

      seek.valueAsNumber = next
      seek.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
      seek.dispatchEvent(new Event('change', { bubbles: true }))
    },
    { signal }
  )

  seek.addEventListener(
    'input',
    () => {
      audio.currentTime = Number(seek.value)

      showState()
    },
    { signal }
  )

  seek.addEventListener(
    'focus',
    () => {
      describe()
    },
    { signal }
  )
  seek.addEventListener(
    'blur',
    () => {
      describe()
    },
    { signal }
  )
  audio.addEventListener(
    'timeupdate',
    () => {
      describe(true)
      layer?.wake()
    },
    { signal }
  )

  for (const type of ['play', 'pause', 'ended', 'loadedmetadata', 'durationchange', 'emptied'] as const)
    audio.addEventListener(type, showState, { signal })

  const observer = new MutationObserver(() => {
    // Changing a label or tone must not download the recording again or rearrange paused dots.
    if (source !== audio.src || supplied !== root.dataset.peaks) {
      request?.abort()
      request = undefined
      source = audio.src
      supplied = root.dataset.peaks
      peaks = parseLumenDotWavePeaks(supplied)

      layer?.refresh()
    }

    showState()
  })

  observer.observe(root, {
    attributeFilter: [
      'data-duration',
      'data-pause-label',
      'data-peaks',
      'data-play-label',
      'data-position-label',
      'data-tone'
    ],
    attributes: true
  })

  observer.observe(audio, { attributeFilter: ['src'], attributes: true })

  showState()

  return () => {
    abort.abort()
    request?.abort()

    observer.disconnect()

    layer?.destroy()

    delete root.dataset.dots
  }
}
