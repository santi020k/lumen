import { readFile } from 'node:fs/promises'

import { describe, expect, test } from 'vitest'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

describe('StatusDot', () => {
  test('keeps decorative and labelled semantics distinct', async () => {
    const source = await read('./components/StatusDot.astro')

    expect(source).toContain('role={label ? \'img\' : undefined}')
    expect(source).toContain('aria-label={label}')
    expect(source).toContain('aria-hidden={label ? undefined : \'true\'}')
  })

  test('is exported and imports only its own stylesheet', async () => {
    const [index, source] = await Promise.all([read('./index.ts'), read('./components/StatusDot.astro')])

    expect(index).toContain('export { default as StatusDot } from \'./components/StatusDot.astro\'')
    expect(source).toContain('import \'../styles/components/status-dot.css\'')
  })

  test('suppresses the pulse animation for reduced motion', async () => {
    const css = await read('../core/styles/parts/status-dot.css')

    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)\s*{\s*\.ui-status-dot--pulse::after/)
  })
})
