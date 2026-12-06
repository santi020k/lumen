import { readFile } from 'node:fs/promises'

import { describe, expect, test as it } from 'vitest'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

describe('StatusDot', () => {
  it('keeps decorative and labelled semantics distinct', async () => {
    const source = await read('./components/StatusDot.astro')

    expect(source).toContain('const resolvedLabel = resolveLumenOptionalText(label)')
    expect(source).toContain("role={resolvedLabel ? 'img' : undefined}")
    expect(source).toContain('aria-label={resolvedLabel}')
    expect(source).toContain("aria-hidden={resolvedLabel ? undefined : 'true'}")
  })

  it('is exported and imports only its own stylesheet', async () => {
    const [index, source] = await Promise.all([read('./index.ts'), read('./components/StatusDot.astro')])

    expect(index).toContain("export { default as StatusDot } from './components/StatusDot.astro'")
    expect(source).toContain("import '../styles/components/status-dot.css'")
  })

  it('a pulsing dot inside a Badge keeps the badge tone; only tone classes opt out', async () => {
    // Biome wraps long selector lists and pads their parentheses, so compare whitespace-collapsed text.
    const css = (await read('../core/styles/parts/status-dot.css'))
      .replaceAll(/\s+/gu, ' ')
      .replaceAll(/\( | \)/gu, match => match.trim())
    const toneExclusion =
      '.ui-status-dot:not(.ui-status-dot--brand, .ui-status-dot--danger, .ui-status-dot--neutral, .ui-status-dot--success, .ui-status-dot--warning)'

    for (const variant of ['default', 'success', 'warning']) {
      expect(css).toContain(`.ui-badge--${variant} > ${toneExclusion}`)
    }

    expect(css).not.toContain('[class*="ui-status-dot--"]')
  })

  it('suppresses the pulse animation for reduced motion', async () => {
    const css = await read('../core/styles/parts/status-dot.css')

    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)\s*{\s*\.ui-status-dot--pulse::after/)
  })
})
