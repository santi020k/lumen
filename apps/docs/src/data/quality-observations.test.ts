import { readFileSync } from 'node:fs'

import { describe, expect, test as it } from 'vitest'

import { qualityDashboard } from './quality-dashboard'
import { qualityObservations } from './quality-observations'
import { qualityReport } from './quality-report'

const repositoryRoot = new URL('../../../../', import.meta.url)
const readRepositoryFile = (path: string): string => readFileSync(new URL(path, repositoryRoot), 'utf8')

describe('quality observations', () => {
  it.each(qualityObservations)('$component quotes its source document', observation => {
    const source = readRepositoryFile(observation.path)

    expect(observation.dimension).toBe('keyboard')
    expect(source).toContain(observation.excerpt)

    expect(source).toContain(observation.revision)

    const row = qualityDashboard.rows.find(item => item.name === observation.component)
    if (!row) throw new Error(`Unknown component ${observation.component}`)

    const report = qualityReport(row)
    const check = report.checks.find(item => item.label === 'Keyboard')
    expect(check?.summary).toContain(observation.summary)
    expect(check?.source).toContain(observation.path)
    expect(check?.observations).toContainEqual(expect.objectContaining({ revision: observation.revision }))
    expect(report.checks.filter(item => item !== check).every(item => item.observations.length === 0)).toBe(true)
  })
})
