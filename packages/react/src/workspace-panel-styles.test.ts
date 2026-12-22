// These checks guard the cascade and layout contract of the generated workspace panel rules.
// The React package has no Node types, so it reads files through the TypeScript system host and
// converts the file URL itself.
import { sys } from 'typescript'
import { expect, test } from 'vitest'

/** A file URL as a local path: `/C:/x` becomes `C:/x` on Windows, and a host becomes a UNC share. */
const filePath = (url: URL): string => {
  const path = decodeURIComponent(url.pathname)

  if (url.host) return `//${url.host}${path}`

  return /^\/[A-Za-z]:\//u.test(path) ? path.slice(1) : path
}

const readCss = (path: string): string => sys.readFile(filePath(new URL(path, import.meta.url))) ?? ''
const css = readCss('../../core/styles/parts/workspace-panel.css')

test('file URLs become local paths on every platform', () => {
  expect(filePath(new URL('file:///home/lumen/a%20b.css'))).toBe('/home/lumen/a b.css')
  expect(filePath(new URL('file:///C:/lumen/styles.css'))).toBe('C:/lumen/styles.css')
  expect(filePath(new URL('file://server/share/styles.css'))).toBe('//server/share/styles.css')
})

test('the workspace panel stylesheet is readable', () => {
  expect(css).toContain('.ui-workspace-panel')
})

test('the 6.2 stylesheet path loads the component stylesheet', () => {
  expect(readCss('../styles/workspace-panel.css')).toContain('@import "./components/workspace-panel.css";')
  expect(readCss('../styles/components/workspace-panel.css')).toContain(
    '@santi020k/lumen-core/styles/components/workspace-panel.css'
  )
})

test('workspace panel defaults and layout both precede utility overrides in the cascade', () => {
  const order = css.indexOf(
    '@layer theme, base, lumen.tokens, lumen.base, components, lumen.components, lumen.glass, utilities;'
  )

  expect(order).toBeGreaterThanOrEqual(0)
  expect(css.indexOf('@layer lumen.base.roots {')).toBeGreaterThan(order)
  expect(css.indexOf('@layer lumen.components {')).toBeGreaterThan(order)
  expect(css).toMatch(
    /@layer lumen\.base\.roots \{\s*:where\(\.ui-workspace-panel\) \{[^}]*font-family: var\(--ui-font\);/u
  )
  expect(css).toMatch(/@layer lumen\.components \{\s*\.ui-workspace-panel \{\s*display: grid;/u)
})

test('rail panels choose their layout from their own width', () => {
  expect(css).not.toContain('@media')
  expect(css).toMatch(/\.ui-workspace-panel\[data-layout="rail"\] \{\s*container-type: inline-size;/u)
  expect(css).toContain('@container (min-width: 56rem)')
})

test('rail tracks have no minimum width, so a narrow stacked panel fits its gap', () => {
  expect(css).toContain('grid-template-columns: minmax(0, 0.32fr) minmax(0, 1fr);')
})

test('header text can shrink and break long words', () => {
  expect(css).toMatch(/\.ui-workspace-panel__header > :where\(\*\) \{\s*min-width: 0;/u)
  expect(css).toMatch(/\.ui-workspace-panel__description \{[^}]*overflow-wrap: anywhere;/u)
})
