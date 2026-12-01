import { readFile } from 'node:fs/promises'

import { expect, test } from 'vitest'

import { appendLumenAstroStyle } from './internal/style.js'

test('keeps string and object styles alongside component custom properties', () => {
  expect(appendLumenAstroStyle(undefined, { '--ui-split-stagger': '40ms' })).toBe('--ui-split-stagger:40ms')
  expect(appendLumenAstroStyle(null, { '--ui-split-stagger': '40ms' })).toBe('--ui-split-stagger:40ms')
  expect(appendLumenAstroStyle('color: red', { '--ui-split-stagger': '40ms' })).toBe(
    'color: red;--ui-split-stagger:40ms'
  )
  expect(appendLumenAstroStyle({ color: 'red', 'margin-top': 4 }, { '--ui-marquee-duration': '30s' })).toEqual({
    color: 'red',
    'margin-top': 4,
    '--ui-marquee-duration': '30s'
  })
})

test('SplitText and Marquee pass object styles through instead of dropping them', async () => {
  for (const component of ['SplitText', 'Marquee', 'Parallax']) {
    const source = await readFile(new URL(`./components/${component}.astro`, import.meta.url), 'utf8')

    expect(source).toContain('appendLumenAstroStyle(style, ')
    expect(source).not.toContain("typeof style === 'string' ? style")
  }
})
