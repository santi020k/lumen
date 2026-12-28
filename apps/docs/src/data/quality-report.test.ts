import { describe, expect, test as it } from 'vitest'

import { type QualityDashboardRow, qualityDashboard } from './quality-dashboard'
import { type ComponentSizes, componentSizesPath, qualityReport, signedBytes } from './quality-report'

const findRow = (predicate: (row: QualityDashboardRow) => boolean, description: string): QualityDashboardRow => {
  const row = qualityDashboard.rows.find(predicate)
  if (!row) throw new Error(`No dashboard row ${description}`)

  return row
}

const cssRow = findRow(row => row.css !== undefined, 'with a CSS measurement')
const unmeasuredJsRow = findRow(row => row.evidence.jsSize.status === 'missing', 'without JS evidence')

const sizes = (components: ComponentSizes['components']): ComponentSizes => ({
  baseline: '7.1.0',
  components,
  revision: 'abc1234'
})

const check = (row: QualityDashboardRow, label: string, input: ComponentSizes) => {
  const result = qualityReport(row, input).checks.find(item => item.label === label)
  if (!result) throw new Error(`Missing ${label} check`)

  return result
}

describe('quality report component sizes', () => {
  it('formats signed changes', () => {
    expect(signedBytes(120, 100)).toBe('+20 B')
    expect(signedBytes(80, 100)).toBe('-20 B')
    expect(signedBytes(100, 100)).toBe('no change')
  })

  it('adds the React JS measurement, change, revision and source to existing evidence', () => {
    const row = unmeasuredJsRow
    const before = check(row, 'JS size', sizes({}))
    const after = check(row, 'JS size', sizes({ [row.name]: { gzip: 1200, previousGzip: 1250, raw: 3400 } }))

    expect(after.summary).not.toContain(before.summary)
    expect(after.summary).toContain('React JS at abc1234: 1200 gzip bytes (3400 raw), -50 B vs 7.1.0 (1250 B).')
    expect(after.summary).toContain('not additive')
    expect(after.summary).toContain('React excluded, gzip level 9')
    expect(after.summary).toContain('includes lazy imports')
    expect(after.status).toBe('Measured')
    expect(after.source).toContain(componentSizesPath)
  })

  it('keeps stronger existing JS evidence and reports a missing baseline', () => {
    const row = findRow(
      item => item.evidence.jsSize.status !== 'missing' && item.evidence.jsSize.sources.length > 0,
      'with JS evidence'
    )
    const after = check(row, 'JS size', sizes({ [row.name]: { gzip: 900, raw: 2000 } }))

    expect(after.summary).toContain(row.evidence.jsSize.summary)
    expect(after.summary).toContain('no 7.1.0 measurement')
    expect(after.status).toBe('Measured')
    for (const source of row.evidence.jsSize.sources) expect(after.source).toContain(source.path)
  })

  it('compares the current CSS measurement with the baseline', () => {
    const current = cssRow.css?.gzipBytes ?? 0
    const after = check(cssRow, 'CSS size', sizes({ [cssRow.name]: { gzip: 1, previousCssGzip: current - 7, raw: 1 } }))

    expect(after.summary).toContain(cssRow.evidence.cssSize.summary)
    expect(after.summary).toContain(`Compared with 7.1.0 (${current - 7} B gzip), +7 B.`)
    expect(after.status).toBe('Measured')
    expect(after.source).toContain(componentSizesPath)
  })

  it('treats missing data as no measurement', () => {
    const js = check(unmeasuredJsRow, 'JS size', sizes({}))
    const css = check(cssRow, 'CSS size', sizes({ [cssRow.name]: { gzip: 1, raw: 1 } }))

    expect(js.status).toBe('No evidence')
    expect(js.summary).toBe(unmeasuredJsRow.evidence.jsSize.summary)
    expect(js.source).not.toContain(componentSizesPath)
    expect(css.summary).toBe(cssRow.evidence.cssSize.summary)
    expect(css.source).not.toContain(componentSizesPath)
  })

  it('ignores inherited object keys', () => {
    const row = { ...unmeasuredJsRow, name: 'toString' }
    expect(check(row, 'JS size', sizes({})).status).toBe('No evidence')
  })
})
