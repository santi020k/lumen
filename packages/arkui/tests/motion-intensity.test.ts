import { describe, expect, test as it } from 'vitest'

import {
  lumenMotionIntensityDuration,
  lumenMotionIntensityValues,
  normalizeLumenMotionIntensity
} from '../src/main/ets/theme/MotionIntensity'
import { LumenMotion } from '../src/main/ets/tokens/Tokens.generated'

// The same values as lumenMotionIntensityModels in lumen-core and the web stylesheet.
describe('motion intensity', () => {
  it('normalizes unknown values to standard', () => {
    expect(normalizeLumenMotionIntensity('calm')).toBe('calm')
    expect(normalizeLumenMotionIntensity('expressive')).toBe('expressive')

    for (const value of ['reduce', '', undefined, 3]) expect(normalizeLumenMotionIntensity(value)).toBe('standard')
  })

  it('resolves the host preset when the intensity is absent and honors explicit standard', () => {
    for (const preset of ['aura', 'signal']) {
      expect(normalizeLumenMotionIntensity(undefined, preset)).toBe('expressive')
      expect(lumenMotionIntensityValues(undefined, preset).moveSpring).toEqual(LumenMotion.bouncySpring)
      expect(lumenMotionIntensityDuration(160, 'standard', preset)).toBe(160)
    }
    expect(lumenMotionIntensityDuration(160, undefined, 'studio')).toBe(120)
    expect(lumenMotionIntensityDuration(160, undefined, 'paper')).toBe(160)
    expect(normalizeLumenMotionIntensity(null, 'constructor')).toBe('standard')
  })

  it('matches the web model', () => {
    expect(lumenMotionIntensityValues('calm')).toEqual({
      durationScale: 0.75,
      hoverLift: 0,
      moveSpring: LumenMotion.fastSpring,
      pressScale: 0.985,
      pressSpring: LumenMotion.fastSpring
    })
    expect(lumenMotionIntensityValues('standard')).toEqual({
      durationScale: 1,
      hoverLift: 2,
      moveSpring: LumenMotion.standardSpring,
      pressScale: 0.975,
      pressSpring: LumenMotion.fastSpring
    })
    expect(lumenMotionIntensityValues('expressive')).toEqual({
      durationScale: 1.2,
      hoverLift: 4,
      moveSpring: LumenMotion.bouncySpring,
      pressScale: 0.95,
      pressSpring: LumenMotion.bouncySpring
    })
  })

  it('scales and rounds durations', () => {
    expect(lumenMotionIntensityDuration(LumenMotion.fastDurationMillis, 'calm')).toBe(90)
    expect(lumenMotionIntensityDuration(LumenMotion.standardDurationMillis, 'expressive')).toBe(192)
    expect(lumenMotionIntensityDuration(LumenMotion.sceneDurationMillis, 'standard')).toBe(1000)
    expect(lumenMotionIntensityDuration(Number.NaN, 'calm')).toBe(0)
    expect(lumenMotionIntensityDuration(-5, 'expressive')).toBe(0)
  })
})
