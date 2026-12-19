import SwiftUI
import LumenUI

struct KanbanBoardParityExample: View {
    @State private var columns: [LumenKanbanColumnData] = [
        .init(id: "todo", label: "To do", cards: [
            .init(id: "design", label: "Design mobile board", meta: "Due today"),
            .init(id: "test", label: "Test keyboard moves")
        ]),
        .init(id: "active", label: "In progress", cards: [.init(id: "motion", label: "Menu enter animation")]),
        .init(id: "done", label: "Done", cards: [], capacity: 1)
    ]
    @State private var disabled = false
    @State private var empty = false
    @State private var readOnly = false
    @State private var loading = false
    @State private var error = false
    @State private var lastMove = "No move requested"
    var body: some View {
        VStack(alignment: .leading) {
            LumenKanbanBoard("Project board", columns: empty ? .constant([]) : $columns, readOnly: readOnly,
                             loading: loading, error: error ? "Board unavailable" : nil, onMove: { move in
                let position = move.beforeId.map { "before \($0)" } ?? "at the end"
                lastMove = "\(move.itemId): \(move.fromColumn) → \(move.toColumn), \(position) (\(move.input.rawValue))"
            }) { card in
                KanbanExampleCardContent(card: card)
            }.disabled(disabled)
            LumenCheckbox("Disable board", isChecked: $disabled)
            LumenCheckbox("Empty board", isChecked: $empty)
            LumenCheckbox("Read-only board", isChecked: $readOnly)
            LumenCheckbox("Loading", isChecked: $loading)
            LumenCheckbox("Error", isChecked: $error)
            LumenText(.verbatim(lastMove))
        }
    }
}

/// App-owned card content: the title with an optional tag badge, as the web cards pair a title with a Badge.
struct KanbanExampleCardContent: View {
    let card: LumenKanbanCard

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            Text(card.label)
            if let tag = Self.tags[card.id] { LumenBadge(.verbatim(tag)) }
        }
    }

    private static let tags = [
        "design": "Design", "test": "Accessibility", "motion": "Motion", "review": "Docs"
    ]
}
