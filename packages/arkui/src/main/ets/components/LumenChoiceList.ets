import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { lumenFieldEdgeColor } from './FormAppearance'

/** Checkbox and radio cards as rows of one frame. Set `inChoiceList: true` on the cards inside. */
@Component
export struct LumenChoiceList {
  @Prop legend: string = ''
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder
  emptyContent() {
  }

  @BuilderParam content: () => void = this.emptyContent

  build() {
    Column({ space: LumenSpacing.sm }) {
      if (this.legend.trim().length > 0) {
        Text(this.legend)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.smSize)
          .fontWeight(LumenTypography.semiboldWeight)
          .fontColor(this.lumenTheme.colors.ink)
          .accessibilityLevel('no')
      }
      Column({ space: 1 }) {
        this.content()
      }
      .width('100%')
      .backgroundColor(this.lumenTheme.colors.line)
      .border({ width: 1, color: lumenFieldEdgeColor(this.lumenTheme.colors) })
      .borderRadius(LumenRadius.md)
      .clip(true)
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
    .accessibilityGroup(false)
    .accessibilityText(this.legend)
    .accessibilityLevel(this.legend.trim().length > 0 ? 'yes' : 'auto')
  }
}
