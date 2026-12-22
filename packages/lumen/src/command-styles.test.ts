import { readFile } from 'node:fs/promises'

import { expect, test } from 'vitest'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

test('an invalid Command search keeps the danger treatment on its underline', async () => {
  const styles = await read('../styles.css')
  const base = styles.indexOf('.ui-command > :where(lumen-input):first-child > :is(input, .ui-input):focus-visible {')
  const invalid = styles.indexOf(
    '.ui-command > :where(lumen-input):first-child > :is(input, .ui-input):is([aria-invalid="true"], :user-invalid) {'
  )
  const invalidFocus = styles.indexOf(':is(input, .ui-input):is([aria-invalid="true"], :user-invalid):focus-visible {')

  expect(base).toBeGreaterThan(-1)
  // The invalid rules follow the header rules, so they win for the direct input and the Elements host.
  expect(invalid).toBeGreaterThan(base)
  expect(invalidFocus).toBeGreaterThan(invalid)
  expect(styles.slice(invalid, invalidFocus)).toContain('hsl(var(--danger)) 70%')
  expect(styles.slice(invalidFocus, invalidFocus + 400)).toContain('box-shadow: inset 0 -2px 0 hsl(var(--danger));')
})
