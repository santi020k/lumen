import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'

/** Optional leading artwork and trailing native control retain independent semantics. */
@Component
export struct LumenSettingsRow {
  @Prop title: string = ''
  @Prop description: string = ''
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder
  emptyContent() {
  }

  @BuilderParam graphic: () => void = this.emptyContent
  @BuilderParam control: () => void = this.emptyContent

  build() {
    Row({ space: LumenSpacing.lg }) {
      this.graphic()
      Column({ space: LumenSpacing.xs }) {
        Text(this.title)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(15)
          .fontWeight(LumenTypography.semiboldWeight)
          .fontColor(this.lumenTheme.colors.ink)
        if (this.description.length > 0) {
          Text(this.description)
            .fontFamily(this.lumenTheme.fontFamily)
            .fontSize(13)
            .fontColor(this.lumenTheme.colors.inkSoft)
        }
      }
      .layoutWeight(1)
      .alignItems(HorizontalAlign.Start)
      this.control()
    }
    .width('100%')
    .constraintSize({ minHeight: 56 })
    .padding({ top: LumenSpacing.md, bottom: LumenSpacing.md })
  }
}
