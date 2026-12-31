import { expect, test } from 'vitest'

import { readCssImportStatements, readCssImports } from './css-imports.js'

test('reads quoted and unquoted CSS imports and ignores strings and comments', () => {
  const source = `
    /* @import 'removed.css'; */
    @import "./base.css";@import url(theme.css) layer(components);
    @import url( '../buttons.css' ) screen;
    .example { content: '@import "example.css";'; }
  `

  expect(readCssImports(source)).toEqual(['./base.css', 'theme.css', '../buttons.css'])
})

test('marks only unconditional imports as plain and records their exact range', () => {
  const source = `@import "./base.css";\n@import url(theme.css) layer(components);\n@import url( 'a.css' ) ;\n@import 'b.css' screen;`

  expect(
    readCssImportStatements(source).map(item => [item.specifier, item.plain, source.slice(item.start, item.end)])
  ).toEqual([
    ['./base.css', true, '@import "./base.css";'],
    ['theme.css', false, '@import url(theme.css) '],
    ['a.css', true, "@import url( 'a.css' ) ;"],
    ['b.css', false, "@import 'b.css' "]
  ])
})

test('advances past malformed imports and a long unterminated string', () => {
  const source = `${'@import url( '.repeat(50_000)}; @import "valid.css"; @import '${'@import '.repeat(50_000)}`

  expect(readCssImports(source)).toEqual(['valid.css'])
})
