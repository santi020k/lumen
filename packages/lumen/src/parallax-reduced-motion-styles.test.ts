import { readFile } from 'node:fs/promises'

import { describe, expect, test } from 'vitest'

const stylesheets = {
  canonical: new URL('../styles.css', import.meta.url),
  'core bundle': new URL('../../core/styles/lumen.css', import.meta.url),
  'core part': new URL('../../core/styles/parts/parallax.css', import.meta.url),
  dioxus: new URL('../../dioxus/assets/lumen.css', import.meta.url)
}

const noPreference = '@media (prefers-reduced-motion: no-preference)'
const localReduce =
  ':is([data-ui-motion="reduce"] .ui-parallax, [data-ui-motion="reduce"].ui-parallax) > :not(:where(figcaption, .ui-parallax))'

/** The stylesheet with comments blanked out, so their text can't satisfy or break a check. */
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

const collapse = (text: string): string => text.split(/\s+/u).filter(Boolean).join(' ')

/** Selectors and at-rule preludes of the blocks that hold `index`, innermost first. */
const enclosingHeaders = (css: string, index: number): string[] => {
  const headers: string[] = []
  let depth = 0

  for (let position = index - 1; position >= 0; position -= 1) {
    const character = css.charAt(position)

    if (character === '}') depth += 1
    else if (character === '{' && depth > 0) depth -= 1
    else if (character === '{') {
      let start = position

      while (start > 0 && !'{};'.includes(css.charAt(start - 1))) start -= 1

      headers.push(collapse(css.slice(start, position)))
    }
  }

  return headers
}

const occurrences = (css: string, text: string): number[] => {
  const found: number[] = []

  for (let index = css.indexOf(text); index !== -1; index = css.indexOf(text, index + text.length)) found.push(index)

  return found
}

describe.each(Object.entries(stylesheets))('Parallax in the %s stylesheet', (_name, url) => {
  test('zooms and drifts its children only where motion is allowed', async () => {
    const css = withoutComments(await readFile(url, 'utf8'))

    for (const declaration of ['scale: var(--ui-parallax-zoom', 'animation: ui-parallax']) {
      const found = occurrences(css, declaration)

      expect(found).not.toHaveLength(0)

      for (const index of found) expect(enclosingHeaders(css, index)).toContain(noPreference)
    }
  })

  test('drops the zoom inside a local reduced-motion preference', async () => {
    const css = withoutComments(await readFile(url, 'utf8'))
    const resting = occurrences(css, 'scale: none;').filter(index => enclosingHeaders(css, index)[0] === localReduce)

    expect(resting).toHaveLength(1)
  })
})

test('the header lookup skips sibling blocks and reads nested preludes', () => {
  const css = '@media (a) { .x { color: red; } .y { scale: none; } }'

  expect(enclosingHeaders(css, css.indexOf('scale'))).toEqual(['.y', '@media (a)'])
})
