import { LumenChartDomain, LumenChartLabels, LumenChartMark, LumenChartScale, LumenChartSeries, lumenSeriesChart } from './Charts'
import { LumenChartFrame } from './LumenChartFrame'

@Component
export struct LumenScatterChart {
  @Prop series: LumenChartSeries[] = []
  @Prop label: string = 'ScatterChart'
  @Prop chartHeight: number = 200
  @Prop showData: boolean = true
  @Prop labels: LumenChartLabels = new LumenChartLabels()
  @Prop domain: LumenChartDomain | undefined = undefined
  @Prop xDomain: LumenChartDomain | undefined = undefined
  @Prop xScale: LumenChartScale = LumenChartScale.Numeric

  build() {
    LumenChartFrame({
      model: lumenSeriesChart(this.series, this.xScale, LumenChartMark.Line, false, true, this.domain, this.xDomain, this.labels),
      label: this.label,
      chartHeight: this.chartHeight,
      showData: this.showData,
      labels: this.labels
    })
  }
}
