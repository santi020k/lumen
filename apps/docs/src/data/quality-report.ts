import { parityMatrix } from './parity-matrix'
import { type QualityDashboardRow, qualityDashboard } from './quality-dashboard'
import { qualityObservations } from './quality-observations'

export const qualityReport = (row: QualityDashboardRow) => {
  const supported = parityMatrix.adapters.filter(adapter => row.platforms.available.includes(adapter.id))

  return {
    name: row.name,
    platforms: supported.map(adapter => adapter.label).join(', ') || 'No stable adapter recorded',
    checks: qualityDashboard.dimensions.map(({ id, label }) => {
      const cell = row.evidence[id]
      const observations = qualityObservations
        .filter(item => item.component === row.name && item.dimension === id)
        .map(({ environment, revision, summary, path }) => ({ environment, revision, summary, path }))

      return {
        label,
        observations,
        summary: [
          cell.summary,
          ...observations.map(item => `${item.environment} (${item.revision}). ${item.summary}`)
        ].join(' '),
        status: qualityDashboard.statuses.find(status => status.id === cell.status)?.label ?? 'No evidence',
        source: [...new Set([...cell.sources, ...observations].map(source => source.path))].join(', ')
      }
    })
  }
}
