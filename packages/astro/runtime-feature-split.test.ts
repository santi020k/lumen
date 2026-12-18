// @vitest-environment jsdom
import { describe, expect, test as it } from 'vitest'

import { runtimeFeatures } from './runtime/features.js'

const matchingFeatures = (markup: string): string[] => {
  document.body.innerHTML = markup

  const root = document.body.firstElementChild

  if (!root) throw new Error('Expected a fixture root')

  return runtimeFeatures.filter(feature => root.matches(feature.selector)).map(feature => feature.name)
}

describe('visual and AI controllers load in separate chunks', () => {
  it('drops the combined visual-interactions feature', () => {
    expect(runtimeFeatures.map(feature => feature.name)).not.toContain('visual-interactions')
  })

  it.each([
    ['<div data-ui-tab-indicator></div>', 'tab-indicator'],
    ['<div data-ui-chart-motion></div>', 'motion-groups'],
    ['<div data-ui-motion-group></div>', 'motion-groups'],
    ['<div data-ui-visual-effect="spotlight"></div>', 'spotlight'],
    ['<form data-ui-prompt-composer></form>', 'ai-surfaces'],
    ['<div data-ui-approval-card></div>', 'ai-surfaces'],
    ['<details data-ui-reasoning></details>', 'ai-surfaces'],
    ['<div data-ui-message-actions></div>', 'ai-surfaces'],
    ['<div data-ui-prompt-suggestions></div>', 'ai-surfaces']
  ])('%s loads only the %s controller', (markup, feature) => {
    expect(matchingFeatures(markup)).toEqual([feature])
  })
})
