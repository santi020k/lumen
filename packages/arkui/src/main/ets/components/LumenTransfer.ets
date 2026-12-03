import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenDataLabels } from './Data'
import { LumenTransferItem, LumenTransferValue, LumenTransferSide, lumenTransferLists, toggleLumenTransferItem, moveLumenTransferItems } from './Transfer'
import { LumenButton } from './LumenButton'
import { LumenCheckbox } from './LumenCheckbox'
import { LumenText } from './LumenText'
import { LumenButtonIntent, LumenTextVariant } from './Styles'

@Component
export struct LumenTransfer {
  @Prop @Require label: string
  @Prop items: LumenTransferItem[] = []
  @Prop value: LumenTransferValue = { selectedIds: [], checkedIds: [] }
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop loading: boolean = false
  @Prop errorMessage: string = ''
  @Prop labels: LumenDataLabels = new LumenDataLabels()
  onValueChange: (value: LumenTransferValue) => void = (_value: LumenTransferValue): void => {}

  private ready(): boolean { return !this.loading && !this.errorMessage && lumenTransferLists(this.items, this.value) !== null }
  private editable(): boolean { return this.ready() && !this.isDisabled && !this.readOnly }
  private sideItems(side: LumenTransferSide): LumenTransferItem[] {
    const lists = lumenTransferLists(this.items, this.value)
    if (lists === null) return []
    return (side === 'source' ? lists.source : lists.target).slice()
  }
  private move(side: LumenTransferSide): void {
    if (!this.editable()) return
    const next = moveLumenTransferItems(this.items, this.value, side)
    if (next !== null) this.onValueChange(next)
  }

  @Builder
  private list(side: LumenTransferSide, title: string) {
    Column({ space: LumenSpacing.sm }) {
      LumenText({ text: title, variant: LumenTextVariant.Label })
      if (this.sideItems(side).length === 0) { LumenText({ text: this.labels.empty }) }
      ForEach(this.sideItems(side), (item: LumenTransferItem) => {
        LumenCheckbox({ label: item.label, description: item.detail ?? '', checked: this.value.checkedIds.includes(item.id),
          isDisabled: this.isDisabled || this.readOnly || item.disabled === true,
          onCheckedChange: (checked: boolean) => {
            if (this.editable()) {
              const next = toggleLumenTransferItem(this.items, this.value, item.id, checked)
              if (next !== null) this.onValueChange(next)
            }
          }
        })
      }, (item: LumenTransferItem) => item.id)
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }

  build() {
    Column({ space: LumenSpacing.sm }) {
      LumenText({ text: this.label, variant: LumenTextVariant.Label })
      if (!this.ready()) {
        LumenText({ text: this.loading ? this.labels.loading : (this.errorMessage || this.labels.invalid) })
      } else {
        this.list('source', this.labels.source)
        LumenButton({ label: this.labels.moveToTarget, intent: LumenButtonIntent.Secondary,
          isDisabled: !this.editable() || moveLumenTransferItems(this.items, this.value, 'target') === null,
          onPress: () => this.move('target')
        })
        this.list('target', this.labels.target)
        LumenButton({ label: this.labels.moveToSource, intent: LumenButtonIntent.Secondary,
          isDisabled: !this.editable() || moveLumenTransferItems(this.items, this.value, 'source') === null,
          onPress: () => this.move('source')
        })
      }
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }
}
