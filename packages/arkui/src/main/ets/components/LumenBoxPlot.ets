import { LumenChartDomain } from './Charts'
import { LumenChartFrame } from './LumenChartFrame'
import { LumenBoxPlotDatum, LumenSpecializedChartLabels, lumenBoxPlot } from './SpecializedCharts'

/** Native vector plot with exact readable data, missing states, and fail-closed validation. */
@Component
export struct LumenBoxPlot {
  @Require @Prop label: string = ''
  @Prop data: LumenBoxPlotDatum[] = []
  @Prop domain: LumenChartDomain | undefined = undefined
  @Prop chartHeight: number = 240
  @Prop showData: boolean = true
  @Prop labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()

  build() {
    LumenChartFrame({
      model: lumenBoxPlot(this.data, this.domain, this.labels),
      label: this.label,
      chartHeight: this.chartHeight,
      showData: this.showData,
      showDomain: true,
      labels: this.labels
    })
  }
}
