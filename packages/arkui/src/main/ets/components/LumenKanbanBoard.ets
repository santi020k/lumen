import { LumenSpacing, LumenRadius } from '../tokens/Tokens.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenDataLabels } from './Data'
import { LumenKanbanModel, LumenKanbanMove, LumenKanbanColumnData, LumenKanbanCard } from './Kanban'
import { LumenButton } from './LumenButton'
import { LumenText } from './LumenText'
import { LumenButtonIntent, LumenTextVariant, LumenTextTone } from './Styles'

@Component
export struct LumenKanbanBoard {
  @Prop @Require label: string
  @Prop @Watch('columnsChanged') columns: LumenKanbanColumnData[] = []
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop loading: boolean = false
  @Prop errorMessage: string = ''
  @Prop labels: LumenDataLabels = new LumenDataLabels()
  onColumnsChange: (columns: LumenKanbanColumnData[]) => void = (_columns: LumenKanbanColumnData[]): void => {}
  onMove?: (detail: LumenKanbanMove) => void
  onCardPress?: (card: LumenKanbanCard) => void
  @State private model: LumenKanbanModel = new LumenKanbanModel([])
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  aboutToAppear(): void { this.columnsChanged() }
  private columnsChanged(): void { this.model = new LumenKanbanModel(this.columns) }
  private ready(): boolean { return !this.loading && !this.errorMessage && this.model.valid }
  private editable(): boolean { return this.ready() && !this.isDisabled && !this.readOnly }
  private canMove(id: string, column: string, index: number): boolean {
    return this.editable() && this.model.canMove(id, column, index)
  }
  private move(id: string, column: string, index: number): void {
    if (!this.editable()) return
    const model = new LumenKanbanModel(this.columns)
    const next = model.moving(id, column, index)
    const detail = model.moveDetail(id, column, index)
    if (next !== null && detail !== null) {
      this.onColumnsChange(next.slice())
      this.onMove?.(detail)
    }
  }
  private press(id: string): void {
    if (!this.ready() || this.isDisabled) return
    for (const column of this.columns) {
      const card = column.cards.find((item: LumenKanbanCard) => item.id === id)
      if (card !== undefined && !card.disabled && !column.disabled) { this.onCardPress?.(card); return }
    }
  }

  build() {
    Column({ space: LumenSpacing.md }) {
      LumenText({ text: this.label, variant: LumenTextVariant.Label })
      if (!this.ready()) {
        LumenText({ text: this.loading ? this.labels.loading : (this.errorMessage || this.labels.invalid) })
      } else if (this.columns.length === 0) {
        LumenText({ text: this.labels.empty })
      } else {
        ForEach(this.columns, (column: LumenKanbanColumnData) => {
          Column({ space: LumenSpacing.sm }) {
            LumenText({ text: column.label, variant: LumenTextVariant.Label })
            if (column.cards.length === 0) { LumenText({ text: this.labels.empty }) }
            ForEach(column.cards.slice(), (card: LumenKanbanCard, index: number) => {
              Column({ space: LumenSpacing.sm }) {
                if (this.onCardPress !== undefined) {
                  LumenButton({ label: card.label, intent: LumenButtonIntent.Quiet,
                    isDisabled: this.isDisabled || column.disabled === true || card.disabled === true,
                    onPress: () => this.press(card.id)
                  })
                } else { LumenText({ text: card.label, variant: LumenTextVariant.Label }) }
                if (card.meta !== undefined) { LumenText({ text: card.meta, variant: LumenTextVariant.Caption, tone: LumenTextTone.Soft }) }
                if (!this.readOnly) {
                  Flex({ wrap: FlexWrap.Wrap }) {
                    LumenButton({ label: this.labels.moveUp, intent: LumenButtonIntent.Quiet,
                      isDisabled: !this.canMove(card.id, column.id, index - 1), onPress: () => this.move(card.id, column.id, index - 1)
                    })
                    LumenButton({ label: this.labels.moveDown, intent: LumenButtonIntent.Quiet,
                      isDisabled: !this.canMove(card.id, column.id, index + 1), onPress: () => this.move(card.id, column.id, index + 1)
                    })
                  }
                  ForEach(this.columns.filter((target: LumenKanbanColumnData) => target.id !== column.id), (target: LumenKanbanColumnData) => {
                    LumenButton({ label: this.labels.formatMove(card.label, target.label), intent: LumenButtonIntent.Quiet,
                      isDisabled: !this.canMove(card.id, target.id, target.cards.length), onPress: () => this.move(card.id, target.id, target.cards.length)
                    })
                  }, (target: LumenKanbanColumnData) => target.id)
                }
              }
              .width('100%')
              .alignItems(HorizontalAlign.Start)
              .padding(LumenSpacing.md)
              .backgroundColor(this.lumenTheme.colors.surface)
              .borderRadius(LumenRadius.lg)
            }, (card: LumenKanbanCard) => card.id)
          }
          .width('100%')
          .alignItems(HorizontalAlign.Start)
          .padding(LumenSpacing.md)
          .backgroundColor(this.lumenTheme.colors.surfaceMuted)
          .borderRadius(LumenRadius.lg)
        }, (column: LumenKanbanColumnData) => column.id)
      }
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }
}
