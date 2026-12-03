import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenErrorStateKind, LumenErrorStateLayout, lumenErrorReference, lumenErrorStateInset } from './Display'
import { LumenIllustrationVariant } from '../graphics/Illustrations.generated'
import { LumenArtworkSize } from './Artwork'
import { LumenIllustration } from './LumenIllustration'

/** Error/offline recovery panel. The application owns any live announcement. */
@Component
export struct LumenErrorState {
  @Require @Prop title: string = ''
  @Prop description: string = ''
  @Prop kind: LumenErrorStateKind = LumenErrorStateKind.Error
  @Prop layout: LumenErrorStateLayout = LumenErrorStateLayout.Default
  @Prop reference: string = ''
  @Prop referenceLabel: string = 'Reference'
  @Prop showIllustration: boolean = true
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Builder emptyContent() {}
  @Builder defaultGraphic() {
    if (this.showIllustration) {
      LumenIllustration({
        variant: this.kind === LumenErrorStateKind.Offline ? LumenIllustrationVariant.Offline : LumenIllustrationVariant.Error,
        artworkSize: this.layout === LumenErrorStateLayout.Compact ? LumenArtworkSize.Sm : LumenArtworkSize.Md
      })
    }
  }
  @BuilderParam graphic: () => void = this.defaultGraphic
  @BuilderParam actions: () => void = this.emptyContent

  build() {
    Column({ space: LumenSpacing.lg }) {
      this.graphic()
      Text(this.title).fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.xlSize).fontWeight(LumenTypography.semiboldWeight)
        .fontColor(this.lumenTheme.colors.ink).textAlign(TextAlign.Center)
      if (this.description.length > 0) {
        Text(this.description).fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.inkSoft)
          .textAlign(TextAlign.Center).constraintSize({ maxWidth: 400 })
      }
      if (lumenErrorReference(this.reference).length > 0) {
        Text(this.referenceLabel + ': ' + lumenErrorReference(this.reference))
          .fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize)
          .fontColor(this.lumenTheme.colors.inkMuted).textAlign(TextAlign.Center)
      }
      this.actions()
    }
    .width('100%')
    .padding(lumenErrorStateInset(this.layout))
    .backgroundColor(this.lumenTheme.colors.surface)
    .border({ width: 1, color: this.lumenTheme.colors.line })
    .borderRadius(LumenRadius.lg)
  }
}
