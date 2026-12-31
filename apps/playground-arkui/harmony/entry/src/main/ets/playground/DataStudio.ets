import {
  LumenButton,
  LumenButtonIntent,
  LumenChartDatum,
  LumenChartSeries,
  LumenChartTone,
  LumenGauge,
  LumenLineChart,
  LumenMetricTone,
  LumenSlider,
  LumenStat,
  LumenToggle
} from '@santi020k/lumen-arkui'
import { StudioSection, openComponent } from './PlaygroundChrome'
import { PlaygroundCopy, fillCopy, playgroundCopy, resolvePlaygroundLanguage } from './PlaygroundCopy'
import { initialReadings, nextReadings } from './PlaygroundState'

// The value label carries the level in words too, so tone is never the only signal.
const gaugeTone = (value: number): LumenChartTone =>
  value >= 90 ? LumenChartTone.Danger : value >= 75 ? LumenChartTone.Warning : LumenChartTone.Brand

/** A gauge driven by a slider and a line chart that takes deterministic new readings. */
@Component
export struct DataStudio {
  @StorageProp('lumenPlaygroundLanguage') languagePreference: string = 'system'
  @StorageProp('lumenPlaygroundSystemLanguage') systemLanguage: string = 'en'
  @Consume('lumenPlaygroundStack') stack: NavPathStack
  @State gaugeValue: number = 64
  @State segmented: boolean = true
  @State readings: number[] = initialReadings()
  @State step: number = 6

  private copy(): PlaygroundCopy {
    return playgroundCopy(resolvePlaygroundLanguage(this.languagePreference, this.systemLanguage))
  }

  private series(): LumenChartSeries[] {
    const offset = this.step - this.readings.length
    return [{
      id: 'readings',
      label: this.copy().chartLabel,
      tone: LumenChartTone.Brand,
      data: this.readings.map((reading: number, index: number): LumenChartDatum => {
        const position = offset + index + 1
        const datum: LumenChartDatum = { id: `r${position}`, x: `${position}`, y: reading }
        return datum
      })
    }]
  }

  private latest(): number {
    return this.readings.length === 0 ? 0 : this.readings[this.readings.length - 1]
  }

  private average(): number {
    const total = this.readings.reduce((sum: number, reading: number) => sum + reading, 0)
    return this.readings.length === 0 ? 0 : Math.round(total / this.readings.length)
  }

  private peak(): number {
    return this.readings.reduce((highest: number, reading: number) => Math.max(highest, reading), 0)
  }

  build() {
    Column({ space: 16 }) {
      StudioSection({ title: this.copy().gaugeLabel }) {
        Row() {
          LumenGauge({
            label: this.copy().gaugeLabel,
            value: this.gaugeValue,
            max: 100,
            segments: this.segmented ? 10 : undefined,
            valueLabel: `${this.gaugeValue}%`,
            tone: gaugeTone(this.gaugeValue)
          })
        }
        .width('100%')
        .justifyContent(FlexAlign.Center)
        LumenSlider({
          label: this.copy().gaugeValue,
          value: this.gaugeValue,
          min: 0,
          max: 100,
          step: 1,
          onValueChange: (value: number) => { this.gaugeValue = Math.round(value) }
        })
        LumenToggle({
          value: this.segmented,
          label: this.copy().segmented,
          onValueChange: (value: boolean) => { this.segmented = value }
        })
      }
      StudioSection({ title: this.copy().chartLabel, subtitle: fillCopy(this.copy().statReadings, this.step) }) {
        LumenLineChart({ label: this.copy().chartLabel, series: this.series(), chartHeight: 180 })
        Flex({ wrap: FlexWrap.Wrap }) {
          Column() {
            LumenStat({ label: this.copy().statLatest, value: `${this.latest()}`, tone: LumenMetricTone.Brand })
          }
          .margin({ right: 12, bottom: 12 })
          Column() {
            LumenStat({ label: this.copy().statAverage, value: `${this.average()}` })
          }
          .margin({ right: 12, bottom: 12 })
          Column() {
            LumenStat({ label: this.copy().statPeak, value: `${this.peak()}`, tone: LumenMetricTone.Success })
          }
          .margin({ bottom: 12 })
        }
        Row({ space: 12 }) {
          LumenButton({
            label: this.copy().addReading,
            onPress: () => {
              this.readings = nextReadings(this.readings, this.step)
              this.step += 1
            }
          })
          LumenButton({
            label: this.copy().resetData,
            intent: LumenButtonIntent.Secondary,
            isDisabled: this.step === 6,
            onPress: () => {
              this.readings = initialReadings()
              this.step = 6
            }
          })
        }
      }
      LumenButton({
        label: this.copy().moreCharts,
        intent: LumenButtonIntent.Quiet,
        onPress: () => { openComponent(this.stack, 'combo-chart') }
      })
    }
    .width('100%')
  }
}
