import { LengthMetrics } from '@kit.ArkUI'
import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenDataLabels, LumenTreeSelection } from './Data'
import { LumenTreeModel, LumenTreeNode, LumenTreeRow } from './Tree'
import { LumenButton } from './LumenButton'
import { LumenCheckbox } from './LumenCheckbox'
import { LumenText } from './LumenText'
import { LumenButtonIntent, LumenControlSize, LumenTextVariant } from './Styles'
import { createLumenRadioGroupFallback, LumenSelectionKind, LumenSelectionMetrics, lumenSelectionMetrics } from './Selection'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'

@Component
export struct LumenTree {
  @Prop @Require label: string
  @Prop nodes: LumenTreeNode[] = []
  @Prop expandedIds: string[] = []
  @Prop selectedIds: string[] = []
  @Prop selection: LumenTreeSelection = LumenTreeSelection.Multiple
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop loading: boolean = false
  @Prop errorMessage: string = ''
  @Prop labels: LumenDataLabels = new LumenDataLabels()
  private group: string = createLumenRadioGroupFallback()
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  onExpandedChange: (ids: string[]) => void = (_ids: string[]): void => {}
  onSelectionChange: (ids: string[]) => void = (_ids: string[]): void => {}

  private radioMetrics(): LumenSelectionMetrics { return lumenSelectionMetrics(LumenControlSize.Md, LumenSelectionKind.Radio) }
  private ready(): boolean { return !this.loading && this.errorMessage.length === 0 && new LumenTreeModel(this.nodes).valid }
  private visible(): LumenTreeRow[] { return new LumenTreeModel(this.nodes).visibleRows(new Set(this.expandedIds)).slice() }
  private select(id: string): void {
    const model = new LumenTreeModel(this.nodes)
    const node = model.node(id)
    if (!this.ready() || this.isDisabled || this.readOnly || node === undefined || node.selectable === false || model.isDisabled(id)) return
    if (this.selection === LumenTreeSelection.Single) {
      if (this.selectedIds.length !== 1 || this.selectedIds[0] !== id) this.onSelectionChange([id])
    } else if (this.selection === LumenTreeSelection.Multiple) {
      this.onSelectionChange(Array.from(model.togglingSelection(id, new Set(this.selectedIds))))
    }
  }

  build() {
    Column({ space: LumenSpacing.sm }) {
      LumenText({ text: this.label, variant: LumenTextVariant.Label })
      if (!this.ready()) {
        LumenText({ text: this.loading ? this.labels.loading : (this.errorMessage || this.labels.invalid) })
      } else if (this.nodes.length === 0) {
        LumenText({ text: this.labels.empty })
      } else {
        ForEach(this.visible(), (row: LumenTreeRow) => {
          Column({ space: LumenSpacing.xs }) {
            if (row.hasChildren) {
              LumenButton({ label: this.labels.formatExpand(row.node.label, this.expandedIds.includes(row.node.id)), intent: LumenButtonIntent.Quiet,
                isDisabled: this.isDisabled || row.disabled,
                onPress: () => {
                  if (this.ready() && !this.isDisabled) this.onExpandedChange(Array.from(new LumenTreeModel(this.nodes).togglingExpansion(row.node.id, new Set(this.expandedIds))))
                }
              })
            }
            if (this.selection === LumenTreeSelection.Multiple && row.node.selectable !== false) {
              LumenCheckbox({ label: row.node.label, description: this.labels.formatDepth(row.depth), checked: this.selectedIds.includes(row.node.id),
                isDisabled: this.isDisabled || this.readOnly || row.disabled,
                onCheckedChange: (_checked: boolean) => this.select(row.node.id)
              })
            } else if (this.selection === LumenTreeSelection.Single && row.node.selectable !== false) {
              Row({ space: LumenSpacing.sm }) {
                Radio({ value: row.node.id, group: this.group })
                  .width(this.radioMetrics().width).height(this.radioMetrics().height)
                  .responseRegion({ x: this.radioMetrics().targetX, y: this.radioMetrics().targetY, width: this.radioMetrics().targetSize, height: this.radioMetrics().targetSize })
                  .checked(this.selectedIds.includes(row.node.id))
                  .enabled(!this.isDisabled && !this.readOnly && !row.disabled)
                  .radioStyle({ checkedBackgroundColor: this.lumenTheme.colors.brandSolid, uncheckedBorderColor: this.lumenTheme.colors.inkMuted, indicatorColor: this.lumenTheme.colors.onBrand })
                  .accessibilityText(row.node.label)
                  .accessibilityDescription(this.labels.formatDepth(row.depth))
                  .onChange((checked: boolean) => { if (checked) this.select(row.node.id) })
                LumenText({ text: row.node.label }).layoutWeight(1).accessibilityLevel('no')
              }
              .constraintSize({ minHeight: 44 })
              .width('100%')
            } else {
              LumenText({ text: row.node.label }).accessibilityDescription(this.labels.formatDepth(row.depth))
            }
          }
          .padding({ start: LengthMetrics.vp(Math.min(row.depth, 8) * LumenSpacing.md) })
          .alignItems(HorizontalAlign.Start)
          .width('100%')
        }, (row: LumenTreeRow) => row.node.id)
      }
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }
}
