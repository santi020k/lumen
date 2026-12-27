// @vitest-environment jsdom
import { describe, expect, it, test } from 'vitest'

import { runtimeFeatures } from './runtime/features.js'
import { matchesScope } from './runtime/scope.js'

const matchingFeatures = (markup: string): string[] => {
  document.body.innerHTML = markup

  const root = document.body.firstElementChild

  if (!root) throw new Error('Expected a fixture root')

  return runtimeFeatures.filter(feature => root.matches(feature.selector)).map(feature => feature.name)
}

test('skips controller downloads for controls entirely owned by other adapters', () => {
  document.body.innerHTML = `
    <section data-ui-owner="react">
      <div data-ui-combobox></div>
      <span data-ui-amount-field></span>
      <button data-ui-share-native>Share</button>
      <div data-ui-scroll-cue></div>
    </section>
    <div data-ui-scroll-cue data-ui-owner="dioxus"></div>
    <lumen-table data-ui-scroll-cue></lumen-table>
    <lumen-combobox data-ui-combobox></lumen-combobox>
    <lumen-amount-field data-ui-amount-field></lumen-amount-field>
    <lumen-share-links><button data-ui-share-native>Share</button></lumen-share-links>
  `
  const controls = runtimeFeatures.filter(feature =>
    ['amount-field', 'combobox', 'scroll-cue', 'share-links'].includes(feature.name)
  )
  const matches = () => controls.filter(feature => matchesScope(document, feature.selector))
  expect(matches()).toHaveLength(0)

  document.querySelector('section')?.removeAttribute('data-ui-owner')
  expect(matches()).toHaveLength(4)
})

describe('visual and AI controllers load in separate chunks', () => {
  it('drops the combined visual-interactions feature', () => {
    expect(runtimeFeatures.map(feature => feature.name)).not.toContain('visual-interactions')
  })

  it.each([
    ['<div class="ui-field"></div>', 'fields'],
    ['<div data-ui-field></div>', 'fields'],
    ['<form data-ui-form></form>', 'forms'],
    ['<button data-ui-media-thumbnail></button>', 'media-selection'],
    ['<div data-ui-media-viewport></div>', 'media-viewport'],
    ['<button data-ui-liquid data-ui-liquid-button></button>', 'liquid-button'],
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
