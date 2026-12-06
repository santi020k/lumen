import SwiftUI
import LumenUI

struct KanbanColumnParityExample: View {
    @State private var column = LumenKanbanColumnData(id: "todo", label: "To do", cards: [
        .init(id: "design", label: "Design mobile column", meta: "Design team · Today"), .init(id: "test", label: "Test accessible reorder")
    ], capacity: 3)
    @State private var disabled = false
    @State private var readOnly = false
    @State private var loading = false
    @State private var error = false
    @State private var opened = "No card opened"
    var body: some View {
        VStack(alignment: .leading) {
            LumenKanbanColumn(column: $column, readOnly: readOnly, loading: loading,
                error: error ? "Column unavailable" : nil,
                onAdd: { if !column.cards.contains(where: { $0.id == "review" }) { column.cards.append(.init(id: "review", label: "Review results")) } },
                onCardPress: { opened = $0 }) { card in
                    KanbanExampleCardContent(card: card)
                }.disabled(disabled)
            LumenText(.verbatim("Opened card: \(opened)"), variant: .caption, tone: .muted)
            LumenCheckbox("Disable column", isChecked: $disabled)
            LumenCheckbox("Read-only column", isChecked: $readOnly)
            LumenCheckbox("Loading", isChecked: $loading)
            LumenCheckbox("Error", isChecked: $error)
        }
    }
}
