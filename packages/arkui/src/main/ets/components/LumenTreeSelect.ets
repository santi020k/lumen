import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenDataLabels, LumenTreeSelection } from './Data'
import { LumenTreeNode } from './Tree'
import { LumenTreeSelectModel } from './TreeSelect'
import { LumenTree } from './LumenTree'
import { LumenText } from './LumenText'
import { LumenButton } from './LumenButton'
import { LumenButtonIntent } from './Styles'

@Component
export struct LumenTreeSelect {
  @Prop @Require label: string
  @Prop nodes: LumenTreeNode[] = []
  @Prop value: string | null = null
  @Prop expandedIds: string[] = []
  @Prop placeholder: string = ''
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop loading: boolean = false
  @Prop errorMessage: string = ''
  @Prop clearable: boolean = false
  @Prop labels: LumenDataLabels = new LumenDataLabels()
  onValueChange: (value: string | null) => void = (_value: string | null): void => {}
  onExpandedChange: (ids: string[]) => void = (_ids: string[]): void => {}

  build() {
    Column({ space: LumenSpacing.sm }) {
      LumenText({ text: new LumenTreeSelectModel(this.nodes).selectionLabel(this.value, this.placeholder, this.labels.unknown) })
      LumenTree({ label: this.label, nodes: this.nodes, expandedIds: this.expandedIds,
        selectedIds: this.value === null ? [] : [this.value], selection: LumenTreeSelection.Single,
        isDisabled: this.isDisabled, readOnly: this.readOnly, loading: this.loading, errorMessage: this.errorMessage, labels: this.labels,
        onExpandedChange: (ids: string[]) => this.onExpandedChange(ids),
        onSelectionChange: (ids: string[]) => {
          const id = ids[0]
          const model = new LumenTreeSelectModel(this.nodes)
          if (id !== undefined && !this.isDisabled && !this.readOnly && !this.loading && !this.errorMessage && model.canSelect(id) && id !== this.value) this.onValueChange(id)
        }
      })
      if (this.clearable && this.value !== null) {
        LumenButton({ label: this.labels.clear, intent: LumenButtonIntent.Quiet,
          isDisabled: this.isDisabled || this.readOnly || this.loading || this.errorMessage.length > 0,
          onPress: () => { if (!this.isDisabled && !this.readOnly && !this.loading && !this.errorMessage) this.onValueChange(null) }
        })
      }
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }
}
