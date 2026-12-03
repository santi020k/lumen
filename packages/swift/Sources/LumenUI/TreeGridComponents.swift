#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

/// A hierarchical table from `.ui-tree-grid`: a framed surface with a header row, a hierarchy column
/// that indents each level behind a disclosure chevron, and data cells divided by soft hairlines.
public struct LumenTreeGrid: View {
    @Binding private var expandedIds: Set<String>
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.isEnabled) private var enabled
    @Environment(\.lumenTheme) private var theme
    private let label: String
    private let columns: [LumenTreeGridColumn]
    private let model: LumenTreeGridModel
    private let readOnly: Bool
    private let loading: Bool
    private let error: String?
    private let loadingLabel: String
    private let emptyLabel: String
    private let invalidLabel: String
    private let missingCellLabel: String
    private let treeColumnLabel: String?
    private let formatDisclosure: (String, Bool) -> String
    private let formatLevel: (Int) -> String
    private let badgeTone: ((LumenTreeGridColumn, LumenTableCell) -> LumenBadgeTone?)?
    private let cellContent: ((LumenTreeGridRecord, LumenTreeGridColumn, LumenTableCell?) -> AnyView)?

    /// `treeColumnLabel` names the hierarchy column in the header row; nil leaves that header empty.
    /// `badgeTone` shows a cell as a badge of the returned tone, such as a status; nil keeps the text.
    /// `cellContent` replaces every data cell with host content and takes precedence over `badgeTone`.
    public init(_ label: String, columns: [LumenTreeGridColumn], records: [LumenTreeGridRecord],
                expandedIds: Binding<Set<String>>, readOnly: Bool = false, loading: Bool = false,
                error: String? = nil, loadingLabel: String = "Loading", emptyLabel: String = "No records",
                invalidLabel: String = "Invalid tree grid data", missingCellLabel: String = "—",
                treeColumnLabel: String? = nil,
                formatDisclosure: @escaping (String, Bool) -> String = { "\($1 ? "Collapse" : "Expand") \($0)" },
                formatLevel: @escaping (Int) -> String = { "Level \($0 + 1)" },
                badgeTone: ((LumenTreeGridColumn, LumenTableCell) -> LumenBadgeTone?)? = nil,
                cellContent: ((LumenTreeGridRecord, LumenTreeGridColumn, LumenTableCell?) -> AnyView)? = nil) {
        self.label = label; self.columns = columns; model = LumenTreeGridModel(columns: columns, records: records)
        _expandedIds = expandedIds; self.readOnly = readOnly; self.loading = loading; self.error = error
        self.loadingLabel = loadingLabel; self.emptyLabel = emptyLabel; self.invalidLabel = invalidLabel
        self.missingCellLabel = missingCellLabel; self.treeColumnLabel = treeColumnLabel
        self.formatDisclosure = formatDisclosure; self.formatLevel = formatLevel
        self.badgeTone = badgeTone; self.cellContent = cellContent
    }

    public var body: some View {
        let rows = model.visibleRows(expandedIds: expandedIds)
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            Text(verbatim: label)
                .font(theme.font(.headline, weight: .semibold))
                .foregroundStyle(theme.colors.ink)
                .accessibilityAddTraits(.isHeader)
            if loading {
                HStack(spacing: LumenSpacing.sm) {
                    ProgressView().accessibilityHidden(true)
                    statusText(loadingLabel)
                }
            } else if let error { statusText(error, emphasized: true) }
            else if !model.valid || label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                statusText(invalidLabel)
            } else if rows.isEmpty { statusText(emptyLabel) }
            else { grid(rows) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .contain).accessibilityLabel(Text(label))
    }

    private func statusText(_ text: String, emphasized: Bool = false) -> some View {
        Text(verbatim: text)
            .lumenFont(size: LumenTreeGridMetrics.bodySize, relativeTo: .subheadline)
            .foregroundStyle(emphasized ? theme.colors.ink : theme.colors.inkMuted)
    }

    private func grid(_ rows: [LumenTreeGridRow]) -> some View {
        LumenTreeGridBodyHeightLayout(maxHeight: LumenTreeGridMetrics.maxBodyHeight) {
            ViewThatFits(in: .vertical) {
                table(rows)
                ScrollView(.vertical) { table(rows) }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .modifier(LumenPanelChrome(radius: .lg, depth: .sm, usesCardBorder: true))
    }

    /// One layout holds every cell, so each column sizes to its widest cell across the header and rows.
    private func table(_ rows: [LumenTreeGridRow]) -> some View {
        let divider = LumenTableMetrics.rowDivider(theme: theme)
        return LumenTreeGridTableLayout(inset: LumenTreeGridMetrics.rowInset) {
            rowChrome(fill: theme.colors.surface, divider: theme.cardBorder(increasedContrast: contrast == .increased))
                .layoutValue(key: LumenTreeGridSlotKey.self, value: .row(minHeight: LumenTreeGridMetrics.headerMinHeight))
            headerCell(treeColumnLabel ?? "")
                .accessibilityHidden(treeColumnLabel == nil)
                .layoutValue(key: LumenTreeGridSlotKey.self, value: .cell)
            ForEach(columns) { column in
                headerCell(column.label).layoutValue(key: LumenTreeGridSlotKey.self, value: .cell)
            }
            ForEach(Array(rows.enumerated()), id: \.element.id) { index, row in
                let muted = row.tree.disabled || !enabled
                rowChrome(fill: .clear, divider: index < rows.count - 1 ? divider : .clear)
                    .layoutValue(key: LumenTreeGridSlotKey.self, value: .row(minHeight: LumenTreeGridMetrics.rowMinHeight))
                hierarchyCell(row, muted: muted).layoutValue(key: LumenTreeGridSlotKey.self, value: .cell)
                ForEach(columns) { column in
                    dataCell(row, column, muted: muted)
                        .disabled(!enabled || row.tree.disabled || readOnly)
                        .layoutValue(key: LumenTreeGridSlotKey.self, value: .cell)
                }
            }
        }
    }

    /// A row's backdrop: its fill and the hairline along its bottom edge.
    private func rowChrome(fill: Color, divider: Color) -> some View {
        fill
            .overlay(alignment: .bottom) { LumenHairline(color: divider) }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }

    private func headerCell(_ text: String) -> some View {
        Text(verbatim: text)
            .lumenFont(size: LumenTreeGridMetrics.headerSize, weight: .medium, relativeTo: .caption,
                       tracking: LumenTreeGridMetrics.headerTracking)
            .foregroundStyle(theme.colors.inkMuted)
            .fixedSize(horizontal: false, vertical: true)
            .padding(.horizontal, LumenTreeGridMetrics.cellHorizontalPadding)
            .padding(.vertical, LumenTreeGridMetrics.cellVerticalPadding)
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityAddTraits(.isHeader)
    }

    @ViewBuilder private func hierarchyCell(_ row: LumenTreeGridRow, muted: Bool) -> some View {
        let expanded = expandedIds.contains(row.id)
        if row.tree.hasChildren {
            Button {
                if enabled && !row.tree.disabled { expandedIds = model.togglingExpansion(row.id, expandedIds: expandedIds) }
            } label: {
                hierarchyLabel(row, expanded: expanded, muted: muted)
            }
            .buttonStyle(LumenTreeGridDisclosureStyle())
            .disabled(row.tree.disabled)
            .accessibilityLabel(Text(verbatim: formatDisclosure(row.tree.node.label, expanded)))
            .accessibilityValue(Text(verbatim: formatLevel(row.tree.depth)))
        } else {
            hierarchyLabel(row, expanded: false, muted: muted)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(verbatim: row.tree.node.label))
                .accessibilityValue(Text(verbatim: formatLevel(row.tree.depth)))
        }
    }

    /// The disclosure slot is reserved on every row, so branch and leaf labels share one edge.
    private func hierarchyLabel(_ row: LumenTreeGridRow, expanded: Bool, muted: Bool) -> some View {
        HStack(spacing: 0) {
            Group {
                if row.tree.hasChildren {
                    LumenGlyph(.chevronRight, size: LumenTreeGridMetrics.chevronSize, relativeTo: .subheadline,
                               color: theme.colors.inkMuted, rotation: .degrees(expanded ? 90 : 0),
                               mirrorsInRightToLeft: true)
                }
            }
            .frame(width: LumenTreeGridMetrics.disclosureSlot, alignment: .leading)
            Text(verbatim: row.tree.node.label)
                .lumenFont(size: LumenTreeGridMetrics.bodySize, weight: .medium, relativeTo: .subheadline)
                .foregroundStyle(muted ? theme.colors.inkMuted : theme.colors.ink)
                .fixedSize(horizontal: false, vertical: true)
        }
        .padding(.leading, LumenTreeGridMetrics.leadingInset(depth: row.tree.depth))
        .padding(.trailing, LumenTreeGridMetrics.cellHorizontalPadding)
        .padding(.vertical, LumenTreeGridMetrics.cellVerticalPadding)
        .frame(maxWidth: .infinity, minHeight: LumenTreeGridMetrics.rowMinHeight, alignment: .leading)
        .contentShape(Rectangle())
    }

    @ViewBuilder private func dataCell(_ row: LumenTreeGridRow, _ column: LumenTreeGridColumn, muted: Bool) -> some View {
        let cell = row.record.cells[column.key]
        Group {
            if let cellContent {
                cellContent(row.record, column, cell)
            } else if let cell, let tone = badgeTone?(column, cell) {
                LumenBadge(.verbatim(cell.text), tone: tone)
                    .lineLimit(1)
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(Text(verbatim: column.label + ", " + cell.text))
            } else {
                Text(verbatim: cell?.text ?? missingCellLabel)
                    .lumenFont(size: LumenTreeGridMetrics.bodySize, relativeTo: .subheadline, monospacedDigits: true)
                    .foregroundStyle(muted ? theme.colors.inkMuted : theme.colors.inkSoft)
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityLabel(Text(verbatim: column.label + ", " + (cell?.text ?? missingCellLabel)))
            }
        }
        .padding(.horizontal, LumenTreeGridMetrics.cellHorizontalPadding)
        .padding(.vertical, LumenTreeGridMetrics.cellVerticalPadding)
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// Tree grid geometry from `.ui-tree-grid`: `0.5rem × 0.75rem` cells, a `1rem` indent per level and a
/// `1.375rem` disclosure slot holding a `0.875rem` chevron.
enum LumenTreeGridMetrics {
    static let cellHorizontalPadding: CGFloat = 12
    static let cellVerticalPadding: CGFloat = 8
    static let indent: CGFloat = 16
    static let disclosureSlot: CGFloat = 22
    static let chevronSize: CGFloat = 14
    /// `padding: 0 0.25rem` on every row.
    static let rowInset: CGFloat = 4
    static let headerMinHeight: CGFloat = 36
    /// Body rows keep a 44-point touch target for the disclosure, a step above the web `2.5rem`.
    static let rowMinHeight: CGFloat = LumenQuietControlMetrics.hitTarget
    static let bodySize: CGFloat = 14
    static let headerSize: CGFloat = 12
    static let headerTracking: CGFloat = 0.01
    /// The web caps the grid at `22rem`; the body scrolls past this height.
    static let maxBodyHeight: CGFloat = 480
    /// Web indentation covers `aria-level` 1 to 8.
    static let maxIndentedDepth = 7

    static func leadingInset(depth: Int) -> CGFloat {
        cellHorizontalPadding + CGFloat(min(max(depth, 0), maxIndentedDepth)) * indent
    }
}

/// Column tracks shared by every row. Columns whose widest cell fits their share keep that width; the
/// rest split the remaining space by share, the hierarchy column taking two shares and each data column
/// one, as `.ui-tree-grid` rows use `minmax(0, 2fr)` followed by `1fr` tracks. Space left after every
/// column fits is spread by the same shares, so the table always fills its frame.
enum LumenTreeGridTracks {
    static let hierarchyShare: CGFloat = 2

    static func shares(count: Int) -> [CGFloat] {
        (0..<max(count, 0)).map { $0 == 0 ? hierarchyShare : 1 }
    }

    static func widths(ideals: [CGFloat], available: CGFloat?) -> [CGFloat] {
        let ideals = ideals.map { $0.isFinite ? max($0, 0) : 0 }
        guard let available, available.isFinite, available > 0, !ideals.isEmpty else { return ideals }
        let shares = shares(count: ideals.count)
        var widths: [CGFloat?] = Array(repeating: nil, count: ideals.count)
        var remaining = available
        var settling = true
        while settling {
            settling = false
            let open = widths.indices.filter { widths[$0] == nil }
            guard !open.isEmpty else { break }
            let unit = remaining / open.reduce(0) { $0 + shares[$1] }
            for index in open where ideals[index] <= unit * shares[index] {
                widths[index] = ideals[index]
                remaining -= ideals[index]
                settling = true
            }
        }
        let open = widths.indices.filter { widths[$0] == nil }
        if open.isEmpty {
            // Every column fits: spread the leftover by share.
            let unit = max(remaining, 0) / shares.reduce(0, +)
            return ideals.indices.map { ideals[$0] + unit * shares[$0] }
        }
        let unit = remaining / open.reduce(0) { $0 + shares[$1] }
        return widths.indices.map { widths[$0] ?? unit * shares[$0] }
    }
}

/// Where a subview sits in the tree grid table: a row backdrop that starts a new row, or a cell.
enum LumenTreeGridSlot {
    case row(minHeight: CGFloat)
    case cell
}

struct LumenTreeGridSlotKey: LayoutValueKey {
    static let defaultValue = LumenTreeGridSlot.cell
}

/// Lays out rows of cells in shared column tracks. Each row begins with a backdrop subview that spans
/// the full row; cells are vertically centered in their tracks, inset from the row edges.
struct LumenTreeGridTableLayout: Layout {
    let inset: CGFloat

    private struct Row {
        var backdrop: LayoutSubview?
        var minHeight: CGFloat
        var cells: [LayoutSubview] = []
    }

    private func rows(_ subviews: Subviews) -> [Row] {
        var rows: [Row] = []
        for subview in subviews {
            switch subview[LumenTreeGridSlotKey.self] {
            case let .row(minHeight): rows.append(Row(backdrop: subview, minHeight: minHeight))
            case .cell:
                if rows.isEmpty { rows.append(Row(backdrop: nil, minHeight: 0)) }
                rows[rows.count - 1].cells.append(subview)
            }
        }
        return rows
    }

    private func columnWidths(_ rows: [Row], width: CGFloat?) -> [CGFloat] {
        let count = rows.map(\.cells.count).max() ?? 0
        var ideals = Array(repeating: CGFloat(0), count: count)
        for row in rows {
            for (index, cell) in row.cells.enumerated() {
                ideals[index] = max(ideals[index], cell.sizeThatFits(.unspecified).width)
            }
        }
        return LumenTreeGridTracks.widths(ideals: ideals, available: width.map { max($0 - inset * 2, 0) })
    }

    private func height(_ row: Row, widths: [CGFloat]) -> CGFloat {
        let cells = zip(row.cells, widths).map { $0.sizeThatFits(ProposedViewSize(width: $1, height: nil)).height }
        return max(row.minHeight, cells.max() ?? 0)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let rows = rows(subviews)
        let widths = columnWidths(rows, width: proposal.width)
        let total = rows.reduce(CGFloat(0)) { $0 + height($1, widths: widths) }
        return CGSize(width: proposal.width ?? widths.reduce(0, +) + inset * 2, height: total)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let rows = rows(subviews)
        let widths = columnWidths(rows, width: bounds.width)
        var y = bounds.minY
        for row in rows {
            let rowHeight = height(row, widths: widths)
            row.backdrop?.place(at: CGPoint(x: bounds.minX, y: y), anchor: .topLeading,
                                proposal: ProposedViewSize(width: bounds.width, height: rowHeight))
            var x = bounds.minX + inset
            for (cell, width) in zip(row.cells, widths) {
                cell.place(at: CGPoint(x: x, y: y + rowHeight / 2), anchor: .leading,
                           proposal: ProposedViewSize(width: width, height: nil))
                x += width
            }
            y += rowHeight
        }
    }
}

/// Offers its content at most `maxHeight`, so a body that fits keeps its own height and a taller
/// body scrolls inside the frame even when the host is itself a vertical scroll view.
struct LumenTreeGridBodyHeightLayout: Layout {
    let maxHeight: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard let content = subviews.first else { return .zero }
        return content.sizeThatFits(ProposedViewSize(width: proposal.width, height: min(proposal.height ?? maxHeight, maxHeight)))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first?.place(at: bounds.origin, proposal: ProposedViewSize(width: bounds.width, height: bounds.height))
    }
}

/// A disclosure cell: no chrome at rest and the web row hover fill (`surface-muted` at 72%) while pressed
/// or hovered. Disabled branches dim with the shared quiet-control opacity.
private struct LumenTreeGridDisclosureStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        LumenTreeGridDisclosureBody(configuration: configuration)
    }
}

private struct LumenTreeGridDisclosureBody: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    @State private var hovering = false
    let configuration: ButtonStyleConfiguration

    var body: some View {
        configuration.label
            .background(isEnabled && (configuration.isPressed || hovering) ? theme.colors.surfaceMuted.opacity(0.72) : .clear)
            .opacity(isEnabled ? 1 : LumenQuietControlMetrics.disabledOpacity)
            .lumenHover($hovering)
    }
}
#endif
