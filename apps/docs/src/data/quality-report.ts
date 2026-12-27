import { parityMatrix } from './parity-matrix'
import { type QualityDashboardRow, qualityDashboard } from './quality-dashboard'

export const qualityReport = (row: QualityDashboardRow) => {
  const supported = parityMatrix.adapters.filter(adapter => row.platforms.available.includes(adapter.id))

  return {
    name: row.name,
    platforms: supported.map(adapter => adapter.label).join(', ') || 'No stable adapter recorded',
    checks: qualityDashboard.dimensions.map(({ id, label }) => {
      const cell = row.evidence[id]

      return {
        label,
        summary: cell.summary,
        status: qualityDashboard.statuses.find(status => status.id === cell.status)?.label ?? 'No evidence',
        source: [...new Set(cell.sources.map(source => source.path))].join(', ')
      }
    })
  }
}
