import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenDataLabels } from './Data'
import { LumenTable } from './LumenTable'
import { LumenButton } from './LumenButton'
import { LumenCheckbox } from './LumenCheckbox'
import { LumenText } from './LumenText'
import { LumenButtonIntent, LumenTextVariant } from './Styles'
import { LumenTableColumn, LumenTableRow, LumenTableSort, LumenTableSortMode, nextLumenTableSort, sortLumenTableRows, toggleLumenTableRow, toggleLumenTableVisibleRows, validateLumenTable } from './Table'

@Component
export struct LumenDataTable {
  @Prop @Require label: string
  @Prop columns: LumenTableColumn[] = []
  @Prop rows: LumenTableRow[] = []
  @Prop sort: LumenTableSort | null = null
  @Prop sortMode: LumenTableSortMode = 'client'
  @Prop locale: string = ''
  @Prop selectedIds: string[] = []
  @Prop selectable: boolean = false
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop loading: boolean = false
  @Prop errorMessage: string = ''
  @Prop labels: LumenDataLabels = new LumenDataLabels()
  onSortChange: (sort: LumenTableSort | null) => void = (_sort: LumenTableSort | null): void => {}
  onSelectionChange: (ids: string[]) => void = (_ids: string[]): void => {}

  private available(): boolean {
    return !this.loading && this.errorMessage.length === 0 && this.columns.length > 0 && validateLumenTable(this.columns, this.rows)
  }

  private sortedRows(): LumenTableRow[] {
    return sortLumenTableRows(this.rows, this.columns, this.sort, this.sortMode, this.locale || undefined).slice()
  }

  private allSelected(): boolean {
    const available = this.rows.filter((row: LumenTableRow) => !row.disabled)
    return available.length > 0 && available.every((row: LumenTableRow) => this.selectedIds.includes(row.id))
  }

  build() {
    Column({ space: LumenSpacing.sm }) {
      LumenText({ text: this.label, variant: LumenTextVariant.Label })
      if (!this.available()) {
        LumenText({ text: this.loading ? this.labels.loading : (this.errorMessage || this.labels.invalid) })
      } else {
        Flex({ wrap: FlexWrap.Wrap }) {
          ForEach(this.columns.filter((column: LumenTableColumn) => column.sortable), (column: LumenTableColumn) => {
            LumenButton({
              label: this.labels.formatSort(column.label, this.sort?.key === column.key ? this.sort.direction : ''),
              intent: LumenButtonIntent.Quiet,
              isDisabled: this.isDisabled,
              onPress: () => { if (this.available() && !this.isDisabled) this.onSortChange(nextLumenTableSort(this.sort, column.key)) }
            })
          }, (column: LumenTableColumn) => column.key)
        }
        if (this.selectable && this.rows.length > 0) {
          LumenCheckbox({
            label: this.labels.selectAll, checked: this.allSelected(),
            isDisabled: this.isDisabled || this.readOnly || this.rows.every((row: LumenTableRow) => row.disabled),
            onCheckedChange: (_checked: boolean) => {
              if (this.available() && !this.isDisabled && !this.readOnly) {
                this.onSelectionChange(Array.from(toggleLumenTableVisibleRows(new Set(this.selectedIds), this.rows)))
              }
            }
          })
        }
        if (this.rows.length === 0) { LumenText({ text: this.labels.empty }) }
        ForEach(this.sortedRows(), (row: LumenTableRow) => {
          Column({ space: LumenSpacing.xs }) {
            if (this.selectable) {
              LumenCheckbox({
                label: this.labels.formatSelect(row.label), checked: this.selectedIds.includes(row.id),
                isDisabled: this.isDisabled || this.readOnly || row.disabled === true,
                onCheckedChange: (_checked: boolean) => {
                  if (this.available() && !this.isDisabled && !this.readOnly) {
                    const current = this.rows.find((candidate: LumenTableRow) => candidate.id === row.id)
                    if (current !== undefined && !current.disabled) this.onSelectionChange(Array.from(toggleLumenTableRow(new Set(this.selectedIds), current)))
                  }
                }
              })
            }
            LumenTable({ label: row.label, columns: this.columns, rows: [row], labels: this.labels })
          }
          .width('100%')
        }, (row: LumenTableRow) => row.id)
      }
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }
}
