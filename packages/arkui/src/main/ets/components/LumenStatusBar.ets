import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenMetricTone, lumenMetricColor, lumenStatusIcon } from './Display'
import { LumenIcon } from './LumenIcon'

/** Status copy wraps while trailing controls keep their own accessible actions. */
@Component
export struct LumenStatusBar {
  @Require @Prop message: string = ''
  @Prop tone: LumenMetricTone = LumenMetricTone.Neutral
  @Prop iconName: LumenIconName | undefined = undefined
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Builder emptyContent() {}
  @BuilderParam trailing: () => void = this.emptyContent

  build() {
    Row({ space: LumenSpacing.sm }) {
      LumenIcon({ name: this.iconName ?? lumenStatusIcon(this.tone), iconSize: 18, tint: lumenMetricColor(this.lumenTheme.colors, this.tone) })
      Text(this.message).fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.ink)
        .layoutWeight(1)
      Column() { this.trailing() }.constraintSize({ maxWidth: '45%' })
    }
    .width('100%')
    .padding(LumenSpacing.md)
    .backgroundColor(this.lumenTheme.colors.surfaceMuted)
    .borderRadius(LumenRadius.sm)
  }
}
