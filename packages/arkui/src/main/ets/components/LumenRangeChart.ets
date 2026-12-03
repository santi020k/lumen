import { LumenChartDomain, LumenChartScale, LumenChartTone } from './Charts'
import { LumenChartFrame } from './LumenChartFrame'
import { LumenRangeDatum, LumenSpecializedChartLabels, lumenRangeChart } from './SpecializedCharts'

/** Native vector plot with exact readable data, missing states, and fail-closed validation. */
@Component
export struct LumenRangeChart {
  @Require @Prop label: string = ''
  @Prop data: LumenRangeDatum[] = []
  @Prop xScale: LumenChartScale = LumenChartScale.Categorical
  @Prop domain: LumenChartDomain | undefined = undefined
  @Prop tone: LumenChartTone = LumenChartTone.Series1
  @Prop chartHeight: number = 240
  @Prop showData: boolean = true
  @Prop labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()

  build() {
    LumenChartFrame({
      model: lumenRangeChart(this.data, this.xScale, this.domain, this.tone, this.labels),
      label: this.label,
      chartHeight: this.chartHeight,
      showData: this.showData,
      showDomain: true,
      labels: this.labels
    })
  }
}
