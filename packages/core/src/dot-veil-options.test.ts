import { describe, expect, test as it } from 'vitest'

import { resolveLumenDotVeilLabels } from './dot-veil-options.js'

describe('dot veil labels', () => {
  it('names what the veil covers', () => {
    expect(resolveLumenDotVeilLabels('the ending')).toEqual({ hide: 'Hide the ending', show: 'Show the ending' })
  })

  it('takes other copy and falls back where it is blank', () => {
    expect(resolveLumenDotVeilLabels('Wi-Fi', { hide: ' ', show: 'Reveal {label} now' })).toEqual({
      hide: 'Hide Wi-Fi',
      show: 'Reveal Wi-Fi now'
    })
    expect(resolveLumenDotVeilLabels('Wi-Fi', null)).toEqual({ hide: 'Hide Wi-Fi', show: 'Show Wi-Fi' })
  })

  it('inserts the label as text and stays short without one', () => {
    expect(resolveLumenDotVeilLabels('{label}').show).toBe('Show {label}')
    expect(resolveLumenDotVeilLabels('').show).toBe('Show')
  })
})
