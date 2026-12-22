// cspell:words subheadline
#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public struct LumenKanbanColumn<CardContent: View>: View {
    @Binding private var column: LumenKanbanColumnData
    @Environment(\.isEnabled) private var enabled
    private let readOnly: Bool
    private let loading: Bool
    private let error: String?
    private let onMove: ((LumenKanbanMoveDetail) -> Void)?
    private let onAdd: (() -> Void)?
    private let onCardPress: ((String) -> Void)?
    private let addLabel: String
    private let loadingLabel: String
    private let emptyLabel: String
    private let invalidLabel: String
    private let formatCount: (Int, Int?) -> String
    private let formatMove: (String, Int) -> String
    private let formatOpen: (String) -> String
    private let cardContent: (LumenKanbanCard) -> CardContent

    public init(column: Binding<LumenKanbanColumnData>, readOnly: Bool = false,
                loading: Bool = false, error: String? = nil, onAdd: (() -> Void)? = nil,
                onCardPress: ((String) -> Void)? = nil, addLabel: String = "Add card",
                loadingLabel: String = "Loading", emptyLabel: String = "No cards",
                invalidLabel: String = "Invalid column data",
                formatCount: @escaping (Int, Int?) -> String = { count, capacity in capacity.map { "\(count) of \($0) cards" } ?? "\(count) cards" },
                formatMove: @escaping (String, Int) -> String = { "Move \($0) to position \($1)" },
                formatOpen: @escaping (String) -> String = { "Open \($0)" },
                onMove: ((LumenKanbanMoveDetail) -> Void)? = nil,
                @ViewBuilder cardContent: @escaping (LumenKanbanCard) -> CardContent) {
        _column = column; self.readOnly = readOnly; self.loading = loading; self.error = error
        self.onAdd = onAdd; self.onCardPress = onCardPress; self.addLabel = addLabel
        self.loadingLabel = loadingLabel; self.emptyLabel = emptyLabel; self.invalidLabel = invalidLabel
        self.formatCount = formatCount; self.formatMove = formatMove; self.formatOpen = formatOpen
        self.cardContent = cardContent; self.onMove = onMove
    }
    private var interactive: Bool { enabled && !readOnly && !column.disabled && !loading && error == nil }
    private var model: LumenKanbanModel { LumenKanbanModel(columns: [column]) }
    private func move(_ id: String, index: Int, input: LumenKanbanMoveInput) -> Bool {
        guard interactive, let result = model.movingWithDetail(id, toColumnId: column.id, toIndex: index, input: input),
              let next = result.columns.first else { return false }
        column = next
        onMove?(result.detail)
        return true
    }
    public var body: some View {
        let showsCount = !loading && error == nil && model.valid
        VStack(alignment: .leading, spacing: LumenKanbanChrome.cardSpacing) {
            LumenKanbanColumnHeader(title: column.label,
                                    count: showsCount ? formatCount(column.cards.count, column.capacity) : nil)
            if loading { LumenText(.verbatim(loadingLabel)) }
            else if let error { LumenText(.verbatim(error)) }
            else if !model.valid { LumenText(.verbatim(invalidLabel)) }
            else {
                if column.cards.isEmpty { LumenKanbanEmptyText(text: emptyLabel) }
                ForEach(Array(column.cards.enumerated()), id: \.element.id) { index, card in
                    VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                        if interactive && !card.disabled {
                            LumenKanbanCardView(meta: card.meta, showsGrip: true) { cardContent(card) }.draggable(card.id)
                        } else { LumenKanbanCardView(meta: card.meta) { cardContent(card) } }
                        cardControls(card, at: index)
                    }.dropDestination(for: String.self) { ids, _ in
                        guard ids.count == 1, let id = ids.first else { return false }
                        let current = column.cards.firstIndex(where: { $0.id == id })
                        return move(id, index: current.map { $0 < index ? index - 1 : index } ?? index, input: .pointer)
                    }
                }
                if let onAdd {
                    LumenButton(intent: .quiet, size: .sm,
                                disabled: !interactive || column.capacity.map { column.cards.count >= $0 } == true,
                                action: { if interactive && column.capacity.map({ column.cards.count < $0 }) != false { onAdd() } }) {
                        HStack(spacing: LumenSpacing.xs) {
                            LumenGlyph(.plus, size: LumenQuietControlMetrics.ghostGlyphSize, relativeTo: .callout)
                            Text(addLabel)
                        }
                    }
                }
            }
        }
        .modifier(LumenKanbanColumnSurface(width: nil))
        .accessibilityElement(children: .contain).accessibilityLabel(Text(column.label))
        .dropDestination(for: String.self) { ids, _ in
            guard ids.count == 1, let id = ids.first else { return false }
            return move(id, index: column.cards.filter { $0.id != id }.count, input: .pointer)
        }
    }
    /// The open action stays a labelled quiet button; moves become quiet chevrons with their names.
    private func cardControls(_ card: LumenKanbanCard, at index: Int) -> some View {
        LumenFlowLayout(spacing: 0) {
            if let onCardPress {
                LumenButton(intent: .quiet, size: .sm, disabled: column.disabled || card.disabled, action: {
                    if enabled && !column.disabled && !card.disabled { onCardPress(card.id) }
                }) { Text(formatOpen(card.label)) }
            }
            ForEach([index - 1, index + 1].filter { column.cards.indices.contains($0) }, id: \.self) { position in
                let moveLabel = formatMove(card.label, position + 1)
                LumenGhostIconButton(icon: LumenKanbanMoveIcon.resolve(sourceColumn: 0, targetColumn: 0,
                                                                       sourceIndex: index, position: position),
                                     label: moveLabel) {
                    _ = move(card.id, index: position, input: .keyboard)
                }
                .disabled(!interactive || model.moving(card.id, toColumnId: column.id, toIndex: position) == nil)
                .lumenPointerHelp(moveLabel)
            }
        }
    }
}
public extension LumenKanbanColumn where CardContent == Text {
    init(column: Binding<LumenKanbanColumnData>, readOnly: Bool = false, loading: Bool = false,
         error: String? = nil, onAdd: (() -> Void)? = nil, onCardPress: ((String) -> Void)? = nil,
         addLabel: String = "Add card", loadingLabel: String = "Loading", emptyLabel: String = "No cards",
         invalidLabel: String = "Invalid column data",
         formatCount: @escaping (Int, Int?) -> String = { count, capacity in capacity.map { "\(count) of \($0) cards" } ?? "\(count) cards" },
         formatMove: @escaping (String, Int) -> String = { "Move \($0) to position \($1)" },
         formatOpen: @escaping (String) -> String = { "Open \($0)" },
         onMove: ((LumenKanbanMoveDetail) -> Void)? = nil) {
        self.init(column: column, readOnly: readOnly, loading: loading, error: error, onAdd: onAdd,
                  onCardPress: onCardPress, addLabel: addLabel, loadingLabel: loadingLabel,
                  emptyLabel: emptyLabel, invalidLabel: invalidLabel, formatCount: formatCount,
                  formatMove: formatMove, formatOpen: formatOpen, onMove: onMove, cardContent: { Text($0.label) })
    }
}

/// Kanban visuals from `.ui-kanban`: quiet muted columns with no frame, so the cards inside are the
/// only bordered layer. Cards use the shared card surface at the large radius with small depth.
struct LumenKanbanChrome: Equatable {
    let columnFill: Color
    let columnRadius: CGFloat
    let card: LumenCardSurface
    let cardRadius: CGFloat
    let cardTitle: Color

    /// `--ui-kanban-gap: 0.875rem`.
    static let boardSpacing: CGFloat = 14
    static let boardColumnWidth: CGFloat = 272
    static let columnMinHeight: CGFloat = 88
    static let columnPadding: CGFloat = 12
    /// Space between a column's header and cards.
    static let cardSpacing: CGFloat = 8
    /// Column headings: `0.8125rem` semibold, inset `0.25rem`.
    static let headerSize: CGFloat = 13
    static let headerInset: CGFloat = 4
    /// `--ui-card-padding: 0.75rem 0.875rem`.
    static let cardVerticalPadding: CGFloat = 12
    static let cardHorizontalPadding: CGFloat = 14
    /// Card text: `0.875rem` medium on a `1.25rem` line.
    static let cardTitleSize: CGFloat = 14
    static let cardTitleLineHeight: CGFloat = 20
    /// The drag handle glyph.
    static let gripSize: CGFloat = 16

    static func resolve(theme: LumenTheme, increasedContrast: Bool) -> Self {
        Self(columnFill: theme.colors.surfaceMuted, columnRadius: theme.surfaceRadius(.lg),
             card: LumenCardSurface.resolve(theme: theme, variant: .default, increasedContrast: increasedContrast),
             cardRadius: theme.surfaceRadius(.lg), cardTitle: theme.colors.ink)
    }
}

/// The glyph for a visible kanban move: up or down within a column, left or right toward an adjacent
/// column, and doubled chevrons toward columns further away. Callers mirror left and right glyphs in
/// right-to-left layouts, where the board's columns also reverse.
enum LumenKanbanMoveIcon {
    static func resolve(sourceColumn: Int, targetColumn: Int, sourceIndex: Int, position: Int) -> LumenIconSource {
        guard targetColumn != sourceColumn else { return position < sourceIndex ? .chevronUp : .chevronDown }
        switch targetColumn - sourceColumn {
        case ..<(-1): return .chevronsLeft
        case -1: return .chevronLeft
        case 1: return .chevronRight
        default: return .chevronsRight
        }
    }
}

/// A column's quiet muted fill and padding. A nil width lets a standalone column fill its container.
struct LumenKanbanColumnSurface: ViewModifier {
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme
    let width: CGFloat?

    func body(content: Content) -> some View {
        let chrome = LumenKanbanChrome.resolve(theme: theme, increasedContrast: contrast == .increased)
        content
            .padding(LumenKanbanChrome.columnPadding)
            .frame(width: width, alignment: .leading)
            .frame(maxWidth: width == nil ? .infinity : nil, minHeight: LumenKanbanChrome.columnMinHeight,
                   alignment: .topLeading)
            .background {
                RoundedRectangle(cornerRadius: chrome.columnRadius, style: .continuous).fill(chrome.columnFill)
            }
    }
}

/// A column title with its count pill.
struct LumenKanbanColumnHeader: View {
    @Environment(\.lumenTheme) private var theme
    let title: String
    let count: String?

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: LumenSpacing.sm) {
            Text(verbatim: title)
                .lumenFont(size: LumenKanbanChrome.headerSize, weight: .semibold, relativeTo: .footnote)
                .foregroundStyle(theme.colors.ink)
                .accessibilityAddTraits(.isHeader)
            if let count { LumenCountPill(text: count) }
        }
        .padding(.horizontal, LumenKanbanChrome.headerInset)
        .padding(.bottom, LumenSpacing.xs)
    }
}

/// A column's empty message in muted caption text.
struct LumenKanbanEmptyText: View {
    let text: String

    var body: some View {
        LumenText(.verbatim(text), variant: .caption, tone: .muted)
            .padding(.horizontal, LumenKanbanChrome.headerInset)
    }
}

/// A kanban card: the shared card surface at the large radius with `0.75rem 0.875rem` padding and
/// small depth. Card text defaults to the 14-point medium ink title; host content may restyle it.
/// A draggable card shows the web drag handle, a muted `grip-vertical` glyph in its top trailing
/// corner; the glyph is decorative because the labelled move buttons carry the accessible moves.
struct LumenKanbanCardView<Content: View>: View {
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.lumenTheme) private var theme
    let meta: String?
    var showsGrip = false
    @ViewBuilder let content: () -> Content

    var body: some View {
        let chrome = LumenKanbanChrome.resolve(theme: theme, increasedContrast: contrast == .increased)
        let shape = RoundedRectangle(cornerRadius: chrome.cardRadius, style: .continuous)
        HStack(alignment: .top, spacing: LumenSpacing.sm) {
            VStack(alignment: .leading, spacing: LumenSpacing.xs) {
                content()
                    .lumenFont(size: LumenKanbanChrome.cardTitleSize, weight: .medium, relativeTo: .subheadline)
                    .foregroundStyle(chrome.cardTitle)
                if let meta {
                    Text(verbatim: meta)
                        .lumenFont(size: 12, relativeTo: .caption)
                        .foregroundStyle(theme.colors.inkMuted)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            if showsGrip {
                LumenGlyph(.gripVertical, size: LumenKanbanChrome.gripSize, relativeTo: .subheadline, color: theme.colors.inkMuted)
                    .frame(height: LumenKanbanChrome.cardTitleLineHeight)
            }
        }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.vertical, LumenKanbanChrome.cardVerticalPadding)
            .padding(.horizontal, LumenKanbanChrome.cardHorizontalPadding)
            .background(shape.fill(chrome.card.fill))
            .clipShape(shape)
            .overlay { shape.strokeBorder(chrome.card.border, lineWidth: theme.appearance.borderWidth) }
            .modifier(LumenElevationEffect(cornerRadius: chrome.cardRadius, shadowFill: chrome.card.fill))
    }
}
#endif
