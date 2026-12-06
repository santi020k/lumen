// @vitest-environment jsdom

import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { beforeAll, beforeEach, describe, expect, test as it } from 'vitest'

const sharedStylesPath = resolve(import.meta.dirname, '../lumen/styles.css')

/** Returns the selector list of the first rule whose selectors include the given one. */
const selectorsOf = (styles: string, selector: string): string[] => {
  const listed = styles.indexOf(`${selector},`)
  const start = listed === -1 ? styles.indexOf(`${selector} {`) : listed

  expect(start).toBeGreaterThan(-1)

  const blockStart = styles.indexOf('{', start)
  const previousRuleEnd = styles.lastIndexOf('}', start)

  return styles
    .slice(previousRuleEnd + 1, blockStart)
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
}

const matchesAny = (element: Element, selectors: string[], pseudo: string) =>
  selectors.some(selector => element.matches(selector.replace(pseudo, '')))

let styles = ''

beforeAll(async () => {
  styles = await readFile(sharedStylesPath, 'utf8')
})

beforeEach(() => {
  document.body.innerHTML = ''
})

// Web Components wrap a native details element, so the host carries the ui-collapsible classes.
describe('standalone lumen-collapsible open state', () => {
  it('targets the wrapped details so the indicator rotates and morphs when it opens', () => {
    document.body.innerHTML = `
      <lumen-collapsible class="ui-collapsible ui-collapsible--icon-plus" data-ui-collapsible icon="plus">
        <details>
          <summary>Advanced options</summary>
          <p>Configure caching and retries.</p>
        </details>
      </lumen-collapsible>
    `

    const host = document.querySelector('lumen-collapsible')
    const details = document.querySelector('details')
    const summary = document.querySelector('summary')

    if (!host || !details || !summary) throw new Error('Missing collapsible markup')

    const glyph = selectorsOf(styles, '.ui-collapsible[open] > summary::after')
    const container = selectorsOf(styles, '.ui-collapsible[open] > summary::before')
    const spacing = selectorsOf(styles, '.ui-collapsible[open]')

    expect(matchesAny(summary, glyph, '::after')).toBe(false)
    expect(matchesAny(summary, container, '::before')).toBe(false)
    expect(matchesAny(host, spacing, '')).toBe(false)

    details.open = true

    expect(matchesAny(summary, glyph, '::after')).toBe(true)
    expect(matchesAny(summary, container, '::before')).toBe(true)
    expect(matchesAny(host, spacing, '')).toBe(true)
  })

  it('leaves a nested native disclosure to its own open state', () => {
    document.body.innerHTML = `
      <details class="ui-collapsible">
        <summary>Outer</summary>
        <details open>
          <summary>Inner</summary>
          <p>Nested content.</p>
        </details>
      </details>
    `

    const outer = document.querySelector('details.ui-collapsible')

    if (!outer) throw new Error('Missing collapsible markup')

    expect(matchesAny(outer, selectorsOf(styles, '.ui-collapsible[open]'), '')).toBe(false)
  })
})
