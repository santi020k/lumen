// @vitest-environment jsdom
import { describe, expect, test as it } from 'vitest'

import { lumenDurations as motionDurations } from './durations.generated.js'
import { lumenDurations } from './foundations.generated.js'
import {
  lumenMotionIntensities,
  normalizeLumenMotionIntensity,
  readLumenMotionIntensity,
  resolveLumenMotionDuration,
  resolveLumenMotionIntensity
} from './motion-intensity.js'

describe('motion intensity model', () => {
  it('normalizes unknown values, including reduce, to standard', () => {
    expect(lumenMotionIntensities.map(normalizeLumenMotionIntensity)).toEqual(['calm', 'standard', 'expressive'])

    for (const value of ['reduce', 'EXPRESSIVE', '', undefined, null, 1, {}])
      expect(normalizeLumenMotionIntensity(value)).toBe('standard')
  })

  it('starts Aura and Signal expressive and Studio calm, and lets an explicit intensity win', () => {
    expect(resolveLumenMotionIntensity({ preset: 'aura' })).toBe('expressive')
    expect(resolveLumenMotionIntensity({ preset: 'signal' })).toBe('expressive')
    expect(resolveLumenMotionIntensity({ preset: 'studio' })).toBe('calm')
    expect(resolveLumenMotionIntensity({ preset: 'paper' })).toBe('standard')
    expect(resolveLumenMotionIntensity({ preset: 'toString' })).toBe('standard')
    expect(resolveLumenMotionIntensity({ intensity: 'calm', preset: 'aura' })).toBe('calm')
    expect(resolveLumenMotionIntensity()).toBe('standard')
  })

  it('shares duration tokens with the full foundation entry', () => {
    expect(motionDurations).toBe(lumenDurations)
  })

  it('scales duration tokens', () => {
    expect(resolveLumenMotionDuration('standard')).toBe(lumenDurations.standard)
    expect(resolveLumenMotionDuration('fast', 'calm')).toBe(90)
    expect(resolveLumenMotionDuration('scene', 'expressive')).toBe(1200)
  })

  it('reads the nearest intensity or preset default from the DOM', () => {
    document.body.innerHTML = `
      <div data-lumen-preset="aura">
        <p id="aura">Aura</p>
        <section data-ui-motion="calm"><p id="calm">Calm</p></section>
        <section data-lumen-preset="paper"><p id="paper">Paper</p></section>
        <section data-lumen-preset="studio" data-ui-motion="reduce"><p id="reduced">Reduced</p></section>
        <section data-lumen-preset="studio" data-ui-motion="system"><p id="system">System</p></section>
      </div>
      <p id="plain">Plain</p>`

    const read = (id: string) => {
      const element = document.getElementById(id)

      if (!element) throw new Error(`No element #${id}`)

      return readLumenMotionIntensity(element)
    }

    expect(read('aura')).toBe('expressive')
    expect(read('calm')).toBe('calm')
    expect(read('paper')).toBe('standard')
    expect(read('reduced')).toBe('expressive')
    expect(read('system')).toBe('expressive')
    expect(read('plain')).toBe('standard')
  })
})
