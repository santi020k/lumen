import { describe, expect, test as it } from 'vitest'

import {
  downsampleLumenVoiceSamples,
  encodeLumenVoiceWav,
  lumenVoiceDefaultSeconds,
  lumenVoiceHardLimitSeconds,
  measureLumenVoiceLevel,
  measureLumenVoicePeaks,
  mixLumenVoiceChannels,
  normalizeLumenVoiceTrim,
  resolveLumenVoiceMaxSeconds,
  sliceLumenVoiceSamples
} from './voice-audio.js'

const text = (view: DataView, offset: number, length: number): string =>
  String.fromCharCode(...Array.from({ length }, (_, index) => view.getUint8(offset + index)))

describe('resolveLumenVoiceMaxSeconds', () => {
  it('defaults to 120 seconds and never exceeds 300', () => {
    expect(resolveLumenVoiceMaxSeconds(undefined)).toBe(lumenVoiceDefaultSeconds)
    expect(resolveLumenVoiceMaxSeconds('')).toBe(120)
    expect(resolveLumenVoiceMaxSeconds('abc')).toBe(120)
    expect(resolveLumenVoiceMaxSeconds('-4')).toBe(120)
    expect(resolveLumenVoiceMaxSeconds('Infinity')).toBe(120)
    expect(resolveLumenVoiceMaxSeconds('45.9')).toBe(45)
    expect(resolveLumenVoiceMaxSeconds(0.4)).toBe(1)
    expect(resolveLumenVoiceMaxSeconds('9999')).toBe(lumenVoiceHardLimitSeconds)
  })
})

describe('mixLumenVoiceChannels', () => {
  it('averages channels and pads the shorter one with silence', () => {
    expect(
      Array.from(
        mixLumenVoiceChannels([
          [1, 0.5, 1],
          [0, 0.5]
        ])
      )
    ).toEqual([0.5, 0.5, 0.5])
    expect(mixLumenVoiceChannels([])).toHaveLength(0)
  })
})

describe('downsampleLumenVoiceSamples', () => {
  it('averages groups of source samples', () => {
    const output = downsampleLumenVoiceSamples(Float32Array.from([1, 1, 1, 0, 0, 0]), 48_000, 16_000)

    expect(Array.from(output)).toEqual([1, 0])
  })

  it('keeps length proportional for uneven ratios', () => {
    expect(downsampleLumenVoiceSamples(new Float32Array(44_100), 44_100, 16_000)).toHaveLength(16_000)
  })

  it('copies instead of upsampling', () => {
    const source = Float32Array.from([0.25, -0.25])
    const output = downsampleLumenVoiceSamples(source, 8000, 16_000)

    expect(Array.from(output)).toEqual([0.25, -0.25])
    expect(output).not.toBe(source)
  })
})

describe('normalizeLumenVoiceTrim', () => {
  it('clamps handles inside the recording', () => {
    expect(normalizeLumenVoiceTrim(-2, 40, 10)).toEqual({ end: 10, start: 0 })
    expect(normalizeLumenVoiceTrim(Number.NaN, Number.NaN, 10)).toEqual({ end: 10, start: 0 })
  })

  it('pushes the other handle to keep the shortest clip', () => {
    expect(normalizeLumenVoiceTrim(5, 5.2, 10, 'start')).toEqual({ end: 5.5, start: 5 })
    expect(normalizeLumenVoiceTrim(9.9, 10, 10, 'start')).toEqual({ end: 10, start: 9.5 })
    const pulled = normalizeLumenVoiceTrim(4, 4.1, 10, 'end')

    expect(pulled.end).toBe(4.1)
    expect(pulled.start).toBeCloseTo(3.6)
    expect(normalizeLumenVoiceTrim(0, 0.1, 10, 'end')).toEqual({ end: 0.5, start: 0 })
  })

  it('keeps a recording shorter than the shortest clip whole', () => {
    expect(normalizeLumenVoiceTrim(0.2, 0.1, 0.3, 'start')).toEqual({ end: 0.3, start: 0 })
    expect(normalizeLumenVoiceTrim(1, 2, 0)).toEqual({ end: 0, start: 0 })
  })
})

describe('sliceLumenVoiceSamples', () => {
  it('copies the exact samples between two times', () => {
    const samples = Float32Array.from({ length: 10 }, (_, index) => index / 10)
    const slice = sliceLumenVoiceSamples(samples, 10, 0.2, 0.5)

    expect(Array.from(slice)).toEqual(Array.from(samples.subarray(2, 5)))

    slice[0] = 9

    expect(samples[2]).toBeCloseTo(0.2)
  })

  it('stays inside the source for out-of-range or reversed times', () => {
    const samples = new Float32Array(10)

    expect(sliceLumenVoiceSamples(samples, 10, -5, 50)).toHaveLength(10)
    expect(sliceLumenVoiceSamples(samples, 10, 0.8, 0.2)).toHaveLength(0)
    expect(sliceLumenVoiceSamples(samples, 0, 0, 1)).toHaveLength(0)
  })
})

describe('measureLumenVoiceLevel', () => {
  it('reads silence as 0 and a loud byte frame near 1', () => {
    expect(measureLumenVoiceLevel(new Uint8Array(32).fill(128), true)).toBe(0)
    expect(
      measureLumenVoiceLevel(
        Uint8Array.from({ length: 32 }, (_, index) => (index % 2 ? 255 : 0)),
        true
      )
    ).toBe(1)
    expect(measureLumenVoiceLevel([])).toBe(0)
  })

  it('rises with loudness', () => {
    expect(measureLumenVoiceLevel([0.1, -0.1])).toBeLessThan(measureLumenVoiceLevel([0.3, -0.3]))
  })
})

describe('encodeLumenVoiceWav', () => {
  it('writes a mono 16-bit PCM header and clipped samples', () => {
    const buffer = encodeLumenVoiceWav([0, 1, -1, 2, Number.NaN], 16_000)
    const view = new DataView(buffer)

    expect(buffer.byteLength).toBe(44 + 10)
    expect(text(view, 0, 4)).toBe('RIFF')
    expect(view.getUint32(4, true)).toBe(36 + 10)
    expect(text(view, 8, 8)).toBe('WAVEfmt ')
    expect(view.getUint16(20, true)).toBe(1)
    expect(view.getUint16(22, true)).toBe(1)
    expect(view.getUint32(24, true)).toBe(16_000)
    expect(view.getUint32(28, true)).toBe(32_000)
    expect(view.getUint16(32, true)).toBe(2)
    expect(view.getUint16(34, true)).toBe(16)
    expect(text(view, 36, 4)).toBe('data')
    expect(view.getUint32(40, true)).toBe(10)
    expect([0, 1, 2, 3, 4].map(index => view.getInt16(44 + index * 2, true))).toEqual([0, 32_767, -32_768, 32_767, 0])
  })

  it('encodes an empty clip as a valid header', () => {
    expect(encodeLumenVoiceWav([]).byteLength).toBe(44)
  })

  it('encodes a trimmed slice sample for sample', () => {
    const samples = Float32Array.from({ length: 16_000 }, (_, index) => (index < 8000 ? 0 : 0.5))
    const view = new DataView(encodeLumenVoiceWav(sliceLumenVoiceSamples(samples, 16_000, 0.5, 1)))

    expect(view.getUint32(40, true)).toBe(16_000)
    expect(view.getInt16(44, true)).toBe(Math.round(0.5 * 0x7fff))
  })
})

describe('measureLumenVoicePeaks', () => {
  it('scales to the loudest part and rounds', () => {
    expect(measureLumenVoicePeaks([0.1, 0.2, -0.4, 0.05], 2)).toEqual([0.5, 1])
  })

  it('returns no more peaks than samples, and silence as zeros', () => {
    expect(measureLumenVoicePeaks([0, 0], 64)).toEqual([0, 0])
    expect(measureLumenVoicePeaks([], 64)).toEqual([])
  })

  it('handles long clips without spreading them into Math.max', () => {
    const samples = new Float32Array(16_000 * 300).fill(0.25)

    expect(measureLumenVoicePeaks(samples, 200_000)).toHaveLength(200_000)
  })
})
