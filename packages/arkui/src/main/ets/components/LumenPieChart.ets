import { LumenChartLabels, LumenPieDatum, lumenPieChart } from './Charts'
import { LumenChartFrame } from './LumenChartFrame'

@Component
export struct LumenPieChart {
  @Prop data: LumenPieDatum[] = []
  @Prop label: string = 'Breakdown'
  @Prop innerRatio: number = 0
  @Prop chartHeight: number = 240
  @Prop showData: boolean = true
  @Prop labels: LumenChartLabels = new LumenChartLabels()

  build() {
    LumenChartFrame({
      model: lumenPieChart(this.data, this.innerRatio, this.labels),
      label: this.label,
      chartHeight: this.chartHeight,
      showData: this.showData,
      labels: this.labels,
      showDomain: false
    })
  }
}
