import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'

/** Empty context with optional artwork and independently operable recovery actions. */
@Component
export struct LumenEmptyState {
  @Require @Prop title: string = ''
  @Prop description: string = ''
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Builder emptyContent() {}
  @BuilderParam graphic: () => void = this.emptyContent
  @BuilderParam content: () => void = this.emptyContent
  @BuilderParam actions: () => void = this.emptyContent

  build() {
    Column({ space: LumenSpacing.lg }) {
      this.graphic()
      Column({ space: LumenSpacing.xs }) {
        Text(this.title).fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.mdSize).fontWeight(LumenTypography.semiboldWeight)
          .fontColor(this.lumenTheme.colors.ink).textAlign(TextAlign.Center)
        if (this.description.length > 0) {
          Text(this.description).fontFamily(this.lumenTheme.fontFamily)
            .fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.inkMuted)
            .textAlign(TextAlign.Center).constraintSize({ maxWidth: 320 })
        }
      }
      this.content()
      this.actions()
    }
    .width('100%')
    .padding(LumenSpacing.xl)
    .backgroundColor(this.lumenTheme.colors.surface)
    .border({ width: 1, color: this.lumenTheme.colors.line })
    .borderRadius(LumenRadius.lg)
  }
}
