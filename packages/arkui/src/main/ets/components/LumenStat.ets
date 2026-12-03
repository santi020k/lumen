import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenMetricTone, lumenDisplayAnnouncement, lumenMetricColor } from './Display'

/** A metric exposes one ordered accessible label, value, and detail. */
@Component
export struct LumenStat {
  @Require @Prop label: string = ''
  @Require @Prop value: string = ''
  @Prop detail: string = ''
  @Prop tone: LumenMetricTone = LumenMetricTone.Neutral
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  build() {
    Column({ space: LumenSpacing.sm }) {
      Text(this.label).fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.inkMuted)
      Text(this.value).fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.size2xlSize).fontWeight(LumenTypography.semiboldWeight)
        .fontColor(lumenMetricColor(this.lumenTheme.colors, this.tone))
      if (this.detail.length > 0) {
        Text(this.detail).fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.xsSize).fontColor(this.lumenTheme.colors.inkSoft)
      }
    }
    .alignItems(HorizontalAlign.Start)
    .padding(LumenSpacing.lg)
    .backgroundColor(this.lumenTheme.colors.surface)
    .border({ width: 1, color: this.lumenTheme.colors.line })
    .borderRadius(LumenRadius.lg)
    .accessibilityGroup(true)
    .accessibilityText(lumenDisplayAnnouncement([this.label, this.value, this.detail]))
    .accessibilityLevel('yes')
  }
}
