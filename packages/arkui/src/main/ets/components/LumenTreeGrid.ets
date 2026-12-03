import { LengthMetrics } from '@kit.ArkUI'
import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenDataLabels } from './Data'
import { lumenTreeGridCell, LumenTreeGridModel, LumenTreeGridColumn, LumenTreeGridRecord, LumenTreeGridRow } from './TreeGrid'
import { LumenButton } from './LumenButton'
import { LumenText } from './LumenText'
import { LumenButtonIntent, LumenTextVariant, LumenTextTone } from './Styles'

@Component
export struct LumenTreeGrid {
  @Prop @Require label: string
  @Prop columns: LumenTreeGridColumn[] = []
  @Prop records: LumenTreeGridRecord[] = []
  @Prop expandedIds: string[] = []
  @Prop isDisabled: boolean = false
  @Prop loading: boolean = false
  @Prop errorMessage: string = ''
  @Prop labels: LumenDataLabels = new LumenDataLabels()
  onExpandedChange: (ids: string[]) => void = (_ids: string[]): void => {}
  private ready(): boolean { return !this.loading && !this.errorMessage && new LumenTreeGridModel(this.columns, this.records).valid }
  private rows(): LumenTreeGridRow[] { return new LumenTreeGridModel(this.columns, this.records).visibleRows(new Set(this.expandedIds)).slice() }

  build() {
    Column({ space: LumenSpacing.sm }) {
      LumenText({ text: this.label, variant: LumenTextVariant.Label })
      if (!this.ready()) {
        LumenText({ text: this.loading ? this.labels.loading : (this.errorMessage || this.labels.invalid) })
      } else if (this.records.length === 0) {
        LumenText({ text: this.labels.empty })
      } else {
        ForEach(this.rows(), (row: LumenTreeGridRow) => {
          Column({ space: LumenSpacing.sm }) {
            LumenText({ text: row.tree.node.label, variant: LumenTextVariant.Label }).accessibilityDescription(this.labels.formatDepth(row.tree.depth))
            if (row.tree.hasChildren) {
              LumenButton({ label: this.labels.formatExpand(row.tree.node.label, this.expandedIds.includes(row.tree.node.id)), intent: LumenButtonIntent.Quiet,
                isDisabled: this.isDisabled || row.tree.disabled,
                onPress: () => {
                  if (!this.isDisabled && this.ready()) this.onExpandedChange(Array.from(new LumenTreeGridModel(this.columns, this.records).togglingExpansion(row.tree.node.id, new Set(this.expandedIds))))
                }
              })
            }
            ForEach(this.columns, (column: LumenTreeGridColumn) => {
              LumenText({ text: column.label, variant: LumenTextVariant.Caption, tone: LumenTextTone.Soft })
              LumenText({ text: lumenTreeGridCell(row.record, column.key)?.text ?? this.labels.missing })
            }, (column: LumenTreeGridColumn) => column.key)
          }
          .padding({ start: LengthMetrics.vp(Math.min(row.tree.depth, 8) * LumenSpacing.md) })
          .width('100%')
          .alignItems(HorizontalAlign.Start)
        }, (row: LumenTreeGridRow) => row.tree.node.id)
      }
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }
}
