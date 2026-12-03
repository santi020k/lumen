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
})
