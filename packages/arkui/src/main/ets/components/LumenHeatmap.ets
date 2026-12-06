import { LumenChartDomain } from './Charts'
import { LumenChartFrame } from './LumenChartFrame'
import { LumenHeatmapDatum, LumenHeatmapColorScale, LumenSpecializedChartLabels, lumenHeatmap } from './SpecializedCharts'

/** Native vector plot with exact readable data, missing states, and fail-closed validation. */
@Component
export struct LumenHeatmap {
  @Require @Prop label: string = ''
  @Prop data: LumenHeatmapDatum[] = []
  @Prop colorScale: LumenHeatmapColorScale = LumenHeatmapColorScale.Sequential
  @Prop domain: LumenChartDomain | undefined = undefined
  @Prop midpoint: number = 0
  @Prop chartHeight: number = 240
  @Prop showData: boolean = true
  @Prop labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()

  build() {
    LumenChartFrame({
      model: lumenHeatmap(this.data, this.colorScale, this.domain, this.midpoint, this.labels),
      label: this.label,
      chartHeight: this.chartHeight,
      showData: this.showData,
      showDomain: true,
      labels: this.labels
    })
  }
}
