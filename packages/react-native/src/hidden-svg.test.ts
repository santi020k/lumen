import { describe, expect, test as it } from 'vitest'

import { resolveLumenHiddenSvgProps } from './hidden-svg.js'

describe('hidden drawings', () => {
  it('hides a web drawing with aria-hidden only, so no native-only prop reaches the DOM', () => {
    expect(resolveLumenHiddenSvgProps('web')).toEqual({ 'aria-hidden': true })
  })

  it.each(['ios', 'android'] as const)('hides a %s drawing and its descendants with native props', platform => {
    expect(resolveLumenHiddenSvgProps(platform)).toEqual({
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants'
    })
  })
})
