import { LumenChartTone } from './Charts'
import { LumenChartFrame } from './LumenChartFrame'
import { LumenHistogramBin, LumenHistogramFrequency, LumenSpecializedChartLabels, lumenHistogram } from './SpecializedCharts'

/** Native vector plot with exact readable data, missing states, and fail-closed validation. */
@Component
export struct LumenHistogram {
  @Require @Prop label: string = ''
  @Prop data: LumenHistogramBin[] = []
  @Prop frequency: LumenHistogramFrequency = LumenHistogramFrequency.Count
  @Prop tone: LumenChartTone = LumenChartTone.Series1
  @Prop chartHeight: number = 240
  @Prop showData: boolean = true
  @Prop labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()

  build() {
    LumenChartFrame({
      model: lumenHistogram(this.data, this.frequency, this.tone, this.labels),
      label: this.label,
      chartHeight: this.chartHeight,
      showData: this.showData,
      showDomain: true,
      labels: this.labels
    })
  }
}
