import { readFile } from 'node:fs/promises'

import { describe, expect, test } from 'vitest'

const canonical = new URL('../styles.css', import.meta.url)
const coreParts = new URL('../../core/styles/parts/', import.meta.url)

/** The declarations of the first rule whose selector is exactly `selector`, or undefined. */
const declarationsFor = (css: string, selector: string): string | undefined => {
  const marker = `${selector} {`
  const start = css.indexOf(marker)

  if (start === -1) return undefined

  const open = start + marker.length
  const close = css.indexOf('}', open)

  return close === -1 ? undefined : css.slice(open, close)
}

const listReset = ['margin: 0;', 'padding: 0;', 'list-style: none;']

describe.each([
  ['Grid', '.ui-grid:where(ol, ul)', 'grid.css'],
  ['Stack', '.ui-stack:where(ol, ul)', 'stack.css']
])('%s rendered as a list', (_name, selector, part) => {
  test('the canonical stylesheet removes bullets and the browser indent', async () => {
    const rule = declarationsFor(await readFile(canonical, 'utf8'), selector)

    for (const declaration of listReset) expect(rule).toContain(declaration)
  })

  test('the generated component part carries the same reset', async () => {
    const rule = declarationsFor(await readFile(new URL(part, coreParts), 'utf8'), selector)

    for (const declaration of listReset) expect(rule).toContain(declaration)
  })
})

test('the rule lookup matches only the exact list selector', () => {
  expect(declarationsFor('.ui-grid:where(ol, ul) { margin: 0; }', '.ui-grid:where(ol, ul)')).toBe(' margin: 0; ')
  expect(declarationsFor('.ui-grid { gap: 1rem; }', '.ui-grid:where(ol, ul)')).toBeUndefined()
})
