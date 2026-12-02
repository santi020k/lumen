import type { CSSProperties } from 'react'

type ChartPlotStyle = CSSProperties & Record<'--ui-chart-viewbox-width', number>

/**
 * Exposes a plot SVG's viewBox width to the chart stylesheet, which uses it to keep axis and grid
 * labels at a steady rendered size while the plot scales with its container.
 */
export const chartPlotStyle = (viewBoxWidth: number): ChartPlotStyle => ({
  '--ui-chart-viewbox-width': viewBoxWidth
})
