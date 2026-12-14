// The workspace panel stylesheet is hand-written, so these checks guard its cascade and layout contract.
// The React package has no Node types, so it reads files through the TypeScript system host.
import { sys } from 'typescript'
import { expect, test } from 'vitest'

const css = sys.readFile(decodeURIComponent(new URL('../styles/workspace-panel.css', import.meta.url).pathname)) ?? ''

test('the workspace panel stylesheet is readable', () => {
  expect(css).toContain('.ui-workspace-panel')
})

test('workspace panel rules sit in the Lumen component layer so utilities can override them', () => {
  const order = css.indexOf('@layer theme, base, lumen.tokens, lumen.base, components, lumen.components')
  const layer = css.indexOf('@layer lumen.components {')

  expect(order).toBeGreaterThanOrEqual(0)
  expect(layer).toBeGreaterThan(order)
  expect(css.indexOf('.ui-workspace-panel')).toBeGreaterThan(layer)
})

test('rail panels choose their layout from their own width', () => {
  expect(css).not.toContain('@media')
  expect(css).toMatch(/\.ui-workspace-panel\[data-layout="rail"\] \{\s*container-type: inline-size;/u)
  expect(css).toContain('@container (min-width: 56rem)')
})

test('header text can shrink and break long words', () => {
  expect(css).toMatch(/\.ui-workspace-panel__header > \* \{\s*min-width: 0;/u)
  expect(css).toMatch(/\.ui-workspace-panel__description \{[^}]*overflow-wrap: anywhere;/u)
})
