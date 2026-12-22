import { describe, expect, test as it } from 'vitest'

import {
  lumenSharedTransitionClass,
  lumenTransitionNameMaxLength,
  mergeLumenTransitionStyle,
  normalizeLumenTransitionName,
  resolveLumenTransitionStyle
} from './shared-transition.js'

describe('normalizeLumenTransitionName', () => {
  it('keeps identifiers and replaces other characters', () => {
    expect(normalizeLumenTransitionName('hero-image')).toBe('hero-image')
    expect(normalizeLumenTransitionName('  product/42 cover ')).toBe('product-42-cover')
    expect(normalizeLumenTransitionName('café_ñ')).toBe('café_ñ')
    expect(normalizeLumenTransitionName('a;b}c')).toBe('a-b-c')
  })

  it('prefixes names that cannot start an identifier', () => {
    expect(normalizeLumenTransitionName('42')).toBe('ui-42')
    expect(normalizeLumenTransitionName('-4')).toBe('ui--4')
    expect(normalizeLumenTransitionName('-')).toBe('ui--')
    expect(normalizeLumenTransitionName('--card')).toBe('--card')
  })

  it('rejects empty, reserved, non-string and over-long names', () => {
    for (const value of ['', '   ', 'none', 'AUTO', 'inherit', 'match-element', 'revert-layer', 7, null, {}])
      expect(normalizeLumenTransitionName(value)).toBeUndefined()

    expect(normalizeLumenTransitionName('a'.repeat(lumenTransitionNameMaxLength))).toHaveLength(
      lumenTransitionNameMaxLength
    )
    expect(normalizeLumenTransitionName('a'.repeat(lumenTransitionNameMaxLength + 1))).toBeUndefined()
  })

  it('handles adversarial lengths in linear time', () => {
    const started = performance.now()

    expect(normalizeLumenTransitionName(`${' '.repeat(200_000)}x${'/'.repeat(200_000)}`)).toBeUndefined()
    expect(normalizeLumenTransitionName('-'.repeat(1_000_000))).toBeUndefined()
    expect(performance.now() - started).toBeLessThan(1000)
  })
})

describe('transition styles', () => {
  it('resolves declarations with the shared class', () => {
    expect(resolveLumenTransitionStyle('post 7')).toEqual({
      'view-transition-class': lumenSharedTransitionClass,
      'view-transition-name': 'post-7'
    })
    expect(resolveLumenTransitionStyle('none')).toBeUndefined()
  })

  it('merges into string and object styles, keeping the consumer declarations last', () => {
    expect(mergeLumenTransitionStyle('color: red', 'hero')).toBe(
      'view-transition-name: hero; view-transition-class: ui-shared; color: red'
    )
    expect(mergeLumenTransitionStyle('', 'hero')).toBe('view-transition-name: hero; view-transition-class: ui-shared')
    expect(mergeLumenTransitionStyle({ 'view-transition-name': 'mine' }, 'hero')).toEqual({
      'view-transition-class': 'ui-shared',
      'view-transition-name': 'mine'
    })
    expect(mergeLumenTransitionStyle(undefined, 'hero')).toEqual({
      'view-transition-class': 'ui-shared',
      'view-transition-name': 'hero'
    })
  })

  it('leaves the style alone without a usable name', () => {
    const style = { color: 'red' }

    expect(mergeLumenTransitionStyle(style, undefined)).toBe(style)
    expect(mergeLumenTransitionStyle('color: red', 'none')).toBe('color: red')
    expect(mergeLumenTransitionStyle(['bad'], 'none')).toBeUndefined()
  })
})
