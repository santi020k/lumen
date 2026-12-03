import { LumenDataLabels } from './Data'
import { LumenKanbanColumnData, LumenKanbanCard, LumenKanbanMove } from './Kanban'
import { LumenKanbanBoard } from './LumenKanbanBoard'

@Component
export struct LumenKanbanColumn {
  @Prop @Require column: LumenKanbanColumnData
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop loading: boolean = false
  @Prop errorMessage: string = ''
  @Prop labels: LumenDataLabels = new LumenDataLabels()
  onColumnChange: (column: LumenKanbanColumnData) => void = (_column: LumenKanbanColumnData): void => {}
  onMove?: (detail: LumenKanbanMove) => void
  onCardPress?: (card: LumenKanbanCard) => void

  build() {
    LumenKanbanBoard({ label: this.column.label, columns: [this.column], isDisabled: this.isDisabled,
      readOnly: this.readOnly, loading: this.loading, errorMessage: this.errorMessage, labels: this.labels,
      onCardPress: this.onCardPress, onMove: this.onMove,
      onColumnsChange: (columns: LumenKanbanColumnData[]) => {
        const column = columns[0]
        if (column !== undefined && column.id === this.column.id) this.onColumnChange(column)
      }
    })
  }
}
