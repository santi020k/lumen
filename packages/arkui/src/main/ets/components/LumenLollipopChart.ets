import { LumenChartDomain } from './Charts'
import { LumenChartFrame } from './LumenChartFrame'
import { LumenComparisonDatum, LumenSpecializedChartLabels, lumenComparisonChart } from './SpecializedCharts'

/** Native vector plot with exact readable data, missing states, and fail-closed validation. */
@Component
export struct LumenLollipopChart {
  @Require @Prop label: string = ''
  @Prop data: LumenComparisonDatum[] = []
  @Prop domain: LumenChartDomain | undefined = undefined
  @Prop chartHeight: number = 240
  @Prop showData: boolean = true
  @Prop labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()

  build() {
    LumenChartFrame({
      model: lumenComparisonChart(this.data, false, this.domain, this.labels),
      label: this.label,
      chartHeight: this.chartHeight,
      showData: this.showData,
      showDomain: true,
      labels: this.labels
    })
  }
}
