#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public struct LumenKanbanBoard<CardContent: View>: View {
    @Binding private var columns: [LumenKanbanColumnData]
    @Environment(\.isEnabled) private var enabled
    @Environment(\.lumenTheme) private var theme
    private let onMove: ((LumenKanbanMoveDetail) -> Void)?
    private let label: String
    private let readOnly: Bool
    private let loading: Bool
    private let error: String?
    private let loadingLabel: String
    private let emptyLabel: String
    private let invalidLabel: String
    private let formatMove: (String, String, Int) -> String
    private let cardContent: (LumenKanbanCard) -> CardContent

    public init(_ label: String, columns: Binding<[LumenKanbanColumnData]>, readOnly: Bool = false,
                loading: Bool = false, error: String? = nil, loadingLabel: String = "Loading",
                emptyLabel: String = "No cards", invalidLabel: String = "Invalid board data",
                formatMove: @escaping (String, String, Int) -> String = { "Move \($0) to \($1), position \($2)" },
                onMove: ((LumenKanbanMoveDetail) -> Void)? = nil,
                @ViewBuilder cardContent: @escaping (LumenKanbanCard) -> CardContent) {
        self.label = label; _columns = columns; self.readOnly = readOnly; self.loading = loading; self.error = error
        self.loadingLabel = loadingLabel; self.emptyLabel = emptyLabel; self.invalidLabel = invalidLabel
        self.formatMove = formatMove; self.cardContent = cardContent; self.onMove = onMove
    }
    private var interactive: Bool { enabled && !readOnly && !loading && error == nil }
    private var model: LumenKanbanModel { LumenKanbanModel(columns: columns) }
    private func move(_ cardId: String, to targetId: String, index: Int, input: LumenKanbanMoveInput) -> Bool {
        guard interactive,
              let next = model.movingWithDetail(cardId, toColumnId: targetId, toIndex: index, input: input) else { return false }
        columns = next.columns
        onMove?(next.detail)
        return true
    }
    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            Text(verbatim: label)
                .font(theme.font(.headline, weight: .semibold))
                .foregroundStyle(theme.colors.ink)
                .accessibilityAddTraits(.isHeader)
            if loading { LumenText(.verbatim(loadingLabel)) }
            else if let error { LumenText(.verbatim(error)) }
            else if !model.valid { LumenText(.verbatim(invalidLabel)) }
            else if columns.isEmpty { LumenText(.verbatim(emptyLabel)) }
            else {
                ScrollView(.horizontal) {
                    HStack(alignment: .top, spacing: LumenKanbanChrome.boardSpacing) {
                        ForEach(Array(columns.enumerated()), id: \.element.id) { columnIndex, column in
                            columnView(column, at: columnIndex)
                        }
                    }
                }
            }
        }.accessibilityElement(children: .contain).accessibilityLabel(Text(label))
    }
    private func columnView(_ column: LumenKanbanColumnData, at columnIndex: Int) -> some View {
        VStack(alignment: .leading, spacing: LumenKanbanChrome.cardSpacing) {
            // The title and its card count read as one heading.
            LumenKanbanColumnHeader(title: column.label, count: column.cards.count.formatted())
                .accessibilityElement(children: .combine)
                .accessibilityAddTraits(.isHeader)
            if column.cards.isEmpty { LumenKanbanEmptyText(text: emptyLabel) }
            ForEach(Array(column.cards.enumerated()), id: \.element.id) { index, card in
                VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                    if interactive && !column.disabled && !card.disabled {
                        LumenKanbanCardView(meta: card.meta, showsGrip: true) { cardContent(card) }.draggable(card.id)
                    } else { LumenKanbanCardView(meta: card.meta) { cardContent(card) } }
                    moveControls(card, at: index, in: column, columnIndex: columnIndex)
                }.dropDestination(for: String.self) { ids, _ in
                    guard ids.count == 1, let id = ids.first else { return false }
                    let currentIndex = column.cards.firstIndex(where: { $0.id == id })
                    return move(id, to: column.id, index: currentIndex.map { $0 < index ? index - 1 : index } ?? index,
                                input: .pointer)
                }
            }
        }
        .modifier(LumenKanbanColumnSurface(width: LumenKanbanChrome.boardColumnWidth))
        .dropDestination(for: String.self) { ids, _ in
            guard ids.count == 1, let id = ids.first else { return false }
            let count = column.cards.filter { $0.id != id }.count
            return move(id, to: column.id, index: count, input: .pointer)
        }
    }
    /// Every move stays a visible, labelled control: quiet chevrons up and down within the column,
    /// and left or right toward other columns, doubled for columns further away.
    private func moveControls(_ card: LumenKanbanCard, at index: Int, in column: LumenKanbanColumnData,
                              columnIndex: Int) -> some View {
        LumenFlowLayout(spacing: 0) {
            ForEach(Array(columns.enumerated()), id: \.element.id) { targetIndex, target in
                let positions = target.id == column.id
                    ? [index - 1, index + 1].filter { column.cards.indices.contains($0) } : [target.cards.count]
                ForEach(positions, id: \.self) { position in
                    moveButton(card, to: target, position: position,
                               icon: LumenKanbanMoveIcon.resolve(sourceColumn: columnIndex, targetColumn: targetIndex,
                                                                 sourceIndex: index, position: position))
                }
            }
        }
    }
    private func moveButton(_ card: LumenKanbanCard, to target: LumenKanbanColumnData, position: Int,
                            icon: LumenIconSource) -> some View {
        let moveLabel = formatMove(card.label, target.label, position + 1)
        return LumenGhostIconButton(icon: icon, label: moveLabel, mirrorsInRightToLeft: true) {
            _ = move(card.id, to: target.id, index: position, input: .keyboard)
        }
        .disabled(!interactive || model.moving(card.id, toColumnId: target.id, toIndex: position) == nil)
        .lumenPointerHelp(moveLabel)
    }
}
public extension LumenKanbanBoard where CardContent == Text {
    init(_ label: String, columns: Binding<[LumenKanbanColumnData]>, readOnly: Bool = false,
         loading: Bool = false, error: String? = nil, loadingLabel: String = "Loading",
         emptyLabel: String = "No cards", invalidLabel: String = "Invalid board data",
         formatMove: @escaping (String, String, Int) -> String = { "Move \($0) to \($1), position \($2)" },
         onMove: ((LumenKanbanMoveDetail) -> Void)? = nil) {
        self.init(label, columns: columns, readOnly: readOnly, loading: loading, error: error,
                  loadingLabel: loadingLabel, emptyLabel: emptyLabel, invalidLabel: invalidLabel,
                  formatMove: formatMove, onMove: onMove, cardContent: { Text($0.label) })
    }
}
#endif
