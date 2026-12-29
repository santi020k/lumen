import { describe, expect, it } from 'vitest'

import {
  lumenFieldVariants,
  lumenLabelPlacements,
  lumenSelectionCardVariants,
  normalizeLumenFieldVariant,
  normalizeLumenLabelPlacement,
  normalizeLumenSelectionCardVariant,
  resolveLumenFieldSpan,
  resolveLumenFormAppearance
} from './form-appearance.js'

describe('form appearance', () => {
  it('validates coordinated presets and density independently of field overrides', () => {
    expect(
      resolveLumenFormAppearance({ preset: 'rounded', density: 'compact', fieldVariant: 'outline' })
    ).toMatchObject({
      'data-ui-form-preset': 'rounded',
      'data-ui-density': 'compact',
      'data-ui-field-variant': 'outline'
    })
    expect(resolveLumenFormAppearance({ preset: 'unknown', density: 'large' })).toEqual(resolveLumenFormAppearance({}))
  })

  it('accepts every published look and label position', () => {
    expect(lumenFieldVariants.map(normalizeLumenFieldVariant)).toEqual([
      'outline',
      'filled',
      'underline',
      'quiet',
      'soft',
      'inset'
    ])
    expect(lumenLabelPlacements.map(normalizeLumenLabelPlacement)).toEqual(['top', 'inside', 'start'])
  })

  it('writes the soft and inset looks and keeps an explicit outline', () => {
    for (const fieldVariant of ['soft', 'inset', 'outline'] as const) {
      expect(resolveLumenFormAppearance({ fieldVariant })['data-ui-field-variant']).toBe(fieldVariant)
    }

    expect(normalizeLumenFieldVariant('Soft')).toBeUndefined()
    expect(normalizeLumenFieldVariant('recessed')).toBeUndefined()
  })

  it('leaves unknown values out so the container inherits its look', () => {
    expect(resolveLumenFormAppearance({})).toEqual({
      'data-ui-field-variant': undefined,
      'data-ui-label-placement': undefined
    })

    expect(resolveLumenFormAppearance({ fieldVariant: 'Filled', labelPlacement: 'left' })).toEqual({
      'data-ui-field-variant': undefined,
      'data-ui-label-placement': undefined
    })

    expect(resolveLumenFormAppearance({ fieldVariant: 'filled', labelPlacement: 'inside' })).toEqual({
      'data-ui-field-variant': 'filled',
      'data-ui-label-placement': 'inside'
    })
  })

  it('writes a span only when a field is narrower than its row', () => {
    expect(['full', 'half', 'third', 'quarter', undefined].map(resolveLumenFieldSpan)).toEqual([
      undefined,
      'half',
      'third',
      undefined,
      undefined
    ])
  })

  it('keeps a frame on cards with an unknown variant', () => {
    expect(lumenSelectionCardVariants.map(normalizeLumenSelectionCardVariant)).toEqual([
      'outline',
      'soft',
      'tile',
      'chip'
    ])

    expect(normalizeLumenSelectionCardVariant('pill')).toBe('outline')
  })
})
