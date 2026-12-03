import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenDataLabels, LumenTableLayout } from './Data'
import { getLumenTableCell, LumenTableColumn, LumenTableRow, validateLumenTable } from './Table'
import { LumenText } from './LumenText'
import { LumenTextVariant, LumenTextTone } from './Styles'

@Component
export struct LumenTable {
  @Prop @Require label: string
  @Prop columns: LumenTableColumn[] = []
  @Prop rows: LumenTableRow[] = []
  @Prop layout: LumenTableLayout = LumenTableLayout.Records
  @Prop loading: boolean = false
  @Prop errorMessage: string = ''
  @Prop labels: LumenDataLabels = new LumenDataLabels()
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder
  private cell(row: LumenTableRow, column: LumenTableColumn) {
    Column({ space: LumenSpacing.xs }) {
      LumenText({ text: column.label, variant: LumenTextVariant.Caption, tone: LumenTextTone.Soft })
      Text(getLumenTableCell(row, column.key)?.text ?? this.labels.missing)
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.smSize)
        .fontColor(this.lumenTheme.colors.ink)
        .textAlign(column.align === 'end' ? TextAlign.End : TextAlign.Start)
        .width('100%')
    }
    .alignItems(column.align === 'end' ? HorizontalAlign.End : HorizontalAlign.Start)
    .width('100%')
  }

  @Builder
  private records() {
    Column({ space: LumenSpacing.md }) {
      ForEach(this.rows, (row: LumenTableRow) => {
        Column({ space: LumenSpacing.sm }) {
          LumenText({ text: row.label, variant: LumenTextVariant.Label })
          ForEach(this.columns, (column: LumenTableColumn) => {
            this.cell(row, column)
          }, (column: LumenTableColumn) => column.key)
        }
        .width('100%')
        .alignItems(HorizontalAlign.Start)
        .padding(LumenSpacing.md)
        .backgroundColor(this.lumenTheme.colors.surface)
        .border({ width: 1, color: this.lumenTheme.colors.line })
      }, (row: LumenTableRow) => row.id)
    }
    .width('100%')
  }

  build() {
    Column({ space: LumenSpacing.sm }) {
      LumenText({ text: this.label, variant: LumenTextVariant.Label })
      if (this.loading || this.errorMessage.length > 0 || !validateLumenTable(this.columns, this.rows) || this.columns.length === 0) {
        LumenText({ text: this.loading ? this.labels.loading : (this.errorMessage || this.labels.invalid) })
      } else if (this.rows.length === 0) {
        LumenText({ text: this.labels.empty })
      } else if (this.layout === LumenTableLayout.Scroll) {
        Scroll() {
          Column({ space: LumenSpacing.sm }) {
            ForEach(this.rows, (row: LumenTableRow) => {
              Row({ space: LumenSpacing.md }) {
                LumenText({ text: row.label, variant: LumenTextVariant.Label }).width(160)
                ForEach(this.columns, (column: LumenTableColumn) => {
                  Column() { this.cell(row, column) }.width(180)
                }, (column: LumenTableColumn) => column.key)
              }
              .padding(LumenSpacing.md)
              .alignItems(VerticalAlign.Top)
              .border({ width: { bottom: 1 }, color: this.lumenTheme.colors.line })
            }, (row: LumenTableRow) => row.id)
          }
        }
        .scrollable(ScrollDirection.Horizontal)
        .width('100%')
      } else {
        this.records()
      }
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }
}
