import { describe, expect, test as it } from 'vitest'

import { findLumen6BehaviorReviews } from './v6-consumer-review.js'

describe('v6 consumer behavior reviews', () => {
  it('groups imported React components into concrete behavior reviews', () => {
    const source = 'import { Select as Choice, DataTable, Popconfirm, Stat, LineChart } from "@santi020k/lumen-react"'
    const findings = findLumen6BehaviorReviews(source, 'view.tsx')

    expect(findings.map(finding => finding.rule)).toEqual([
      'v6-select-submission-review',
      'v6-datatable-selection-review',
      'v6-popconfirm-callback-review',
      'v6-chart-tone-review'
    ])

    for (const finding of findings) {
      expect(finding).toMatchObject({ file: 'view.tsx', severity: 'advisory' })
      expect(finding.message).toContain('review signal, not proof')
      expect(finding.remediation).toContain('Example:')
      expect(finding.remediation).toContain('Verify:')
      expect(finding.remediation).toContain('docs/migrating-v5-to-v6.md#')
    }
  })

  it('recognizes selective imports and Astro and Elements chart imports', () => {
    expect(
      findLumen6BehaviorReviews('import { DataTable } from "@santi020k/lumen-react/components/data-table"', 'view.tsx')
    ).toEqual([expect.objectContaining({ rule: 'v6-datatable-selection-review' })])
    expect(
      findLumen6BehaviorReviews(
        '---\nimport Chart from "@santi020k/lumen-astro/components/LineChart"\n---\n<Chart />',
        'page.astro'
      )
    ).toEqual([expect.objectContaining({ rule: 'v6-chart-tone-review' })])
    expect(
      findLumen6BehaviorReviews('import { LumenStatElement } from "@santi020k/lumen-elements"', 'page.ts')
    ).toEqual([expect.objectContaining({ rule: 'v6-chart-tone-review' })])
  })

  it.each(['Histogram', 'Sparkline'])('reviews %s chart tones across supported web imports', component => {
    const sources = [
      { file: 'view.tsx', source: `import { ${component} as Metric } from "@santi020k/lumen-react"` },
      {
        file: 'page.astro',
        source: `---\nimport Metric from "@santi020k/lumen-astro/components/${component}"\n---\n<Metric />`
      },
      { file: 'page.ts', source: `import { Lumen${component}Element } from "@santi020k/lumen-elements"` }
    ]

    for (const { file, source } of sources) {
      const findings = findLumen6BehaviorReviews(source, file)

      expect(findings).toEqual([expect.objectContaining({ rule: 'v6-chart-tone-review', file })])
      expect(findings[0]?.message).toContain(component)
    }
  })

  it('reviews the supported Histogram selective entry and ignores type-only chart imports', () => {
    expect(
      findLumen6BehaviorReviews(
        'import { Histogram } from "@santi020k/lumen-react/components/interval-charts"',
        'view.tsx'
      )
    ).toEqual([expect.objectContaining({ rule: 'v6-chart-tone-review' })])
    expect(
      findLumen6BehaviorReviews('import type { Histogram, Sparkline } from "@santi020k/lumen-react"', 'view.tsx')
    ).toEqual([])
  })

  it.each([
    'import type { Select } from "@santi020k/lumen-react"',
    'import { type DataTable, Button } from "@santi020k/lumen-react"',
    'import { Select, DataTable, Popconfirm, LineChart } from "other-ui"',
    'import { Select } from "@santi020k/lumen-astro"',
    '// import { Select } from "@santi020k/lumen-react"',
    'const example = \'import { Select } from "@santi020k/lumen-react"\''
  ])('does not infer behavior from unrelated or type-only imports: %s', source => {
    expect(findLumen6BehaviorReviews(source, 'view.tsx')).toEqual([])
  })

  it.each([
    ['import { useThemeToggle as useScheme } from "@santi020k/lumen-react"', 'view.tsx'],
    ['import { useThemeToggle } from "@santi020k/lumen-react/hooks"', 'view.tsx'],
    ['import { LumenThemeToggleElement } from "@santi020k/lumen-elements"', 'page.ts'],
    ['window.addEventListener("theme-change", update)', 'theme.ts'],
    ['<lumen-theme-toggle></lumen-theme-toggle>', 'index.html']
  ])('reviews theme toggle storage and events: %s', (source, file) => {
    const findings = findLumen6BehaviorReviews(source, file)

    expect(findings).toEqual([expect.objectContaining({ rule: 'v6-theme-toggle-storage-review', file })])
    expect(findings[0]?.remediation).toContain("storageKey: 'theme'")
    expect(findings[0]?.remediation).toContain('docs/migrating-v5-to-v6.md#theme-toggle')
  })

  it.each([
    ['import { ThemeToggle } from "@santi020k/lumen-react"', 'view.tsx'],
    ['import type { ThemeToggleOptions } from "@santi020k/lumen-react/hooks"\n// useThemeToggle()', 'view.tsx'],
    ['import type { DataTableViewProps } from "@santi020k/lumen-react/components/data-table-view"', 'view.tsx'],
    ['// import { DataTableView } from "@santi020k/lumen-react/components/data-table-view"', 'view.tsx'],
    ['<lumen-tree-grid></lumen-tree-grid><lumen-tree-select></lumen-tree-select>', 'index.html']
  ])('does not review presentational, type-only, commented or similarly named surfaces: %s', (source, file) => {
    expect(findLumen6BehaviorReviews(source, file)).toEqual([])
  })

  it('reports the theme toggle review once per file and ignores the v6 event and Astro toggle', () => {
    expect(
      findLumen6BehaviorReviews(
        'import { useThemeToggle } from "@santi020k/lumen-react"\nwindow.addEventListener("theme-change", update)',
        'view.tsx'
      )
    ).toHaveLength(1)
    expect(findLumen6BehaviorReviews('window.addEventListener("ui:theme-change", update)', 'theme.ts')).toEqual([])
    expect(
      findLumen6BehaviorReviews(
        '---\nimport ThemeToggle from "@santi020k/lumen-astro/components/ThemeToggle"\n---\n<ThemeToggle />',
        'page.astro'
      )
    ).toEqual([])
  })

  it('reviews React and Elements trees, table views, sorting and Tour hidden', () => {
    const rules = (source: string, file = 'view.tsx') =>
      findLumen6BehaviorReviews(source, file).map(finding => finding.rule)

    expect(rules('import { Tree } from "@santi020k/lumen-react"')).toEqual(['v6-tree-expanded-review'])
    expect(rules('import { LumenTreeElement } from "@santi020k/lumen-elements"', 'page.ts')).toEqual([
      'v6-tree-expanded-review'
    ])
    expect(rules('<lumen-tree aria-label="Files"></lumen-tree>', 'index.html')).toEqual(['v6-tree-expanded-review'])
    expect(rules('<lumen-tree>\n</lumen-tree>', 'page.astro')).toEqual(['v6-tree-expanded-review'])
    expect(
      rules('---\nimport Tree from "@santi020k/lumen-astro/components/Tree"\n---\n<Tree />', 'page.astro')
    ).toEqual([])
    expect(rules('import { DataTableView } from "@santi020k/lumen-react"')).toEqual(['v6-data-table-view-review'])
    expect(rules('import { DataTableView } from "@santi020k/lumen-react/components/data-table-view"')).toEqual([
      'v6-data-table-view-review'
    ])
    expect(rules('import { DataTable } from "@santi020k/lumen-react"\n<DataTable onSortChange={setSort} />')).toEqual([
      'v6-datatable-selection-review',
      'v6-table-sort-review'
    ])
    expect(rules('import { Tour } from "@santi020k/lumen-react"\n<Tour hidden={false} steps={steps} />')).toEqual([
      'v6-tour-hidden-review'
    ])
    expect(rules('import { Tour } from "@santi020k/lumen-react"\n<Tour defaultOpen steps={steps} />')).toEqual([])
  })

  it('reviews multi-sort handlers and any Tour hidden prop', () => {
    const rules = (source: string) => findLumen6BehaviorReviews(source, 'view.tsx').map(finding => finding.rule)

    expect(
      rules('import { DataTable } from "@santi020k/lumen-react"\n<DataTable onSortingChange={setSorting} />')
    ).toContain('v6-table-sort-review')
    expect(rules('import { Tour } from "@santi020k/lumen-react"\n<Tour steps={steps}\n  hidden={!open} />')).toEqual([
      'v6-tour-hidden-review'
    ])
    expect(
      rules(
        'import { Tour } from "@santi020k/lumen-react"\n<div hidden={collapsed} />\n<Tour defaultOpen steps={steps} />'
      )
    ).toEqual([])
    expect(rules('import { Tour } from "@santi020k/lumen-react"\n<Tour data-hidden="x" steps={steps} />')).toEqual([])
    expect(rules('import { Tour } from "@santi020k/lumen-react"\n<TourStep hidden={false} />')).toEqual([])
  })

  it('reads Tour tags with the markup parser instead of nearby text', () => {
    const tour = 'import { Tour } from "@santi020k/lumen-react"\n'
    const rules = (markup: string) =>
      findLumen6BehaviorReviews(`${tour}${markup}`, 'view.tsx').map(finding => finding.rule)

    expect(rules('<Tour steps={[{ target: "#a", content: <p>Hi</p> }]} hidden={!open} />')).toEqual([
      'v6-tour-hidden-review'
    ])
    expect(rules('<Tour steps={useMemo<TourStep[]>(() => steps, [steps])} hidden={count < limit} />')).toEqual([
      'v6-tour-hidden-review'
    ])
    expect(rules('<Tour<Step> steps={steps} hidden />')).toEqual(['v6-tour-hidden-review'])
    expect(rules('<Tour defaultOpen steps={steps} />\n}\nexport function useX() { let hidden = false }')).toEqual([])
    expect(rules('<Tour label="Set hidden=true later" steps={steps}>Toggle hidden = state</Tour>')).toEqual([])
    expect(rules('<Tour onOpenChange={({ hidden = false }) => setOpen(!hidden)} steps={steps} />')).toEqual([])
    expect(rules('<Tour.Step hidden={false} />')).toEqual([])
    expect(rules('// <Tour docs {\nfunction App() { return <Tour hidden={x} /> }\nconst y = <div>z</div>')).toEqual([
      'v6-tour-hidden-review'
    ])
  })

  it('follows a locally renamed Tour import', () => {
    const source = 'import { Tour as Walkthrough } from "@santi020k/lumen-react"\n<Walkthrough hidden={false} />'

    expect(findLumen6BehaviorReviews(source, 'view.tsx').map(finding => finding.rule)).toEqual([
      'v6-tour-hidden-review'
    ])
  })

  it.each([
    ['repeated unterminated tags', `/* ${'<Tour '.repeat(50_000)} */`],
    ['incomplete tags with hidden text', `/* ${'<Tour hidden={'.repeat(30_000)} */`],
    ['unbalanced braces', `/* ${'<Tour x={'.repeat(30_000)} */`],
    ['unterminated template literals', `/* ${'<Tour x={`'.repeat(30_000)} */`],
    ['one oversized tag', `<Tour ${' '.repeat(100_000)}steps={steps} />`]
  ])('scans adversarial Tour markup in bounded time: %s', (_name, markup) => {
    // The trailing tag proves the scan reached the end of the input.
    const source = `import { Tour } from "@santi020k/lumen-react"\n${markup}\n<Tour hidden={open} />`
    const started = performance.now()

    expect(findLumen6BehaviorReviews(source, 'view.tsx').map(finding => finding.rule)).toEqual([
      'v6-tour-hidden-review'
    ])
    expect(performance.now() - started).toBeLessThan(2000)
  })

  it.each([
    ['.ui-toggle--pressed { color: red }', 'styles.css', 'v6-removed-toggle-pressed-class'],
    ['.ui-button--disabled { opacity: 0.5 }', 'styles.css', 'v6-button-disabled-class-review'],
    ['<section data-ui-theme-builder data-ui-theme-hue="262">', 'page.astro', 'v6-removed-theme-hue-attribute'],
    ['button.classList.contains("ui-button--disabled")', 'button.ts', 'v6-button-disabled-class-review']
  ])('reviews removed class and attribute names in source text: %s', (source, file, rule) => {
    const findings = findLumen6BehaviorReviews(source, file)

    expect(findings).toEqual([expect.objectContaining({ rule, file, severity: 'advisory' })])
    expect(findings[0]?.message).toContain('source-text match')
  })

  it('does not report theme toggle event names or current replacements in stylesheets', () => {
    expect(findLumen6BehaviorReviews('/* "theme-change" */ .ui-toggle[aria-pressed="true"] {}', 'styles.css')).toEqual(
      []
    )
    expect(findLumen6BehaviorReviews('<section data-ui-theme-brand-hue="262">', 'page.astro')).toEqual([])
  })
})
