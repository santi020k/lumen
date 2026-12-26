import { describe, expect, test as it } from 'vitest'

import { getLumenIcon } from './icons.js'
import {
  getLumenLivingIconDefinition,
  getLumenLivingIconNames,
  isLumenLivingIconPreset,
  lumenLivingIconDefinitions,
  lumenLivingIconMaxLayers,
  lumenLivingIconPresets,
  lumenLivingIconStates,
  parseLumenLivingIconSource,
  resolveLumenLivingIcon,
  resolveLumenLivingIconProgress
} from './living-icon.js'

describe('Living Icon presets', () => {
  it.each(lumenLivingIconPresets)('%s draws only catalog icons and its own states', preset => {
    const definition = lumenLivingIconDefinitions[preset]

    expect(definition.living).toBe(preset)
    expect(definition.states).toEqual(lumenLivingIconStates[preset])

    for (const layer of definition.layers) {
      expect(getLumenIcon(layer.name)).toBeDefined()

      for (const state of layer.states) expect(definition.states).toContain(state)
    }

    // Every state shows at least one layer, so no state renders an empty icon.
    for (const state of definition.states)
      expect(definition.layers.some(layer => layer.states.includes(state))).toBe(true)
  })

  it('pairs each requested transition with purpose-built layers', () => {
    const names = (preset: keyof typeof lumenLivingIconDefinitions, state: string) =>
      lumenLivingIconDefinitions[preset].layers.filter(layer => layer.states.includes(state)).map(layer => layer.name)

    expect(names('copy', 'idle')).toEqual(['copy'])
    expect(names('copy', 'copied')).toEqual(['check'])
    expect(names('download', 'idle')).toEqual(['download'])
    expect(names('download', 'progress')).toEqual(['arrow-down', 'circle', 'circle'])
    expect(names('download', 'complete')).toEqual(['circle-check'])
    expect(names('play', 'paused')).toEqual(['play'])
    expect(names('play', 'playing')).toEqual(['pause'])
    expect(names('bookmark', 'idle')).toEqual(['bookmark'])
    expect(names('bookmark', 'saved')).toEqual(['bookmark', 'bookmark'])
    expect(names('microphone', 'idle')).toEqual(['mic'])
    expect(names('microphone', 'listening')).toEqual(['mic-audio-lines'])
    expect(names('microphone', 'processing')).toEqual(['loader-circle'])

    expect(lumenLivingIconDefinitions.bookmark.layers[1]?.variant).toBe('filled')
    expect(lumenLivingIconDefinitions.copy.layers[1]?.enter).toBe('draw')
    expect(lumenLivingIconDefinitions.download.layers.map(layer => layer.variant)).toEqual([
      undefined,
      'inset',
      'track',
      'meter',
      undefined
    ])
    expect(lumenLivingIconDefinitions.microphone.layers.map(layer => layer.loop)).toEqual([undefined, 'pulse', 'spin'])
  })

  it('lists the distinct icons a source draws, for preloading', () => {
    expect(getLumenLivingIconNames('download')).toEqual(['download', 'arrow-down', 'circle', 'circle-check'])
    expect(getLumenLivingIconNames('bookmark')).toEqual(['bookmark'])
    expect(getLumenLivingIconNames(['sun', 'moon', 'sun'])).toEqual(['sun', 'moon'])
  })

  it('recognizes preset names only', () => {
    expect(isLumenLivingIconPreset('copy')).toBe(true)
    expect(isLumenLivingIconPreset('Copy')).toBe(false)
    expect(isLumenLivingIconPreset(['copy'])).toBe(false)
    expect(isLumenLivingIconPreset(undefined)).toBe(false)
  })
})

describe('resolveLumenLivingIcon', () => {
  it('marks the layers of the requested state and writes the root switch', () => {
    const icon = resolveLumenLivingIcon({ living: 'copy', state: 'copied' })

    expect(icon.state).toBe('copied')
    expect(icon.rootAttributes).toEqual({ 'data-ui-living': 'copy', 'data-ui-living-state': 'copied' })
    expect(icon.rootStyle).toBeUndefined()
    expect(icon.layers.map(layer => [layer.name, layer.active])).toEqual([
      ['copy', false],
      ['check', true]
    ])
    expect(icon.layers[1]?.attributes).toEqual({
      class: 'ui-icon__layer',
      'data-ui-living-enter': 'draw',
      'data-ui-living-layer': 'copied',
      'data-ui-living-name': 'check'
    })
  })

  it('falls back to the first state for a missing or unknown state', () => {
    expect(resolveLumenLivingIcon({ living: 'play' }).state).toBe('paused')
    expect(resolveLumenLivingIcon({ living: 'play', state: 'stopped' }).state).toBe('paused')
    expect(resolveLumenLivingIcon({ living: 'play', state: 1 }).state).toBe('paused')
    expect(resolveLumenLivingIcon({ living: 'play', state: ' playing ' }).state).toBe('playing')
  })

  it('writes variants and loops on their layers', () => {
    const download = resolveLumenLivingIcon({ living: 'download', state: 'progress' })
    const meter = download.layers.find(layer => layer.variant === 'meter')

    expect(meter?.attributes['data-ui-living-variant']).toBe('meter')
    expect(meter?.active).toBe(true)

    const microphone = resolveLumenLivingIcon({ living: 'microphone', state: 'processing' })

    expect(microphone.layers.find(layer => layer.active)?.attributes['data-ui-living-loop']).toBe('spin')
  })

  it('clamps progress, marks it determinate and exposes the custom property', () => {
    const icon = resolveLumenLivingIcon({ living: 'download', progress: 140, state: 'progress' })

    expect(icon.progress).toBe(100)
    expect(icon.rootAttributes['data-ui-living-progress']).toBe('determinate')
    expect(icon.rootStyle).toEqual({ '--ui-living-progress': '100' })
    expect(resolveLumenLivingIcon({ living: 'download', progress: '42.5' }).progress).toBe(42.5)
  })

  it('treats a missing or non-numeric progress as indeterminate', () => {
    for (const progress of [undefined, '', 'soon', Number.NaN, Number.POSITIVE_INFINITY]) {
      const icon = resolveLumenLivingIcon({ living: 'download', progress, state: 'progress' })

      expect(icon.progress).toBeUndefined()
      expect(icon.rootAttributes).not.toHaveProperty('data-ui-living-progress')
    }

    expect(resolveLumenLivingIconProgress(-5)).toBe(0)
    expect(resolveLumenLivingIconProgress(null)).toBeUndefined()
  })

  it('marks a paused icon on the root only when paused is true', () => {
    expect(resolveLumenLivingIcon({ living: 'microphone', paused: true }).rootAttributes).toHaveProperty(
      'data-ui-living-paused',
      ''
    )
    expect(resolveLumenLivingIcon({ living: 'microphone', paused: false }).rootAttributes).not.toHaveProperty(
      'data-ui-living-paused'
    )
  })
})

describe('icon lists', () => {
  it('shows one icon per index and takes the index or the icon name as state', () => {
    const byIndex = resolveLumenLivingIcon({ living: ['sun', 'moon'], state: 1 })
    const byName = resolveLumenLivingIcon({ living: ['sun', 'moon'], state: 'moon' })

    expect(byIndex.living).toBe('custom')
    expect(byIndex.states).toEqual(['0', '1'])
    expect(byIndex.state).toBe('1')
    expect(byName.state).toBe('1')
    expect(byIndex.layers.map(layer => layer.attributes['data-ui-living-layer'])).toEqual(['0', '1'])
    expect(resolveLumenLivingIcon({ living: ['sun', 'moon'], state: 'missing' }).state).toBe('0')
  })

  it('uses the requested transition, or scale for an unknown one', () => {
    expect(getLumenLivingIconDefinition(['sun', 'moon'], 'rotate').layers.map(layer => layer.enter)).toEqual([
      'rotate',
      'rotate'
    ])
    expect(getLumenLivingIconDefinition(['sun', 'moon'], 'wobble').layers[0]?.enter).toBe('scale')
    // Presets keep their designed transitions.
    expect(getLumenLivingIconDefinition('copy', 'fade').layers[1]?.enter).toBe('draw')
  })

  it('keeps an empty list empty and treats blank progress as indeterminate', () => {
    expect(resolveLumenLivingIcon({ living: [] }).layers).toHaveLength(0)
    expect(resolveLumenLivingIcon({ living: 'download', progress: '   ' }).progress).toBeUndefined()
  })

  it('keeps at most four layers and drops empty names', () => {
    const definition = getLumenLivingIconDefinition(['a', '', 'b', 'c', 'd', 'e'])

    expect(definition.layers.map(layer => layer.name)).toEqual(['a', 'b', 'c', 'd'])
    expect(definition.layers).toHaveLength(lumenLivingIconMaxLayers)
  })
})

describe('parseLumenLivingIconSource', () => {
  it('reads presets and space- or comma-separated icon names', () => {
    expect(parseLumenLivingIconSource('copy')).toBe('copy')
    expect(parseLumenLivingIconSource(' play ')).toBe('play')
    expect(parseLumenLivingIconSource('sun moon')).toEqual(['sun', 'moon'])
    expect(parseLumenLivingIconSource('sun, moon,,  star')).toEqual(['sun', 'moon', 'star'])
    expect(parseLumenLivingIconSource('brand:github check')).toEqual(['brand:github', 'check'])
  })

  it('returns undefined for an empty value', () => {
    expect(parseLumenLivingIconSource(null)).toBeUndefined()
    expect(parseLumenLivingIconSource('')).toBeUndefined()
    expect(parseLumenLivingIconSource(' , ')).toBeUndefined()
  })

  it('stops after four names on adversarial input', () => {
    const started = performance.now()
    const names = parseLumenLivingIconSource(`${'a, '.repeat(200_000)}b`)

    expect(names).toEqual(['a', 'a', 'a', 'a'])
    expect(performance.now() - started).toBeLessThan(250)
  })
})
