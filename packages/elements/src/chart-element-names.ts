import type { LumenComponentName } from '@santi020k/lumen-core'

/** Chart components whose elements live in `@santi020k/lumen-elements/charts`. */
export const lumenChartElementNames = [
  'BarChart',
  'BoxPlot',
  'BulletChart',
  'CalendarHeatmap',
  'ComboChart',
  'DumbbellChart',
  'FunnelChart',
  'Heatmap',
  'Histogram',
  'LineChart',
  'LollipopChart',
  'PieChart',
  'RangeChart',
  'ScatterChart',
  'Sparkline',
  'WaterfallChart'
] as const satisfies readonly LumenComponentName[]

export type LumenChartElementName = (typeof lumenChartElementNames)[number]

const chartElementNames: ReadonlySet<string> = new Set(lumenChartElementNames)

export const isLumenChartElementName = (name: string): name is LumenChartElementName => chartElementNames.has(name)
