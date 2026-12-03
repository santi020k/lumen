import { LumenChartDomain, LumenChartLabels, LumenChartMark, LumenChartScale, LumenChartSeries, lumenSeriesChart } from './Charts'
import { LumenChartFrame } from './LumenChartFrame'

@Component
export struct LumenSparkline {
  @Prop series: LumenChartSeries[] = []
  @Prop label: string = 'Sparkline'
  @Prop chartHeight: number = 120
  @Prop showData: boolean = true
  @Prop labels: LumenChartLabels = new LumenChartLabels()
  @Prop domain: LumenChartDomain | undefined = undefined
  @Prop xDomain: LumenChartDomain | undefined = undefined

  build() {
    LumenChartFrame({
      model: lumenSeriesChart(this.series, LumenChartScale.Categorical, LumenChartMark.Line, false, false, this.domain, this.xDomain, this.labels),
      label: this.label,
      chartHeight: this.chartHeight,
      showData: this.showData,
      labels: this.labels
    })
  }
}
