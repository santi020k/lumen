import { LengthMetrics } from '@kit.ArkUI'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenColorMix, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenDescriptionItem, LumenDescriptionCell, LumenDescriptionRow, lumenDescriptionColumns, lumenDescriptionRows } from './EverydayDisplay'
import { lumenColorWithAlpha } from './Styles'

/** Native term/detail cells remain one accessibility element, in row-major order. */
@Component
export struct LumenDescriptions {
  @Prop label: string = ''
  @Prop items: LumenDescriptionItem[] = []
  @Prop columns: number = 1
  formatItem: (label: string, value: string) => string = (label: string, value: string) => `${label}, ${value}`
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  build() {
    Column({ space: 1 }) {
      ForEach(lumenDescriptionRows(this.items, this.columns), (row: LumenDescriptionRow) => {
        Flex({ alignItems: ItemAlign.Stretch, space: { main: LengthMetrics.vp(1) } }) {
          ForEach(row.cells, (cell: LumenDescriptionCell) => {
            Column({ space: LumenSpacing.xs }) {
              Text(cell.label).fontFamily(this.lumenTheme.fontFamily).fontSize(13).fontColor(this.lumenTheme.colors.inkSoft)
              Text(cell.value).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.ink)
            }.padding({ top: LumenSpacing.md, bottom: LumenSpacing.md, left: LumenSpacing.lg, right: LumenSpacing.lg })
              .alignItems(HorizontalAlign.Start).layoutWeight(1).backgroundColor(this.lumenTheme.colors.surface)
              .accessibilityGroup(true).accessibilityText(this.formatItem(cell.label, cell.value)).accessibilityLevel('yes')
          }, (cell: LumenDescriptionCell) => cell.key)
          if (row.cells.length < lumenDescriptionColumns(this.columns, this.items.length)) {
            Blank().layoutWeight(lumenDescriptionColumns(this.columns, this.items.length) - row.cells.length).backgroundColor(this.lumenTheme.colors.surface).accessibilityLevel('no')
          }
        }.width('100%')
      }, (row: LumenDescriptionRow) => row.key)
    }.width('100%').backgroundColor(lumenColorWithAlpha(this.lumenTheme.colors.line, LumenColorMix.cardBorder))
      .border({ width: 1, color: lumenColorWithAlpha(this.lumenTheme.colors.line, LumenColorMix.cardBorder) }).borderRadius(8).clip(true)
      .accessibilityGroup(false).accessibilityText(this.label).accessibilityLevel(this.label.trim().length > 0 ? 'yes' : 'auto')
  }
}
