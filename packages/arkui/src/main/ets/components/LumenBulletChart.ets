import { LumenChartDomain, LumenChartTone } from './Charts'
import { LumenChartFrame } from './LumenChartFrame'
import { LumenBulletRange, LumenSpecializedChartLabels, lumenBulletChart } from './SpecializedCharts'

/** Native vector plot with exact readable data, missing states, and fail-closed validation. */
@Component
export struct LumenBulletChart {
  @Require @Prop label: string = ''
  @Prop value: number | null = null
  @Prop target: number = 0
  @Prop ranges: LumenBulletRange[] = []
  @Prop domain: LumenChartDomain | undefined = undefined
  @Prop tone: LumenChartTone = LumenChartTone.Series1
  @Prop chartHeight: number = 240
  @Prop showData: boolean = true
  @Prop labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()

  build() {
    LumenChartFrame({
      model: lumenBulletChart(this.value, this.target, this.ranges, this.domain, this.tone, this.labels),
      label: this.label,
      chartHeight: this.chartHeight,
      showData: this.showData,
      showDomain: false,
      labels: this.labels
    })
  }
}
