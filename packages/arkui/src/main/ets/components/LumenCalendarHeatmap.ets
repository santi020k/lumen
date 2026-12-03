import { LumenChartDomain } from './Charts'
import { LumenChartFrame } from './LumenChartFrame'
import { LumenCalendarHeatmapDatum, LumenSpecializedChartLabels, lumenCalendarHeatmap } from './SpecializedCharts'

/** Native vector plot with exact readable data, missing states, and fail-closed validation. */
@Component
export struct LumenCalendarHeatmap {
  @Require @Prop label: string = ''
  @Prop data: LumenCalendarHeatmapDatum[] = []
  @Require @Prop startDate: string = ''
  @Require @Prop endDate: string = ''
  @Prop weekStartsOn: number = 0
  @Prop domain: LumenChartDomain | undefined = undefined
  @Prop weekdayLabels: string[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  @Prop chartHeight: number = 240
  @Prop showData: boolean = true
  @Prop labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()

  build() {
    LumenChartFrame({
      model: lumenCalendarHeatmap(this.data, this.startDate, this.endDate, this.weekStartsOn, this.domain, this.labels, this.weekdayLabels),
      label: this.label,
      chartHeight: this.chartHeight,
      showData: this.showData,
      showDomain: true,
      labels: this.labels
    })
  }
}
