/** PCM helpers for VoiceRecorder: limits, trimming, resampling, levels and WAV encoding. No DOM access. */

/** Recording length when the page sets none. */
export const lumenVoiceDefaultSeconds = 120
/** No recording can be longer, whatever the page asks for. */
export const lumenVoiceHardLimitSeconds = 300
/** Speech stays clear at 16 kHz, and five minutes of 16-bit mono fit in under 10 MB. */
export const lumenVoiceSampleRate = 16_000
/** The shortest clip a trim can leave, in seconds. */
export const lumenVoiceShortestTrim = 0.5

/** A page limit in whole seconds, from 1 up to the hard limit. Anything unreadable gives the default. */
export const resolveLumenVoiceMaxSeconds = (value: unknown): number => {
  const seconds = typeof value === 'string' && value.trim() !== '' ? Number(value) : value

  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return lumenVoiceDefaultSeconds

  return Math.min(lumenVoiceHardLimitSeconds, Math.max(1, Math.floor(seconds)))
}

/** Averages any number of channels into one. Missing samples in a shorter channel count as silence. */
export const mixLumenVoiceChannels = (channels: readonly ArrayLike<number>[]): Float32Array => {
  const length = Math.max(0, ...channels.map(channel => channel.length))
  const mixed = new Float32Array(length)

  if (channels.length === 0) return mixed

  for (const channel of channels)
    for (let index = 0; index < channel.length; index += 1)
      mixed[index] = (mixed[index] ?? 0) + (channel[index] ?? 0) / channels.length

  return mixed
}

/**
 * Lowers the sample rate by averaging the source samples that fall in each output sample, which also
 * filters out most of the pitch the lower rate can't hold. A rate at or below the target is copied.
 */
export const downsampleLumenVoiceSamples = (
  samples: Float32Array,
  fromRate: number,
  toRate: number = lumenVoiceSampleRate
): Float32Array => {
  if (!(fromRate > toRate) || !(toRate > 0)) return samples.slice()

  const ratio = fromRate / toRate
  const output = new Float32Array(Math.floor(samples.length / ratio))

  for (let index = 0; index < output.length; index += 1) {
    const from = Math.floor(index * ratio)
    const to = Math.min(samples.length, Math.max(from + 1, Math.floor((index + 1) * ratio)))
    let sum = 0

    for (let source = from; source < to; source += 1) sum += samples[source] ?? 0

    output[index] = sum / (to - from)
  }

  return output
}

export interface LumenVoiceTrim {
  end: number
  start: number
}

/**
 * Keeps a trim inside the recording and at least `shortest` seconds long, or the whole recording when
 * it is shorter than that. `moved` says which handle the person dragged, so the other one gives way.
 */
export const normalizeLumenVoiceTrim = (
  start: number,
  end: number,
  duration: number,
  moved: 'end' | 'start' = 'start',
  shortest: number = lumenVoiceShortestTrim
): LumenVoiceTrim => {
  const length = Number.isFinite(duration) && duration > 0 ? duration : 0
  const gap = Math.min(shortest, length)
  const clamp = (value: number, low: number, high: number): number =>
    Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : low
  let from = clamp(start, 0, length)
  let to = clamp(Number.isFinite(end) ? end : length, 0, length)

  if (to - from < gap) {
    if (moved === 'start') {
      from = clamp(from, 0, length - gap)
      to = Math.max(to, from + gap)
    } else {
      to = clamp(to, gap, length)
      from = Math.min(from, to - gap)
    }
  }

  return { end: to, start: from }
}

/** Copies the samples between two times, in seconds. The result shares no memory with the source. */
export const sliceLumenVoiceSamples = (
  samples: Float32Array,
  sampleRate: number,
  start: number,
  end: number
): Float32Array => {
  if (!(sampleRate > 0)) return new Float32Array(0)

  const from = Math.min(samples.length, Math.max(0, Math.round(start * sampleRate)))
  const to = Math.min(samples.length, Math.max(from, Math.round(end * sampleRate)))

  return samples.slice(from, to)
}

/** Loudness of one analyser frame from 0 to 1, as root mean square, so speech reads well above room noise. */
export const measureLumenVoiceLevel = (frame: ArrayLike<number> & Iterable<number>, centered = false): number => {
  if (frame.length === 0) return 0

  let sum = 0

  for (const sample of frame) {
    // Byte frames from getByteTimeDomainData center silence at 128.
    const value = centered ? (sample - 128) / 128 : sample

    sum += value * value
  }

  return Math.min(1, Math.sqrt(sum / frame.length) * 2.5)
}

const writeText = (view: DataView, offset: number, text: string): void => {
  for (let index = 0; index < text.length; index += 1) view.setUint8(offset + index, text.charCodeAt(index))
}

/** Encodes mono samples between -1 and 1 as a 16-bit PCM WAV file. Values outside the range are clipped. */
export const encodeLumenVoiceWav = (
  samples: ArrayLike<number>,
  sampleRate: number = lumenVoiceSampleRate
): ArrayBuffer => {
  const rate = Math.max(1, Math.round(sampleRate))
  const dataSize = samples.length * 2
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)

  writeText(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeText(view, 8, 'WAVE')
  writeText(view, 12, 'fmt ')
  view.setUint32(16, 16, true)
  // PCM, one channel.
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeText(view, 36, 'data')
  view.setUint32(40, dataSize, true)

  for (let index = 0; index < samples.length; index += 1) {
    const raw = samples[index] ?? 0
    const sample = Number.isFinite(raw) ? Math.min(1, Math.max(-1, raw)) : 0

    view.setInt16(44 + index * 2, sample < 0 ? Math.round(sample * 0x8000) : Math.round(sample * 0x7fff), true)
  }

  return buffer
}

/**
 * Loudest sample in each of `count` equal parts, scaled so the loudest part is 1 and rounded to two
 * decimals, ready for DotWave's `data-peaks` and for a chat message. Silence stays at 0.
 */
export const measureLumenVoicePeaks = (samples: ArrayLike<number>, count = 64): number[] => {
  const parts = Math.min(Math.max(1, Math.floor(count)), samples.length)

  if (samples.length === 0) return []

  const peaks = Array.from({ length: parts }, (_, part) => {
    const from = Math.floor((part / parts) * samples.length)
    const to = Math.max(from + 1, Math.floor(((part + 1) / parts) * samples.length))
    let peak = 0

    for (let index = from; index < Math.min(to, samples.length); index += 1) {
      const value = Math.abs(samples[index] ?? 0)

      if (Number.isFinite(value) && value > peak) peak = value
    }

    return Math.min(1, peak)
  })
  // A loop, because spreading a long array into Math.max can overflow the stack.
  let loudest = 0

  for (const peak of peaks) if (peak > loudest) loudest = peak

  return peaks.map(peak => (loudest > 0 ? Math.round((peak / loudest) * 100) / 100 : 0))
}
