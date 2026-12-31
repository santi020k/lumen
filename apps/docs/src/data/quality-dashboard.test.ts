import { existsSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

import { describe, expect, test as it } from 'vitest'

import webRegistry from '../../../../registry/lumen.registry.json'

import { componentDocs } from './docs'
import { toContractId } from './parity-matrix'
import {
  deriveQualityDashboard,
  measureComponentCss,
  parseSurveyAdoption,
  type QualityDashboardSources,
  qualityAutomatedChecks,
  qualityCatalogNotes,
  qualityDashboard,
  qualityDashboardSources,
  qualityDimensionIds,
  qualityEvidenceStatuses,
  qualityJsBudgets,
  qualityOpenChecks
} from './quality-dashboard'

const repositoryRoot = new URL('../../../../', import.meta.url)
const readRepositoryFile = (path: string): string => readFileSync(new URL(path, repositoryRoot), 'utf8')

/** Collapses whitespace so excerpts match across Markdown line breaks. */
const normalize = (text: string): string => text.split(/\s+/u).join(' ')

const rowFor = (name: string) => {
  const row = qualityDashboard.rows.find(entry => entry.name === name)

  if (row === undefined) throw new Error(`Missing dashboard row for ${name}`)

  return row
}

/** Writes a number the way scripts/check-bundle-size.mjs does: `4_440`, `750`. */
const formatBudget = (value: number): string => {
  const digits = String(value)
  let formatted = ''

  for (let index = 0; index < digits.length; index += 1) {
    const fromEnd = digits.length - index

    formatted += digits.charAt(index)

    if (fromEnd > 1 && (fromEnd - 1) % 3 === 0) formatted += '_'
  }

  return formatted
}

const survey = (table: string, preamble = 'A read-only scan of 31 sibling Git checkouts found imports.'): string =>
  `# Survey\n\n## 7.2 follow-up\n\n${preamble}\n\n| Direct import | Repositories | Examples |\n| --- | ---: | --- |\n${table}\n`

const withSources = (overrides: Partial<QualityDashboardSources>): QualityDashboardSources => ({
  ...qualityDashboardSources,
  ...overrides
})

describe('quality dashboard rows', () => {
  it('has one row for every web catalog component', () => {
    const names = qualityDashboard.rows.map(row => row.name).sort()

    expect(names).toEqual(webRegistry.components.map(component => component.name).sort())
    expect(qualityDashboard.summary.componentCount).toBe(names.length)
  })

  it('gives every row a cell for every dimension, and only missing cells lack sources', () => {
    for (const row of qualityDashboard.rows) {
      expect(Object.keys(row.evidence).sort()).toEqual([...qualityDimensionIds].sort())

      for (const dimension of qualityDimensionIds) {
        const cell = row.evidence[dimension]

        expect(cell.dimension).toBe(dimension)
        expect(cell.summary.length).toBeGreaterThan(0)

        expect({ hasSources: cell.sources.length > 0, status: cell.status }).toEqual({
          hasSources: cell.status !== 'missing',
          status: cell.status
        })
      }
    }
  })

  it('never treats documented, planned or missing evidence as verified', () => {
    const verified = qualityEvidenceStatuses.filter(status => status.verified).map(status => status.id)

    expect(verified.sort()).toEqual(['automated', 'measured'])
  })

  it('summarizes every row once per dimension', () => {
    for (const summary of qualityDashboard.summary.dimensions) {
      const total = Object.values(summary.counts).reduce((sum, count) => sum + count, 0)

      expect(total).toBe(qualityDashboard.summary.componentCount)
      expect(summary.verified).toBe(summary.counts.automated + summary.counts.measured)
    }
  })

  it('records no screen reader or device result as passing', () => {
    for (const row of qualityDashboard.rows) {
      expect(['open', 'missing']).toContain(row.evidence.assistiveTech.status)
      expect(['open', 'missing']).toContain(row.evidence.devicePerformance.status)
    }
  })

  it('takes platform coverage from the parity matrix', () => {
    const button = rowFor('Button')

    expect(button.platforms.available).toContain('astro')
    expect(button.platforms.cells.length).toBeGreaterThan(0)

    for (const row of qualityDashboard.rows) {
      const implemented = row.platforms.cells.filter(cell => cell.status !== 'unavailable').length

      expect(row.platforms.available.length + row.platforms.prerelease.length).toBe(implemented)
    }
  })
})

describe('keyboard and accessibility evidence', () => {
  it('lists automated checks whose files still contain their titles', () => {
    for (const check of qualityAutomatedChecks) {
      expect({ exists: existsSync(new URL(check.file, repositoryRoot)), file: check.file }).toEqual({
        exists: true,
        file: check.file
      })
      expect(readRepositoryFile(check.file)).toContain(check.title)
    }
  })

  it('marks documented keyboard interactions as documented when no test covers them', () => {
    const tested = new Set(
      qualityAutomatedChecks.filter(check => check.dimensions.includes('keyboard')).flatMap(check => check.components)
    )

    for (const doc of componentDocs) {
      if (!doc.keyboardInteractions?.length) continue

      const row = rowFor(doc.name)

      expect(row.keyboardInteractionCount).toBe(doc.keyboardInteractions.length)
      expect(row.evidence.keyboard.status).toBe(tested.has(doc.name) ? 'automated' : 'documented')
    }
  })

  it('prefers an automated check over documentation', () => {
    expect(rowFor('SearchDialog').evidence.keyboard.status).toBe('automated')
    expect(rowFor('Combobox').evidence.keyboard.status).toBe('automated')
    expect(rowFor('Calendar').evidence.keyboard.status).toBe('automated')
    expect(rowFor('Calendar').evidence.rtl.status).toBe('automated')
    expect(rowFor('Button').evidence.accessibility.status).toBe('automated')
    expect(rowFor('DatePicker').evidence.translation.status).toBe('automated')
  })

  it('leaves a component without any record as missing evidence', () => {
    const missing = qualityDashboard.rows.filter(row => row.evidence.rtl.status === 'missing')

    expect(missing.length).toBeGreaterThan(0)
    expect(missing.every(row => row.evidence.rtl.summary.includes('No right-to-left test'))).toBe(true)
  })
})

describe('open checks and catalog notes', () => {
  const roadmap = normalize(readRepositoryFile('docs/feature-roadmap.md'))

  it('quotes open backlog items that still exist', () => {
    for (const check of qualityOpenChecks) expect(roadmap).toContain(normalize(check.excerpt))
  })

  it('quotes catalog notes from their sources', () => {
    for (const note of qualityCatalogNotes) {
      expect(normalize(readRepositoryFile(note.source.path))).toContain(normalize(note.excerpt))
    }
  })

  it('shows open checks as planned, not passed', () => {
    const seatMap = rowFor('SeatMap').evidence.assistiveTech

    expect(seatMap.status).toBe('open')
    expect(seatMap.sources).toEqual([{ label: 'Lumen 7.1 dots', path: 'docs/feature-roadmap.md' }])
    expect(rowFor('DotField').evidence.devicePerformance.status).toBe('open')
  })
})

describe('JS size evidence', () => {
  const script = readRepositoryFile('scripts/check-bundle-size.mjs')

  const entrySource = (entry: string): string => {
    const start = script.indexOf(`'${entry}'`)

    if (start < 0) throw new Error(`${entry} is not in scripts/check-bundle-size.mjs`)

    const next = script.indexOf('\n  {', start)
    const end = next < 0 ? script.indexOf('\n]', start) : next

    return script.slice(start, end)
  }

  it('matches the enforced limits in the bundle size check', () => {
    for (const budget of qualityJsBudgets) {
      const source = entrySource(budget.entry)

      expect(source).toContain(`gzip: ${formatBudget(budget.gzipBudget)}`)
      expect(source).toContain(`raw: ${formatBudget(budget.rawBudget)}`)
    }
  })

  it('records only measurements the bundle size check writes down, within their limits', () => {
    for (const budget of qualityJsBudgets) {
      const measured = budget.measured

      if (measured === undefined) continue

      expect(script).toContain(`${measured.raw.toLocaleString('en-US')} raw`)
      expect(script).toContain(`${measured.gzip.toLocaleString('en-US')} gzip`)
      expect(measured.gzip).toBeLessThanOrEqual(budget.gzipBudget)
      expect(measured.raw).toBeLessThanOrEqual(budget.rawBudget)
    }

    for (const revision of qualityJsBudgets.flatMap(budget => budget.measured?.revision ?? [])) {
      expect(script).toContain(revision)
    }
  })

  it('separates measured, limit-only and missing JS evidence', () => {
    expect(rowFor('Combobox').evidence.jsSize.status).toBe('measured')
    expect(rowFor('DotSurface').evidence.jsSize.status).toBe('budgeted')
    expect(rowFor('Card').evidence.jsSize.status).toBe('missing')
    expect(rowFor('Code').js.map(budget => budget.entry)).toContain(
      'React Code, DatePicker, FileUpload and PasswordField consumer'
    )
  })
})

describe('CSS size evidence', () => {
  const coreStyles = 'packages/core/styles/'

  it('measures every component that has a generated core stylesheet', () => {
    for (const row of qualityDashboard.rows) {
      const path = `${coreStyles}components/${toContractId(row.name)}.css`
      const exists = existsSync(new URL(path, repositoryRoot))

      expect({ name: row.name, status: row.evidence.cssSize.status }).toEqual({
        name: row.name,
        status: exists ? 'measured' : 'missing'
      })
    }
  })

  it('joins the parts a component stylesheet imports and gzips them at level 9', () => {
    const button = rowFor('Button').css

    if (button === undefined) throw new Error('Button has no CSS measurement')

    const imports = readRepositoryFile(`${coreStyles}components/button.css`)
      .split('\n')
      .filter(line => line.startsWith('@import "../parts/'))
      .map(line => line.slice('@import "../parts/'.length, -'.css";'.length))

    expect(button.parts).toEqual(imports)
    expect(button.parts).toContain('button')
    expect(button.gzipBytes).toBeGreaterThan(0)
    expect(button.gzipBytes).toBeLessThan(button.rawBytes)
  })

  it('drops repeated generated preludes and keeps the layer order once', () => {
    const layer = '@layer theme, base;'
    const banner = '/* Generated by scripts/generate-component-css.mjs; edit canonical CSS. */'
    const measured: string[] = []

    const css = measureComponentCss(
      'FakeWidget',
      new Map([['fake-widget', `${banner}\n${layer}\n@import "../parts/a.css";\n@import "../parts/b.css";\n`]]),
      new Map([
        ['a', `${banner}\n${layer}\n.a { color: red; }`],
        ['b', `${banner}\n${layer}\n.b { color: blue; }`]
      ]),
      text => {
        measured.push(text)

        return gzipSync(text, { level: 9 }).byteLength
      }
    )

    expect(measured).toEqual([`${layer}\n.a { color: red; }\n.b { color: blue; }`])
    expect(css).toMatchObject({ parts: ['a', 'b'], stylesheet: 'styles/components/fake-widget.css' })
  })

  it('returns no measurement without a stylesheet and throws for a missing part', () => {
    const gzipSize = (text: string) => text.length

    expect(measureComponentCss('FakeWidget', new Map(), new Map(), gzipSize)).toBeUndefined()
    expect(() =>
      measureComponentCss('FakeWidget', new Map([['fake-widget', '@import "../parts/gone.css";']]), new Map(), gzipSize)
    ).toThrow('FakeWidget imports missing part gone')
  })
})

describe('adoption evidence', () => {
  const surveyRows = parseSurveyAdoption(readRepositoryFile('docs/archive/lumen-7-consumer-survey.md'))

  it('reads the 7.2 direct-import counts from the survey', () => {
    const siteHeader = surveyRows.find(row => row.label === 'SiteHeader')

    expect(siteHeader?.repositories).toBeGreaterThan(0)
    expect(rowFor('SiteHeader').adoption).toEqual(siteHeader)
    expect(rowFor('SiteHeader').evidence.adoption.status).toBe('measured')
    expect(qualityDashboard.summary.surveyScannedRepositories).toBe(siteHeader?.scannedRepositories)
  })

  it('keeps a zero count distinct from a component the scan did not count', () => {
    const dialogForm = rowFor('DialogForm')

    expect(dialogForm.adoption?.repositories).toBe(0)
    expect(dialogForm.adoption?.combined).toBe(true)
    expect(dialogForm.evidence.adoption.status).toBe('measured')
    expect(rowFor('Card').adoption).toBeUndefined()
    expect(rowFor('Card').evidence.adoption.status).toBe('missing')
  })

  it('parses combined rows, notes and the scanned repository count', () => {
    expect(parseSurveyAdoption(survey('| Alpha or Beta | 0 | Check re-exports. |\n| Gamma | 4 | a, b |'))).toEqual([
      {
        combined: true,
        components: ['Alpha', 'Beta'],
        label: 'Alpha or Beta',
        note: 'Check re-exports.',
        repositories: 0,
        scannedRepositories: 31
      },
      { combined: false, components: ['Gamma'], label: 'Gamma', note: 'a, b', repositories: 4, scannedRepositories: 31 }
    ])
  })

  it('rejects a missing section, a missing count and impossible counts', () => {
    expect(() => parseSurveyAdoption('# Survey\n')).toThrow('7.2 follow-up')
    expect(() => parseSurveyAdoption(survey('| Gamma | 4 | a |', 'A scan found imports.'))).toThrow('scanned')
    expect(() => parseSurveyAdoption(survey('| Gamma | many | a |'))).toThrow('whole number')
    expect(() => parseSurveyAdoption(survey('| Gamma | 40 | a |'))).toThrow('more repositories')
    expect(() => parseSurveyAdoption(survey('| Gamma | 4 | a |', `scan of ${'9'.repeat(100_000)} checkouts`))).toThrow(
      'unreadable'
    )
  })

  it('reads adversarially long tables in linear time', () => {
    const longRow = `| ${'A or '.repeat(20_000)}B | 1 | ${'x'.repeat(100_000)} |`
    const started = performance.now()

    expect(parseSurveyAdoption(survey(longRow))[0]?.components.length).toBe(20_001)
    expect(performance.now() - started).toBeLessThan(2000)
  })
})

describe('deriveQualityDashboard', () => {
  it('throws when reviewed evidence names a component outside the catalog', () => {
    expect(() =>
      deriveQualityDashboard(
        withSources({
          automatedChecks: [
            { components: ['NotAComponent'], dimensions: ['rtl'], file: 'tests/x.spec.ts', scope: 'test', title: 't' }
          ]
        })
      )
    ).toThrow('NotAComponent')
    expect(() =>
      deriveQualityDashboard(
        withSources({
          jsBudgets: [{ adapter: 'core', components: ['Nope'], entry: 'x.js', gzipBudget: 1, rawBudget: 1 }]
        })
      )
    ).toThrow('Nope')
  })

  it('counts shared control labels catalog-wide and rejects malformed strings', () => {
    expect(qualityDashboard.summary.sharedLabels.locales).toEqual(['en', 'es'])
    expect(qualityDashboard.summary.sharedLabels.count).toBeGreaterThan(0)
    expect(() => deriveQualityDashboard(withSources({ sharedStrings: [] }))).toThrow('shared strings')
  })

  it('ignores survey rows for names outside the catalog', () => {
    const dashboard = deriveQualityDashboard(
      withSources({ consumerSurvey: survey('| RetiredThing | 2 | a |\n| Button | 3 | b |') })
    )

    expect(dashboard.rows.find(row => row.name === 'Button')?.adoption?.repositories).toBe(3)
    expect(dashboard.rows.filter(row => row.adoption !== undefined)).toHaveLength(1)
  })
})
