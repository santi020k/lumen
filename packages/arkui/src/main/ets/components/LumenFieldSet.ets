import { LengthMetrics } from '@kit.ArkUI'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenFieldSetCell, LumenFieldSetItem, LumenFieldSetRow, LumenFieldVariant, lumenFieldEdgeColor,
  lumenFieldSetFill, lumenFieldSetRows } from './FormAppearance'
import { lumenFontScale } from './FormMetrics'

/**
 * Related fields in one frame with dividers between them. `fields` sets the order and the share of a
 * row; `content` returns the field for each item, with `inFieldSet: true`.
 */
@Component
export struct LumenFieldSet {
  @Prop legend: string = ''
  @Prop fields: LumenFieldSetItem[] = []
  /** `Filled` tints the cells; the other looks keep the surface, because the set draws the frame. */
  @Prop fieldVariant: LumenFieldVariant = LumenFieldVariant.Outline
  @State private setWidth: number = 0
  @State private fontScale: number = 1
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder
  emptyContent(_field: LumenFieldSetItem) {
  }

  @BuilderParam content: (field: LumenFieldSetItem) => void = this.emptyContent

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
        ForEach(lumenFieldSetRows(this.fields, this.setWidth, this.fontScale), (row: LumenFieldSetRow) => {
          Flex({ alignItems: ItemAlign.Stretch, space: { main: LengthMetrics.vp(1) } }) {
            ForEach(row.cells, (cell: LumenFieldSetCell) => {
              Column() {
                this.content(cell.field)
              }
              .alignItems(HorizontalAlign.Start)
              .layoutWeight(cell.units)
              .backgroundColor(lumenFieldSetFill(this.lumenTheme.colors, this.fieldVariant))
            }, (cell: LumenFieldSetCell) => cell.field.id)
            if (row.remainder > 0) {
              Blank()
                .layoutWeight(row.remainder)
                .backgroundColor(lumenFieldSetFill(this.lumenTheme.colors, this.fieldVariant))
                .accessibilityLevel('no')
            }
          }
          .width('100%')
        }, (row: LumenFieldSetRow) => row.key)
      }
      .width('100%')
      .backgroundColor(lumenFieldEdgeColor(this.lumenTheme.colors))
      .border({ width: 1, color: lumenFieldEdgeColor(this.lumenTheme.colors) })
      .borderRadius(LumenRadius.md)
      .clip(true)
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
    .accessibilityGroup(false)
    .accessibilityText(this.legend)
    .accessibilityLevel(this.legend.trim().length > 0 ? 'yes' : 'auto')
    .onAreaChange((_oldArea: Area, area: Area) => {
      this.setWidth = Number(area.width)
      this.fontScale = lumenFontScale(this.getUIContext())
    })
  }
}
