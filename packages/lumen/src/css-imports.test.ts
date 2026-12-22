import { expect, test } from 'vitest'

import { readCssImports } from './css-imports.js'

test('reads quoted and unquoted CSS imports and ignores strings and comments', () => {
  const source = `
    /* @import 'removed.css'; */
    @import "./base.css";@import url(theme.css) layer(components);
    @import url( '../buttons.css' ) screen;
    .example { content: '@import "example.css";'; }
  `

  expect(readCssImports(source)).toEqual(['./base.css', 'theme.css', '../buttons.css'])
})

test('advances past malformed imports and a long unterminated string', () => {
  const source = `${'@import url( '.repeat(50_000)}; @import "valid.css"; @import '${'@import '.repeat(50_000)}`

  expect(readCssImports(source)).toEqual(['valid.css'])
})
