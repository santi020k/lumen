import { LengthMetrics } from '@kit.ArkUI'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { lumenFieldLabelBeside, lumenFieldLabelWidth, lumenFieldStartGap } from './FormAppearance'
import { lumenFontScale } from './FormMetrics'

/** Internal label column: beside the control and its message while there is room, above them otherwise. */
@Component
export struct LumenFieldRow {
  @Prop label: string = ''
  @Prop controlHeight: number = 44
  /** `no` when the control already carries the label for assistive technology. */
  @Prop labelLevel: string = 'auto'
  @State private rowWidth: number = 0
  @State private fontScale: number = 1
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder
  emptyContent() {
  }

  @BuilderParam content: () => void = this.emptyContent

  private beside(): boolean {
    return lumenFieldLabelBeside(this.rowWidth, this.fontScale)
  }

  build() {
    Flex({
      direction: this.beside() ? FlexDirection.Row : FlexDirection.Column,
      alignItems: ItemAlign.Start,
      space: { main: LengthMetrics.vp(this.beside() ? lumenFieldStartGap : LumenSpacing.xs) }
    }) {
      Row() {
        Text(this.label)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.smSize)
          .fontWeight(LumenTypography.semiboldWeight)
          .fontColor(this.lumenTheme.colors.ink)
          .accessibilityLevel(this.labelLevel)
      }
      .alignItems(VerticalAlign.Center)
      .width(this.beside() ? lumenFieldLabelWidth(this.rowWidth) : '100%')
      .constraintSize({ minHeight: this.beside() ? this.controlHeight : 0 })
      .flexShrink(0)

      Column({ space: LumenSpacing.xs }) {
        this.content()
      }
      .alignItems(HorizontalAlign.Start)
      .width('100%')
      .flexShrink(this.beside() ? 1 : 0)
    }
    .width('100%')
    .height('auto')
    .onAreaChange((_oldArea: Area, area: Area) => {
      this.rowWidth = Number(area.width)
      this.fontScale = lumenFontScale(this.getUIContext())
    })
  }
}
