/** Options and copy for DotWave, shared by every adapter and by the player in the browser. */

/** More peaks than this are averaged away before they are drawn. */
export const lumenDotWavePeakLimit = 4000

/** Loudness from 0 to 1 along the sound. Values outside that range are clamped, and others count as silence. */
export const normalizeLumenDotWavePeaks = (value: unknown): number[] =>
  Array.isArray(value)
    ? value
        .slice(0, lumenDotWavePeakLimit)
        .map(peak => (typeof peak === 'number' && Number.isFinite(peak) ? Math.min(1, Math.max(0, peak)) : 0))
    : []

/** Peaks as they travel in the page, with two decimals each. */
export const formatLumenDotWavePeaks = (value: unknown): string | undefined => {
  const peaks = normalizeLumenDotWavePeaks(value)

  return peaks.length > 0 ? peaks.map(peak => String(Math.round(peak * 100) / 100)).join(' ') : undefined
}

export const parseLumenDotWavePeaks = (value: string | null | undefined): number[] =>
  normalizeLumenDotWavePeaks((value ?? '').split(' ').filter(Boolean).map(Number))

/** Minutes and seconds, with hours only when there are any: `0:07`, `12:30`, `1:02:03`. */
export const formatLumenDotWaveTime = (seconds: unknown): string => {
  const whole = typeof seconds === 'number' && Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0
  const hours = Math.floor(whole / 3600)
  const minutes = Math.floor((whole % 3600) / 60)
  const rest = String(whole % 60).padStart(2, '0')

  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`
}

/** `position` takes `{current}` and `{duration}`. */
export interface LumenDotWaveLabels {
  pause: string
  play: string
  position: string
  seek: string
}

export const lumenDotWaveLabels: Readonly<LumenDotWaveLabels> = Object.freeze({
  pause: 'Pause',
  play: 'Play',
  position: '{current} of {duration}',
  seek: 'Position'
})
