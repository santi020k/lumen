import { LumenChartDomain, LumenChartLabels, LumenChartMark, LumenChartScale, LumenChartSeries, lumenSeriesChart } from './Charts'
import { LumenChartFrame } from './LumenChartFrame'

@Component
export struct LumenBarChart {
  @Prop series: LumenChartSeries[] = []
  @Prop label: string = 'BarChart'
  @Prop chartHeight: number = 200
  @Prop showData: boolean = true
  @Prop labels: LumenChartLabels = new LumenChartLabels()
  @Prop domain: LumenChartDomain | undefined = undefined
  @Prop xDomain: LumenChartDomain | undefined = undefined
  @Prop stacked: boolean = false

  build() {
    LumenChartFrame({
      model: lumenSeriesChart(this.series, LumenChartScale.Categorical, LumenChartMark.Bar, this.stacked, false, this.domain, this.xDomain, this.labels),
      label: this.label,
      chartHeight: this.chartHeight,
      showData: this.showData,
      labels: this.labels
    })
  }
}
