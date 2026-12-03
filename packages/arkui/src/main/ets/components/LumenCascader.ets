import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenDataLabels } from './Data'
import { LumenTreeNode, LumenTreeRow } from './Tree'
import { LumenCascaderModel } from './Cascader'
import { LumenButton } from './LumenButton'
import { LumenText } from './LumenText'
import { LumenButtonIntent, LumenTextVariant } from './Styles'

@Component
export struct LumenCascader {
  @Prop @Require label: string
  @Prop nodes: LumenTreeNode[] = []
  @Prop selectedPath: string[] = []
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop loading: boolean = false
  @Prop errorMessage: string = ''
  @Prop labels: LumenDataLabels = new LumenDataLabels()
  @State private parentId: string | null = null
  onSelectionChange: (ids: string[]) => void = (_ids: string[]): void => {}

  private ready(): boolean { return !this.loading && !this.errorMessage && new LumenCascaderModel(this.nodes).tree.valid }
  private parent(): string | null {
    const model = new LumenCascaderModel(this.nodes)
    return this.parentId !== null && model.tree.node(this.parentId) !== undefined && !model.tree.isDisabled(this.parentId) ? this.parentId : null
  }
  private children(): LumenTreeRow[] {
    const tree = new LumenCascaderModel(this.nodes).tree
    return tree.childrenOf(this.parent()).map((node: LumenTreeNode): LumenTreeRow => ({
      node, depth: 0, hasChildren: tree.childrenOf(node.id).length > 0, disabled: tree.isDisabled(node.id)
    }))
  }
  private selectionLabel(): string {
    const model = new LumenCascaderModel(this.nodes)
    if (!model.isPathValid(this.selectedPath)) return this.labels.unknown
    return this.selectedPath.map((id: string) => model.tree.node(id)?.label ?? this.labels.unknown).join(' / ')
  }
  private activate(id: string): void {
    const model = new LumenCascaderModel(this.nodes)
    if (!this.ready() || this.isDisabled || model.tree.isDisabled(id)) return
    if (model.tree.childrenOf(id).length > 0) this.parentId = id
    else if (!this.readOnly && model.canSelect(id) && this.selectedPath[this.selectedPath.length - 1] !== id) this.onSelectionChange(model.selecting(id, this.selectedPath).slice())
  }

  build() {
    Column({ space: LumenSpacing.sm }) {
      LumenText({ text: this.label, variant: LumenTextVariant.Label })
      if (!this.ready()) {
        LumenText({ text: this.loading ? this.labels.loading : (this.errorMessage || this.labels.invalid) })
      } else {
        if (this.selectedPath.length > 0) { LumenText({ text: this.selectionLabel() }) }
        if (this.parent() !== null) {
          LumenButton({ label: this.labels.back, intent: LumenButtonIntent.Quiet, isDisabled: this.isDisabled,
            onPress: () => {
              const parent = this.parent()
              if (!this.isDisabled && this.ready() && parent !== null) this.parentId = new LumenCascaderModel(this.nodes).tree.node(parent)?.parentId ?? null
            }
          })
        }
        if (this.children().length === 0) { LumenText({ text: this.labels.empty }) }
        ForEach(this.children(), (row: LumenTreeRow) => {
          LumenButton({ label: row.node.label, intent: this.selectedPath[this.selectedPath.length - 1] === row.node.id ? LumenButtonIntent.Secondary : LumenButtonIntent.Quiet,
            isDisabled: this.isDisabled || row.disabled || (!row.hasChildren && (this.readOnly || row.node.selectable === false)),
            onPress: () => this.activate(row.node.id)
          })
        }, (row: LumenTreeRow) => row.node.id)
      }
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }
}
