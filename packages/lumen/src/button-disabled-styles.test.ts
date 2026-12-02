import { readdir, readFile } from 'node:fs/promises'

import { expect, test } from 'vitest'

const disabledClass = '.ui-button--disabled'
const stylesDirectory = new URL('../', import.meta.url)
const themesDirectory = new URL('../styles/themes/', import.meta.url)

/** The stylesheet with comments blanked out, so their text can't satisfy or break a selector check. */
const withoutComments = (css: string): string => {
  let result = ''
  let index = 0

  while (index < css.length) {
    const start = css.indexOf('/*', index)

    if (start === -1) return result + css.slice(index)

    const end = css.indexOf('*/', start + 2)

    result += css.slice(index, start)

    if (end === -1) return result

    index = end + 2
  }

  return result
}

/**
 * The innermost selector list that holds the character at `index`: the arguments of the
 * enclosing `:is()` or `:not()`, or the rule's own selector list.
 */
const enclosingList = (css: string, index: number): string => {
  let start = index
  let depth = 0

  for (; start > 0; start -= 1) {
    const character = css.charAt(start - 1)

    if (character === ')') depth += 1
    else if (character === '(' && depth === 0) break
    else if (character === '(') depth -= 1
    else if ('{};'.includes(character)) break
  }

  let end = index

  for (depth = 0; end < css.length; end += 1) {
    const character = css.charAt(end)

    if (character === '(') depth += 1
    else if (character === ')' && depth === 0) break
    else if (character === ')') depth -= 1
    else if (character === '{') break
  }

  return css.slice(start, end)
}

/** The list without its nested parentheses, so `:disabled` must sit beside the class. */
const topLevel = (list: string): string => {
  let result = ''
  let depth = 0

  for (const character of list) {
    if (character === '(') depth += 1

    if (depth === 0) result += character

    if (character === ')') depth -= 1
  }

  return result
}

const disabledLists = (css: string): string[] => {
  const source = withoutComments(css)
  const lists: string[] = []

  for (let index = source.indexOf(disabledClass); index !== -1; index = source.indexOf(disabledClass, index + 1)) {
    lists.push(enclosingList(source, index))
  }

  return lists
}

// Web adapters render native buttons without the disabled class, so a script that toggles
// `disabled` restyles them. Every selector list keyed on the class must also match `:disabled`.
test('every disabled Button rule also matches the native disabled state', async () => {
  const themes = (await readdir(themesDirectory)).filter(name => name.endsWith('.css'))
  const stylesheets = [new URL('styles.css', stylesDirectory), ...themes.map(name => new URL(name, themesDirectory))]
  let checked = 0

  for (const stylesheet of stylesheets) {
    for (const list of disabledLists(await readFile(stylesheet, 'utf8'))) {
      checked += 1

      expect(topLevel(list), `${stylesheet.pathname}: ${list.trim()}`).toContain(':disabled')
    }
  }

  expect(checked).toBeGreaterThan(0)
})

test('the contract check rejects a disabled class without a native disabled sibling', () => {
  expect(disabledLists('.a:not(:disabled), .ui-button--disabled { color: red; }').map(topLevel)).toEqual([
    '.a:not, .ui-button--disabled '
  ])
  expect(disabledLists('/* :disabled */ .ui-button--disabled { color: red; }').map(topLevel)).toEqual([
    ' .ui-button--disabled '
  ])
  expect(disabledLists(':is(.ui-button:disabled, .ui-button--disabled):hover { color: red; }')).toEqual([
    '.ui-button:disabled, .ui-button--disabled'
  ])
})
