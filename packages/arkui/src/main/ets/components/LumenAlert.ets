import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenAlertPalette, LumenAlertVariant, lumenAlertPalette } from './Alert'

/**
 * Bordered status container with neutral, destructive, success, and warning treatments.
 * Alerts do not trigger automatic live announcements.
 */
@Component
export struct LumenAlert {
  @Prop variant: LumenAlertVariant = LumenAlertVariant.Default
  @Prop title: string = ''
  @Prop description: string = ''
  @Prop fillsWidth: boolean = true
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder
  emptyContent() {
  }

  @BuilderParam content: () => void = this.emptyContent

  private palette(): LumenAlertPalette {
    return lumenAlertPalette(this.lumenTheme.colors, this.variant)
  }

  build() {
    Column({ space: LumenSpacing.xs }) {
      if (this.title.length > 0) {
        Text(this.title)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.smSize)
          .fontWeight(LumenTypography.semiboldWeight)
          .fontColor(this.palette().foreground)
      }

      if (this.description.length > 0) {
        Text(this.description)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.xsSize)
          .fontColor(this.palette().description)
      }

      this.content()
    }
    .alignItems(HorizontalAlign.Start)
    .constraintSize({ minWidth: this.fillsWidth ? '100%' : 0 })
    .padding({
      left: LumenSpacing.lg,
      right: LumenSpacing.lg,
      top: LumenSpacing.md,
      bottom: LumenSpacing.md
    })
    .backgroundColor(this.palette().background)
    .borderRadius(LumenRadius.md)
    .borderWidth(1)
    .borderColor(this.palette().border)
  }
}
