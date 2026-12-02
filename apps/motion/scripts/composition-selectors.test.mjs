import assert from 'node:assert/strict'
import test from 'node:test'

import { JSDOM } from 'jsdom'

import { compositionMatchingSelector } from './composition-selectors.mjs'

test('pseudo-element-only selectors retain their implicit universal element', () => {
  const dom = new JSDOM('<dialog class="ui-dialog"></dialog>')

  try {
    for (const selector of ['::backdrop', '*::backdrop', '::before', '::after']) {
      assert.notEqual(dom.window.document.querySelector(compositionMatchingSelector(selector)), null)
    }
  } finally {
    dom.window.close()
  }
})

test('removing pseudo-elements preserves the actual element selector', () => {
  assert.equal(compositionMatchingSelector('.ui-dialog::backdrop'), '.ui-dialog')

  assert.equal(compositionMatchingSelector('.ui-dialog[open]::backdrop'), '.ui-dialog[open]')

  assert.equal(compositionMatchingSelector('.missing::before'), '.missing')
})

test('pseudo-classes for other engines never reach the Chrome composition', () => {
  assert.equal(compositionMatchingSelector('.ui-meter:-moz-meter-sub-optimum::-moz-meter-bar'), null)

  assert.equal(compositionMatchingSelector('.ui-input:-ms-input-placeholder'), null)

  assert.equal(compositionMatchingSelector('.ui-meter::-webkit-meter-optimum-value'), '.ui-meter')

  assert.equal(compositionMatchingSelector('.ui-input:-webkit-autofill'), '.ui-input:-webkit-autofill')
})
