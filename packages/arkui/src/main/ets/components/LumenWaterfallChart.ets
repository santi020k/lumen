import { LumenChartDomain } from './Charts'
import { LumenChartFrame } from './LumenChartFrame'
import { LumenWaterfallDatum, LumenSpecializedChartLabels, lumenWaterfallChart } from './SpecializedCharts'

/** Native vector plot with exact readable data, missing states, and fail-closed validation. */
@Component
export struct LumenWaterfallChart {
  @Require @Prop label: string = ''
  @Prop data: LumenWaterfallDatum[] = []
  @Prop domain: LumenChartDomain | undefined = undefined
  @Prop chartHeight: number = 240
  @Prop showData: boolean = true
  @Prop labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()

  build() {
    LumenChartFrame({
      model: lumenWaterfallChart(this.data, this.domain, this.labels),
      label: this.label,
      chartHeight: this.chartHeight,
      showData: this.showData,
      showDomain: true,
      labels: this.labels
    })
  }
}
