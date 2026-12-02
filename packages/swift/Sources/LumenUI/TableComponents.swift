#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

public struct LumenTable: View {
    private let label: String
    private let columns: [LumenTableColumn]
    private let rows: [LumenTableRow]
    private let layout: LumenTableLayout
    private let emptyLabel: String
    private let invalidLabel: String
    private let missingLabel: String
    public init(_ label: String, columns: [LumenTableColumn], rows: [LumenTableRow],
                layout: LumenTableLayout = .records, emptyLabel: String = "No records",
                invalidLabel: String = "Invalid table data", missingLabel: String = "") {
        self.label = label; self.columns = columns; self.rows = rows; self.layout = layout
        self.emptyLabel = emptyLabel; self.invalidLabel = invalidLabel; self.missingLabel = missingLabel
    }
    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            Text(label).font(.headline)
            if !LumenTableModel.isValid(columns: columns, rows: rows) { Text(invalidLabel) }
            else if rows.isEmpty || columns.isEmpty { Text(emptyLabel) }
            else { LumenNativeTableContent(columns: columns, rows: rows, layout: layout, missingLabel: missingLabel) }
        }
        .accessibilityElement(children: .contain).accessibilityLabel(Text(label))
    }
}

public struct LumenDataTable: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.locale) private var locale
    private let label: String
    private let columns: [LumenTableColumn]
    private let rows: [LumenTableRow]
    private let layout: LumenTableLayout
    private let sort: Binding<LumenTableSort?>?
    private let sortMode: LumenTableSortMode
    private let selection: Binding<Set<String>>?
    private let readOnly: Bool
    private let loading: Bool
    private let error: String?
    private let onRetry: (() -> Void)?
    private let loadingLabel: String
    private let emptyLabel: String
    private let invalidLabel: String
    private let missingLabel: String
    private let retryLabel: String
    private let selectAllLabel: String
    private let deselectAllLabel: String
    private let formatSort: (LumenTableSort?) -> String

    public init(_ label: String, columns: [LumenTableColumn], rows: [LumenTableRow],
                layout: LumenTableLayout = .records, sort: Binding<LumenTableSort?>? = nil,
                sortMode: LumenTableSortMode = .manual, selection: Binding<Set<String>>? = nil,
                readOnly: Bool = false, loading: Bool = false, error: String? = nil,
                onRetry: (() -> Void)? = nil, loadingLabel: String = "Loading", emptyLabel: String = "No records",
                invalidLabel: String = "Invalid table data", missingLabel: String = "", retryLabel: String = "Retry",
                selectAllLabel: String = "Select visible", deselectAllLabel: String = "Deselect visible",
                formatSort: @escaping (LumenTableSort?) -> String = { $0?.direction.rawValue ?? "" }) {
        self.label = label; self.columns = columns; self.rows = rows; self.layout = layout
        self.sort = sort; self.sortMode = sortMode; self.selection = selection
        self.readOnly = readOnly; self.loading = loading; self.error = error; self.onRetry = onRetry
        self.loadingLabel = loadingLabel; self.emptyLabel = emptyLabel; self.invalidLabel = invalidLabel
        self.missingLabel = missingLabel; self.retryLabel = retryLabel
        self.selectAllLabel = selectAllLabel; self.deselectAllLabel = deselectAllLabel; self.formatSort = formatSort
    }
    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            Text(label).font(.headline)
            if loading { ProgressView { Text(loadingLabel) } }
            else if let error {
                Text(error)
                if let onRetry { LumenButton(intent: .secondary, action: onRetry) { Text(retryLabel) } }
            } else if !LumenTableModel.isValid(columns: columns, rows: rows) { Text(invalidLabel) }
            else if rows.isEmpty || columns.isEmpty { Text(emptyLabel) }
            else {
                if let selection {
                    let available = rows.filter { !$0.isDisabled }
                    let allSelected = !available.isEmpty && available.allSatisfy { selection.wrappedValue.contains($0.id) }
                    LumenButton(intent: .secondary, disabled: readOnly || available.isEmpty, action: {
                        if isEnabled && !readOnly {
                            selection.wrappedValue = LumenTableModel.togglingVisible(rows, selection: selection.wrappedValue)
                        }
                    }) { Text(allSelected ? deselectAllLabel : selectAllLabel) }
                }
                LumenNativeTableContent(columns: columns,
                    rows: LumenTableModel.sorted(rows, columns: columns, sort: sort?.wrappedValue, mode: sortMode, locale: locale),
                    layout: layout, missingLabel: missingLabel, sort: sort, selection: selection,
                    readOnly: readOnly, formatSort: formatSort)
            }
        }
        .accessibilityElement(children: .contain).accessibilityLabel(Text(label))
    }
}

/// How a column alignment lays out: leading or trailing in the reading direction, with
/// monospaced digits for end-aligned (numeric) columns.
struct LumenTableAlignmentLayout: Equatable {
    let frame: Alignment
    let text: TextAlignment
    let monospacedDigits: Bool

    static func resolve(_ align: LumenTableColumnAlignment) -> Self {
        switch align {
        case .start: Self(frame: .leading, text: .leading, monospacedDigits: false)
        case .end: Self(frame: .trailing, text: .trailing, monospacedDigits: true)
        }
    }
}

/// A sortable header's icon and text colors: an up-down chevron at rest, and a brand chevron for
/// the sorted direction with the header text in ink.
struct LumenTableSortIndicator: Equatable {
    let icon: LumenIconName
    let iconColor: Color
    let textColor: Color

    static func resolve(_ sort: LumenTableSort?, key: String, theme: LumenTheme) -> Self {
        guard let sort, sort.key == key else {
            return Self(icon: .chevronsUpDown, iconColor: theme.colors.inkMuted, textColor: theme.colors.inkMuted)
        }
        return Self(icon: sort.direction == .ascending ? .chevronUp : .chevronDown,
                    iconColor: theme.colors.brandSolid, textColor: theme.colors.ink)
    }
}

/// Table geometry from `.ui-table`: one framed container with 0.625rem × 1rem cells.
enum LumenTableMetrics {
    static let cellVerticalPadding: CGFloat = 10
    static let cellHorizontalPadding: CGFloat = 16
    static let rowMinHeight: CGFloat = 40
    static let columnWidth: CGFloat = 180
    static let sortGlyphSize: CGFloat = 14
    static let selectionInset: CGFloat = 4
    /// Share of the line in the hairline between body rows, mixed toward the surface.
    static let rowDividerWeight = 0.72

    static func rowDivider(theme: LumenTheme) -> Color {
        lumenColorMix(theme.colors.line, rowDividerWeight, theme.colors.surface)
    }
}

private struct LumenNativeTableContent: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.lumenTheme) private var theme
    let columns: [LumenTableColumn]
    let rows: [LumenTableRow]
    let layout: LumenTableLayout
    let missingLabel: String
    var sort: Binding<LumenTableSort?>? = nil
    var selection: Binding<Set<String>>? = nil
    var readOnly: Bool = false
    var formatSort: (LumenTableSort?) -> String = { $0?.direction.rawValue ?? "" }

    var body: some View {
        Group {
            if layout == .scroll { ScrollView(.horizontal) { grid } }
            else { records }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .modifier(LumenPanelChrome(radius: .lg))
    }

    /// Body rows reach 44 points when they carry a selection control.
    private var rowMinHeight: CGFloat {
        selection == nil ? LumenTableMetrics.rowMinHeight : LumenQuietControlMetrics.hitTarget
    }

    private var selectionColumnWidth: CGFloat { LumenQuietControlMetrics.hitTarget + LumenTableMetrics.selectionInset }

    private var grid: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 0) {
                if selection != nil { Color.clear.frame(width: selectionColumnWidth, height: 1) }
                ForEach(columns) { column in
                    header(column).frame(width: LumenTableMetrics.columnWidth)
                }
            }
            .overlay(alignment: .bottom) { LumenHairline(color: theme.colors.line) }
            ForEach(Array(rows.enumerated()), id: \.element.id) { index, row in
                HStack(spacing: 0) {
                    if selection != nil { selectionToggle(row) }
                    ForEach(Array(columns.enumerated()), id: \.element.id) { offset, column in
                        cell(row, column, leading: offset == 0).frame(width: LumenTableMetrics.columnWidth)
                    }
                }
                .frame(minHeight: rowMinHeight)
                .modifier(LumenTableRowChrome(selected: isSelected(row), divided: index < rows.count - 1))
                .accessibilityElement(children: .contain).accessibilityLabel(Text(row.label))
            }
        }
    }

    private var records: some View {
        VStack(alignment: .leading, spacing: 0) {
            if sort != nil, columns.contains(where: \.sortable) {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 0) {
                        ForEach(columns.filter(\.sortable)) { column in header(column).fixedSize() }
                    }
                }
                .overlay(alignment: .bottom) { LumenHairline(color: theme.colors.line) }
            }
            ForEach(Array(rows.enumerated()), id: \.element.id) { index, row in
                HStack(alignment: .top, spacing: 0) {
                    if selection != nil { selectionToggle(row) }
                    VStack(alignment: .leading, spacing: LumenSpacing.sm) {
                        ForEach(Array(columns.enumerated()), id: \.element.id) { offset, column in
                            recordCell(row, column, leading: offset == 0)
                        }
                    }
                    .padding(.horizontal, LumenTableMetrics.cellHorizontalPadding)
                    .padding(.vertical, LumenTableMetrics.cellVerticalPadding)
                    .frame(maxWidth: .infinity, minHeight: rowMinHeight, alignment: .leading)
                }
                .modifier(LumenTableRowChrome(selected: isSelected(row), divided: index < rows.count - 1))
                .accessibilityElement(children: .contain).accessibilityLabel(Text(row.label))
            }
        }
    }

    private func isSelected(_ row: LumenTableRow) -> Bool {
        selection?.wrappedValue.contains(row.id) ?? false
    }

    @ViewBuilder private func header(_ column: LumenTableColumn) -> some View {
        let alignment = LumenTableAlignmentLayout.resolve(column.align)
        if column.sortable, let sort {
            let indicator = LumenTableSortIndicator.resolve(sort.wrappedValue, key: column.key, theme: theme)
            let sorted = sort.wrappedValue?.key == column.key
            // An inline header button: the chevron shows the direction; the label announces it.
            Button {
                if isEnabled && !readOnly { sort.wrappedValue = LumenTableSort.next(sort.wrappedValue, key: column.key) }
            } label: {
                HStack(spacing: LumenSpacing.xs) {
                    Text(column.label)
                        .font(theme.font(.footnote, weight: .medium))
                        .foregroundStyle(indicator.textColor)
                    LumenGlyph(indicator.icon, size: LumenTableMetrics.sortGlyphSize, relativeTo: .footnote,
                               color: indicator.iconColor)
                }
                .padding(.horizontal, LumenTableMetrics.cellHorizontalPadding)
                .padding(.vertical, LumenTableMetrics.cellVerticalPadding)
                .frame(maxWidth: .infinity, minHeight: LumenQuietControlMetrics.hitTarget, alignment: alignment.frame)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .disabled(readOnly)
            .accessibilityLabel(Text(column.label))
            .accessibilityValue(Text(sorted ? formatSort(sort.wrappedValue) : ""))
        } else {
            Text(column.label)
                .font(theme.font(.footnote, weight: .medium))
                .foregroundStyle(theme.colors.inkMuted)
                .multilineTextAlignment(alignment.text)
                .padding(.horizontal, LumenTableMetrics.cellHorizontalPadding)
                .padding(.vertical, LumenTableMetrics.cellVerticalPadding)
                .frame(maxWidth: .infinity, alignment: alignment.frame)
                .accessibilityAddTraits(.isHeader)
        }
    }

    /// The first column reads in ink as the row's name; other values read in soft ink.
    private func valueText(_ row: LumenTableRow, _ column: LumenTableColumn, leading: Bool) -> some View {
        let font = theme.font(.callout, weight: .regular)
        return Text(row.cells[column.key]?.text ?? missingLabel)
            .font(LumenTableAlignmentLayout.resolve(column.align).monospacedDigits ? font.monospacedDigit() : font)
            .foregroundStyle(leading ? theme.colors.ink : theme.colors.inkSoft)
    }

    private func cell(_ row: LumenTableRow, _ column: LumenTableColumn, leading: Bool) -> some View {
        let alignment = LumenTableAlignmentLayout.resolve(column.align)
        return valueText(row, column, leading: leading)
            .multilineTextAlignment(alignment.text)
            .fixedSize(horizontal: false, vertical: true)
            .padding(.horizontal, LumenTableMetrics.cellHorizontalPadding)
            .padding(.vertical, LumenTableMetrics.cellVerticalPadding)
            .frame(maxWidth: .infinity, alignment: alignment.frame)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(column.label + ", " + (row.cells[column.key]?.text ?? missingLabel)))
    }

    /// Narrow records stack each label over its value; end-aligned values keep tabular digits.
    private func recordCell(_ row: LumenTableRow, _ column: LumenTableColumn, leading: Bool) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(column.label)
                .font(theme.font(.caption, weight: .medium))
                .foregroundStyle(theme.colors.inkMuted)
            valueText(row, column, leading: leading)
        }
        .fixedSize(horizontal: false, vertical: true)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(column.label + ", " + (row.cells[column.key]?.text ?? missingLabel)))
    }

    private func selectionToggle(_ row: LumenTableRow) -> some View {
        let checked = isSelected(row)
        let blocked = readOnly || row.isDisabled
        return Button {
            if isEnabled && !blocked, let selection {
                selection.wrappedValue = LumenTableModel.toggling(row, selection: selection.wrappedValue)
            }
        } label: {
            LumenCheckIndicator(checked: checked)
                .frame(width: LumenQuietControlMetrics.hitTarget, height: LumenQuietControlMetrics.hitTarget)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .disabled(blocked)
        .opacity(blocked || !isEnabled ? LumenQuietControlMetrics.disabledOpacity : 1)
        .padding(.leading, LumenTableMetrics.selectionInset)
        .accessibilityLabel(Text(row.label))
        .accessibilityValue(Text(checked ? "Checked" : "Not checked"))
        .accessibilityAddTraits(checked ? .isSelected : [])
    }
}

/// A body row's selected fill and the soft hairline under every row but the last.
private struct LumenTableRowChrome: ViewModifier {
    @Environment(\.lumenTheme) private var theme
    let selected: Bool
    let divided: Bool

    func body(content: Content) -> some View {
        content
            .background(selected ? theme.colors.brandSoft : .clear)
            .overlay(alignment: .bottom) {
                if divided { LumenHairline(color: LumenTableMetrics.rowDivider(theme: theme)) }
            }
    }
}
#endif
