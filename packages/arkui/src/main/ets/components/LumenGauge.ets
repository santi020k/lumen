import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenChartTone, lumenChartColor } from './Charts'
import { LumenGaugeSegment, lumenGaugeDiameter, lumenGaugeSegmentCount, lumenGaugeSegments } from './Gauge'
import { LumenProgressValue, lumenProgressLabel, lumenProgressValue } from './Progress'
import { LumenSpecializedChartLabels } from './SpecializedCharts'

/** Native circular range with the same normalized value for rendering and accessibility. */
@Component
export struct LumenGauge {
  @Require @Prop label: string = ''
  @Prop value: number = 0
  @Prop max: number = 100
  @Prop valueLabel: string = ''
  @Prop diameter: number = 160
  @Prop segments: number | undefined = undefined
  @Prop tone: LumenChartTone = LumenChartTone.Brand
  @Prop labels: LumenSpecializedChartLabels = new LumenSpecializedChartLabels()
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private normalized(): LumenProgressValue {
    return lumenProgressValue(this.value, this.max)
  }

  private exactValue(): string {
    return `${this.labels.formatValue(this.normalized().value)} / ${this.labels.formatValue(this.normalized().max)}`
  }

  private options(): ProgressOptions<ProgressType.Ring> {
    return { value: this.normalized().value, total: this.normalized().max, type: ProgressType.Ring }
  }

  build() {
    Column({ space: LumenSpacing.sm }) {
      Stack() {
        Progress(this.options())
          .width(lumenGaugeDiameter(this.diameter))
          .height(lumenGaugeDiameter(this.diameter))
          .style({ strokeWidth: 8, enableSmoothEffect: false })
          .color(lumenGaugeSegmentCount(this.segments) > 0 ? Color.Transparent : lumenChartColor(this.tone, this.lumenTheme.colors, this.lumenTheme.isDark))
          .backgroundColor(lumenGaugeSegmentCount(this.segments) > 0 ? Color.Transparent : this.lumenTheme.colors.surfaceStrong)
          .accessibilityText(lumenProgressLabel(this.label))
          .accessibilityDescription(this.exactValue())
        if (lumenGaugeSegmentCount(this.segments) > 0) {
          Shape() {
            ForEach(lumenGaugeSegments(this.segments, this.normalized().value / this.normalized().max), (segment: LumenGaugeSegment) => {
              Path().commands(segment.track).fill(Color.Transparent).stroke(this.lumenTheme.colors.surfaceStrong)
                .strokeWidth(`${800 / lumenGaugeDiameter(this.diameter)}px`).strokeLineCap(LineCapStyle.Butt)
              if (segment.value.length > 0) {
                Path().commands(segment.value).fill(Color.Transparent)
                  .stroke(lumenChartColor(this.tone, this.lumenTheme.colors, this.lumenTheme.isDark))
                  .strokeWidth(`${800 / lumenGaugeDiameter(this.diameter)}px`).strokeLineCap(LineCapStyle.Butt)
              }
            }, (segment: LumenGaugeSegment) => `${segment.id}:${segment.fraction}`)
          }
          .viewPort({ x: '0px', y: '0px', width: '100px', height: '100px' })
          .width(lumenGaugeDiameter(this.diameter)).height(lumenGaugeDiameter(this.diameter))
          .accessibilityLevel('no-hide-descendants').hitTestBehavior(HitTestMode.None)
        }
        Text(this.valueLabel.trim().length > 0 ? this.valueLabel : this.exactValue())
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.mdSize)
          .fontWeight(LumenTypography.semiboldWeight)
          .fontColor(this.lumenTheme.colors.ink)
          .width(lumenGaugeDiameter(this.diameter) * 0.7)
          .textAlign(TextAlign.Center)
          .accessibilityLevel('no')
      }
      Text(lumenProgressLabel(this.label))
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.smSize)
        .fontColor(this.lumenTheme.colors.inkSoft)
        .accessibilityLevel('no')
    }
  }
}
