import { readFile } from 'node:fs/promises'

import { describe, expect, test as it } from 'vitest'

const read = (path: string): Promise<string> => readFile(new URL(path, import.meta.url), 'utf8')

const components = [
  ['FormattedNumber', 'formatted-number'],
  ['Meter', 'meter'],
  ['StatGroup', 'stat-group']
] as const

describe('status display components', () => {
  it.each(components)('%s is exported and imports its own stylesheet', async (name, slug) => {
    const [index, source] = await Promise.all([read('./index.ts'), read(`./components/${name}.astro`)])

    expect(index).toContain(`export { default as ${name} } from './components/${name}.astro'`)
    expect(source).toContain(`import '../styles/components/${slug}.css'`)
  })

  it('Meter keeps the native element and adds segments through the shared resolvers', async () => {
    const source = await read('./components/Meter.astro')

    expect(source).toContain('<meter\n')
    expect(source).toContain('const resolvedSegments = resolveLumenMeterSegments(segments)')
    expect(source).toContain('segmented: resolvedSegments !== undefined')
    expect(source).toContain("resolvedSegments !== undefined && 'ui-meter--segmented'")
    expect(source).toContain(`\`--ui-meter-segments:\${resolvedSegments}\``)
    // The authored aria-valuetext in the spread props wins over the generated text.
    expect(source.indexOf('aria-valuetext={valueText}')).toBeLessThan(source.indexOf('{...props}'))
    expect(source).toContain('<slot>{valueText ?? value}</slot>')
  })

  it('FormattedNumber renders data with a machine-readable value and a span for invalid input', async () => {
    const source = await read('./components/FormattedNumber.astro')

    expect(source).toMatch(/const formatted = formatLumenNumber\(\s*value,\s*\{/u)
    expect(source).toContain("const Tag = formatted.valid ? 'data' : 'span'")
    expect(source).toContain('value={formatted.value}')
    expect(source).toContain("data-invalid={formatted.valid ? undefined : ''}")
    expect(source).toContain('<span aria-hidden="true" data-slot="formatted-number-text">{formatted.text}</span>')
    expect(source).toContain('<span class="ui-sr-only">{formatted.accessibleText}</span>')
    expect(source).toContain('{formatted.accessibleText === undefined && formatted.text}')
    expect(source).not.toContain('<script')
  })

  it('StatGroup renders a named group with an optional dividers modifier', async () => {
    const source = await read('./components/StatGroup.astro')

    expect(source).toContain('role="group"')
    expect(source).toContain("dividers && 'ui-stat-group--dividers'")
    expect(source).toContain('data-slot="stat-group"')
  })

  it('shared CSS wraps StatGroup, masks Meter segments, and keeps FormattedNumber digits tabular', async () => {
    const css = await read('../lumen/styles.css')

    expect(css).toContain(
      'grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--ui-stat-group-min-width)), 1fr));'
    )
    expect(css).toMatch(/\.ui-stat-group\.ui-stat-group--dividers > \*\s*\{[^}]*box-shadow/su)
    // The unprefixed declaration, not only -webkit-mask-size, at any nesting depth inside the rule.
    expect(css).toMatch(
      /\.ui-meter--segmented\s*\{[^}]*\n\s*mask-size: calc\(100% \/ var\(--ui-meter-segments, 1\)\) 100%;/su
    )
    expect(css).toMatch(/\.ui-meter--segmented\s*\{[^}]*mask-repeat: repeat-x/su)
    expect(css).toMatch(/\.ui-formatted-number\s*\{[^}]*tabular-nums/su)
  })
})
