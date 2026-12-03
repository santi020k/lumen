import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenBannerVariant, LumenFeedbackPalette, lumenBannerTone, lumenDismissLabel, lumenFeedbackPalette, lumenStatusIcon } from './Display'
import { LumenIcon } from './LumenIcon'
import { LumenIconButton } from './LumenIconButton'

/** Non-live notice: applications own announcement timing and visibility. */
@Component
export struct LumenBanner {
  @Require @Prop title: string = ''
  @Prop description: string = ''
  @Prop variant: LumenBannerVariant = LumenBannerVariant.Default
  @Prop dismissLabel: string = 'Dismiss'
  onDismiss?: () => void
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Builder emptyContent() {}
  @BuilderParam actions: () => void = this.emptyContent

  private palette(): LumenFeedbackPalette { return lumenFeedbackPalette(this.lumenTheme.colors, this.variant) }

  build() {
    Column({ space: LumenSpacing.sm }) {
      Row({ space: LumenSpacing.md }) {
        LumenIcon({ name: lumenStatusIcon(lumenBannerTone(this.variant)), iconSize: 20, tint: this.palette().foreground })
        Column({ space: LumenSpacing.xs }) {
          Text(this.title).fontFamily(this.lumenTheme.fontFamily)
            .fontSize(LumenTypography.smSize).fontWeight(LumenTypography.semiboldWeight)
            .fontColor(this.palette().foreground)
          if (this.description.length > 0) {
            Text(this.description).fontFamily(this.lumenTheme.fontFamily)
              .fontSize(LumenTypography.xsSize).fontColor(this.palette().description)
          }
        }
        .alignItems(HorizontalAlign.Start)
        .layoutWeight(1)
        if (this.onDismiss !== undefined) {
          LumenIconButton({ name: LumenIconName.X, label: lumenDismissLabel(this.dismissLabel), onPress: () => { this.onDismiss?.() } })
        }
      }
      this.actions()
    }
    .alignItems(HorizontalAlign.Start)
    .width('100%')
    .padding(LumenSpacing.lg)
    .backgroundColor(this.palette().background)
    .border({ width: 1, color: this.palette().border })
    .borderRadius(LumenRadius.md)
  }
}
