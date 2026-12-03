import { LumenChartFrame } from './LumenChartFrame'
import { LumenFunnelDatum, LumenSpecializedChartLabels, lumenFunnelChart } from './SpecializedCharts'

/** Native vector plot with exact readable data, missing states, and fail-closed validation. */
@Component
export struct LumenFunnelChart {
  @Require @Prop label: string = ''
  @Prop data: LumenFunnelDatum[] = []
  @Prop chartHeight: number = 240
  @Prop showData: boolean = true
  @Prop labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()

  build() {
    LumenChartFrame({
      model: lumenFunnelChart(this.data, this.labels),
      label: this.label,
      chartHeight: this.chartHeight,
      showData: this.showData,
      showDomain: true,
      labels: this.labels
    })
  }
}
