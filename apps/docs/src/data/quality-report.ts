import generatedSizes from './component-sizes.generated.json'
import { parityMatrix } from './parity-matrix'
import { type QualityDashboardRow, type QualityEvidenceStatus, qualityDashboard } from './quality-dashboard'
import { qualityObservations } from './quality-observations'

export interface ComponentSizeEntry {
  gzip: number
  previousCssGzip?: number
  previousGzip?: number
  raw: number
}

export interface ComponentSizes {
  baseline: string
  components: Readonly<Record<string, ComponentSizeEntry>>
  revision: string
}

export const componentSizesPath = 'apps/docs/src/data/component-sizes.generated.json'

const componentSizeMethod =
  'esbuild bundles each named export alone from source as minified browser ESM with React excluded, gzip level 9. The total includes lazy imports. A browser can load fewer bytes initially.'

const componentSizeCaveat = 'Sizes are not additive because components can share code.'

export const signedBytes = (current: number, previous: number): string => {
  const change = current - previous

  return change === 0 ? 'no change' : `${change > 0 ? '+' : ''}${change} B`
}

const statusLabel = (id: QualityEvidenceStatus): string =>
  qualityDashboard.statuses.find(status => status.id === id)?.label ?? 'No evidence'

const strongerStatus = (current: QualityEvidenceStatus, next: QualityEvidenceStatus): QualityEvidenceStatus => {
  const order = qualityDashboard.statuses.map(status => status.id)

  return order.indexOf(next) < order.indexOf(current) ? next : current
}

interface SizeAddition {
  sources: readonly string[]
  status?: QualityEvidenceStatus
  summary?: string
}

const jsAddition = (sizes: ComponentSizes, entry: ComponentSizeEntry | undefined): SizeAddition => {
  if (entry === undefined) return { sources: [] }

  const change =
    entry.previousGzip === undefined
      ? `no ${sizes.baseline} measurement`
      : `${signedBytes(entry.gzip, entry.previousGzip)} vs ${sizes.baseline} (${entry.previousGzip} B)`

  return {
    sources: [componentSizesPath],
    status: 'measured',
    summary: `React JS at ${sizes.revision}: ${entry.gzip} gzip bytes (${entry.raw} raw), ${change}. ${componentSizeMethod} ${componentSizeCaveat}`
  }
}

const cssAddition = (
  sizes: ComponentSizes,
  row: QualityDashboardRow,
  entry: ComponentSizeEntry | undefined
): SizeAddition => {
  if (row.css === undefined || entry?.previousCssGzip === undefined) return { sources: [] }

  return {
    sources: [componentSizesPath],
    summary: `Compared with ${sizes.baseline} (${entry.previousCssGzip} B gzip), ${signedBytes(row.css.gzipBytes, entry.previousCssGzip)}. ${componentSizeCaveat}`
  }
}

export const qualityReport = (row: QualityDashboardRow, sizes: ComponentSizes = generatedSizes) => {
  const supported = parityMatrix.adapters.filter(adapter => row.platforms.available.includes(adapter.id))
  const entry = Object.hasOwn(sizes.components, row.name) ? sizes.components[row.name] : undefined

  return {
    name: row.name,
    platforms: supported.map(adapter => adapter.label).join(', ') || 'No stable adapter recorded',
    checks: qualityDashboard.dimensions.map(({ id, label }) => {
      const cell = row.evidence[id]
      const observations = qualityObservations
        .filter(item => item.component === row.name && item.dimension === id)
        .map(({ environment, revision, summary, path }) => ({ environment, revision, summary, path }))
      let size: SizeAddition = { sources: [] }
      if (id === 'jsSize') size = jsAddition(sizes, entry)
      if (id === 'cssSize') size = cssAddition(sizes, row, entry)

      return {
        label,
        observations,
        summary: [
          ...(cell.status === 'missing' && size.status === 'measured' ? [] : [cell.summary]),
          ...observations.map(item => `${item.environment} (${item.revision}). ${item.summary}`),
          ...(size.summary === undefined ? [] : [size.summary])
        ].join(' '),
        status: statusLabel(size.status === undefined ? cell.status : strongerStatus(cell.status, size.status)),
        source: [...new Set([...[...cell.sources, ...observations].map(source => source.path), ...size.sources])].join(
          ', '
        )
      }
    })
  }
}
