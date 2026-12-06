#if os(iOS) || os(macOS) || os(visionOS)
import SwiftUI

/// The disclosure chevron and gap of a tree row, from `.ui-tree` items.
enum LumenTreeRowMetrics {
    static let chevronSize: CGFloat = 14
    static let gap: CGFloat = 6
}

public struct LumenTree: View {
    @Binding private var expandedIds: Set<String>
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.isEnabled) private var enabled
    @Environment(\.lumenTheme) private var theme
    private let label: String
    private let model: LumenTreeModel
    private let selection: Binding<Set<String>>?
    private let readOnly: Bool
    private let loading: Bool
    private let error: String?
    private let loadingLabel: String
    private let emptyLabel: String
    private let invalidLabel: String
    private let formatDisclosure: (String, Bool) -> String
    private let formatLevel: (Int) -> String

    public init(_ label: String, nodes: [LumenTreeNode], expandedIds: Binding<Set<String>>,
                selectedIds: Binding<Set<String>>? = nil, readOnly: Bool = false,
                loading: Bool = false, error: String? = nil, loadingLabel: String = "Loading",
                emptyLabel: String = "No items", invalidLabel: String = "Invalid tree data",
                formatDisclosure: @escaping (String, Bool) -> String = { "\($1 ? "Collapse" : "Expand") \($0)" },
                formatLevel: @escaping (Int) -> String = { "Level \($0 + 1)" }) {
        self.label = label; model = LumenTreeModel(nodes: nodes); _expandedIds = expandedIds
        selection = selectedIds; self.readOnly = readOnly; self.loading = loading; self.error = error
        self.loadingLabel = loadingLabel; self.emptyLabel = emptyLabel; self.invalidLabel = invalidLabel
        self.formatDisclosure = formatDisclosure; self.formatLevel = formatLevel
    }
    public var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenText(.verbatim(label))
            if loading { ProgressView().accessibilityLabel(Text(loadingLabel)); LumenText(.verbatim(loadingLabel)) }
            else if let error { LumenText(.verbatim(error)) }
            else if !model.valid { LumenText(.verbatim(invalidLabel)) }
            else if model.childrenOf(nil).isEmpty { LumenText(.verbatim(emptyLabel)) }
            else {
                VStack(alignment: .leading, spacing: 0) {
                    ForEach(model.visibleRows(expandedIds: expandedIds)) { row in
                        treeRow(row)
                    }
                }
            }
        }.accessibilityElement(children: .contain).accessibilityLabel(Text(label))
    }

    private func toggleExpansion(_ id: String) {
        if enabled { expandedIds = model.togglingExpansion(id, expandedIds: expandedIds) }
    }

    private func toggleSelection(_ id: String) {
        guard let selection, enabled, !readOnly else { return }
        selection.wrappedValue = model.togglingSelection(id, selectedIds: selection.wrappedValue)
    }

    /// One pressable row. Multi-selection is the primary action where it is allowed, with the
    /// chevron toggling expansion; otherwise a branch row toggles its expansion.
    private func treeRow(_ row: LumenTreeRow) -> some View {
        let expanded = expandedIds.contains(row.id)
        let showsCheckbox = selection != nil && row.node.selectable
        let checked = showsCheckbox && (selection?.wrappedValue.contains(row.id) ?? false)
        let selects = showsCheckbox && enabled && !readOnly && !row.disabled
        let expands = row.hasChildren && enabled && !row.disabled
        let primary: (() -> Void)?
        if selects {
            primary = { toggleSelection(row.id) }
        } else if expands {
            primary = { toggleExpansion(row.id) }
        } else {
            primary = nil
        }
        let disclosureLabel = formatDisclosure(row.node.label, expanded)
        let accessibleLabel = !selects && expands ? disclosureLabel : row.node.label
        // The level is announced, not printed; checkbox states reuse the Checkbox localization keys.
        let level = Text(verbatim: formatLevel(row.depth))
        let accessibleValue = showsCheckbox ? level + Text(verbatim: ", ") + Text(checked ? "Checked" : "Not checked") : level

        return HStack(spacing: 0) {
            Color.clear.frame(width: LumenTreeIndentation.offset(depth: row.depth))
            Button { primary?() } label: {
                rowLabel(row, expanded: expanded, showsCheckbox: showsCheckbox, checked: checked)
            }
            .buttonStyle(LumenRowButtonStyle(selected: checked, metrics: .tree))
            .disabled(primary == nil)
            .overlay(alignment: .leading) {
                // When selection is the row action, the chevron slot toggles expansion on its own.
                if selects && expands {
                    Button { toggleExpansion(row.id) } label: {
                        Color.clear
                            .frame(width: LumenRowMetrics.tree.horizontalPadding + LumenTreeRowMetrics.chevronSize
                                       + LumenTreeRowMetrics.gap,
                                   height: LumenQuietControlMetrics.hitTarget)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                }
            }
        }
        .background(alignment: .leading) {
            ZStack(alignment: .leading) {
                ForEach(LumenTreeIndentation.guideOffsets(depth: row.depth), id: \.self) { offset in
                    Rectangle()
                        .fill(theme.colors.line)
                        .frame(width: 1)
                        .padding(.leading, offset - 0.5)
                }
            }
            .accessibilityHidden(true)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(accessibleLabel))
        .accessibilityValue(accessibleValue)
        .accessibilityAddTraits(primary == nil ? [] : .isButton)
        .accessibilityAddTraits(checked ? .isSelected : [])
        .accessibilityAction { primary?() }
        .accessibilityActions {
            if selects && expands {
                Button(disclosureLabel) { toggleExpansion(row.id) }
            }
        }
    }

    private func rowLabel(_ row: LumenTreeRow, expanded: Bool, showsCheckbox: Bool, checked: Bool) -> some View {
        let emphasized = row.hasChildren || checked
        let textColor: Color = if row.disabled {
            theme.colors.inkMuted
        } else {
            emphasized ? theme.colors.ink : theme.colors.inkSoft
        }
        return HStack(spacing: LumenTreeRowMetrics.gap) {
            if row.hasChildren {
                LumenGlyph(.chevronRight, size: LumenTreeRowMetrics.chevronSize, relativeTo: .callout,
                           color: checked ? theme.colors.brand : theme.colors.inkMuted,
                           rotation: .degrees(expanded ? 90 : 0), mirrorsInRightToLeft: true)
                    .animation(reduceMotion ? nil : .easeOut(duration: LumenMotion.standardDuration), value: expanded)
            } else {
                // Leaves reserve the disclosure slot so every label at one level starts on the same edge.
                Color.clear.frame(width: LumenTreeRowMetrics.chevronSize, height: 1)
            }
            if showsCheckbox { LumenCheckIndicator(checked: checked) }
            Text(row.node.label)
                .font(theme.font(.callout, weight: emphasized ? .medium : .regular))
                .foregroundStyle(textColor)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}
#endif
