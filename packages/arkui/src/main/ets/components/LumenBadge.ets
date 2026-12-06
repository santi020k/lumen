import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenBadgeTone, lumenBadgePalette } from './Foundations'

/** A compact, noninteractive status label. Text follows the system font scale. */
@Component
export struct LumenBadge {
  @Prop label: ResourceStr = ''
  @Prop tone: LumenBadgeTone = LumenBadgeTone.Neutral
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  build() {
    Text(this.label)
      .fontFamily(this.lumenTheme.fontFamily)
      .fontSize(LumenTypography.xsSize)
      .fontWeight(LumenTypography.semiboldWeight)
      .fontColor(lumenBadgePalette(this.lumenTheme.colors, this.tone).foreground)
      .backgroundColor(lumenBadgePalette(this.lumenTheme.colors, this.tone).background)
      .padding({ left: LumenSpacing.sm, right: LumenSpacing.sm, top: LumenSpacing.xs, bottom: LumenSpacing.xs })
      .borderRadius(LumenRadius.full)
  }
}
